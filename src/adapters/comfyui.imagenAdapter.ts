/**
 * ComfyUI adapter — implements ImagenPort using ComfyUI as the backend.
 * Wires together: ComfyUIClient + flux1dev workflow + inpaint workflow + QwenImageEditor.
 */

import type { ImagenPort, ImageGenRequest, ImageGenJob } from '@/core/ports/ImagenPort';
import { getComfyUIClient } from '@/integrations/comfyui/comfyuiClient';
import { buildFlux1DevWorkflow } from '@/integrations/comfyui/workflows/flux1dev.workflow';
import { buildInpaintWorkflow } from '@/integrations/comfyui/workflows/inpaint.workflow';
import { QwenImageEditor } from '@/integrations/qwen/qwenImageEdit';

export interface ComfyUIAdapterConfig {
  comfyuiUrl: string;
  unetModel: string;
  vaeModel: string;
  clipL: string;
  clipG: string;
  t5xxl: string;
  /** SD checkpoint for inpainting fallback. */
  sdCheckpoint: string;
  qwenOllamaUrl: string;
  qwenOpenaiCompatUrl?: string;
}

/** Active jobs tracked in-memory. */
const _jobs = new Map<string, ImageGenJob>();

function makeJobId(): string {
  return `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function setJob(job: ImageGenJob): void {
  _jobs.set(job.jobId, job);
}

export class ComfyUIImagenAdapter implements ImagenPort {
  readonly id = 'comfyui';
  readonly name = 'ComfyUI';

  private readonly config: ComfyUIAdapterConfig;
  private readonly qwen: QwenImageEditor;

  constructor(config: ComfyUIAdapterConfig) {
    this.config = config;
    this.qwen = new QwenImageEditor({
      ollamaUrl: config.qwenOllamaUrl,
      openaiCompatUrl: config.qwenOpenaiCompatUrl,
    });
  }

  async healthCheck(): Promise<boolean> {
    const client = getComfyUIClient(this.config.comfyuiUrl);
    return client.healthCheck();
  }

  async submit(request: ImageGenRequest): Promise<string> {
    const jobId = makeJobId();
    setJob({ jobId, status: 'queued', progress: 0 });

    // Fire-and-forget; callers poll via getStatus
    void this.runJob(jobId, request);

    return jobId;
  }

  async getStatus(jobId: string): Promise<ImageGenJob> {
    const job = _jobs.get(jobId);
    if (!job) return { jobId, status: 'failed', error: 'Unknown job ID' };
    return job;
  }

  async cancel(jobId: string): Promise<void> {
    const job = _jobs.get(jobId);
    if (job && (job.status === 'queued' || job.status === 'running')) {
      setJob({ ...job, status: 'cancelled' });
    }
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private async runJob(jobId: string, request: ImageGenRequest): Promise<void> {
    setJob({ jobId, status: 'running', progress: 0 });
    try {
      const images = await this.executeRequest(request, (pct) => {
        const current = _jobs.get(jobId);
        if (current?.status === 'running') {
          setJob({ ...current, progress: pct });
        }
      });

      const current = _jobs.get(jobId);
      if (current?.status === 'cancelled') return;

      setJob({
        jobId,
        status: 'completed',
        progress: 100,
        result: {
          imageBase64: images[0] ?? '',
          format: 'png',
        },
      });
    } catch (err) {
      setJob({
        jobId,
        status: 'failed',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  private async executeRequest(
    request: ImageGenRequest,
    onProgress: (pct: number) => void,
  ): Promise<string[]> {
    const client = getComfyUIClient(this.config.comfyuiUrl);
    const seed = Math.floor(Math.random() * 2 ** 32);

    // Inpaint path
    if (request.workflowId === 'fluxInpaint' && request.sourceImageBase64 && request.maskBase64) {
      const sourceFilename = await client.uploadImage(request.sourceImageBase64, 'source.png');
      const maskFilename = await client.uploadImage(request.maskBase64, 'mask.png');

      const workflow = buildInpaintWorkflow({
        prompt: request.prompt,
        negativePrompt: request.negativePrompt ?? '',
        imageFilename: sourceFilename,
        maskFilename,
        width: request.width ?? 512,
        height: request.height ?? 512,
        steps: 25,
        cfg: 7,
        seed,
        checkpointModel: this.config.sdCheckpoint,
        denoise: 0.85,
      });

      return client.generate(workflow, onProgress);
    }

    // Default: Flux1-dev text-to-image
    const workflow = buildFlux1DevWorkflow({
      prompt: request.prompt,
      negativePrompt: request.negativePrompt ?? '',
      width: request.width ?? 512,
      height: request.height ?? 512,
      steps: 20,
      cfg: 3.5,
      seed,
      unetModel: this.config.unetModel,
      vaeModel: this.config.vaeModel,
      clipL: this.config.clipL,
      clipG: this.config.clipG,
      t5xxl: this.config.t5xxl,
    });

    return client.generate(workflow, onProgress);
  }

  /**
   * High-level: Qwen-enhanced edit → Flux1-dev generation.
   * Takes a source image + instruction, asks Qwen to build an enhanced prompt,
   * then runs text-to-image with that prompt.
   */
  async editWithQwen(
    imageBase64: string,
    instruction: string,
    onProgress?: (pct: number) => void,
  ): Promise<string> {
    const enhancedPrompt = await this.qwen.editImage(imageBase64, instruction);

    const client = getComfyUIClient(this.config.comfyuiUrl);
    const seed = Math.floor(Math.random() * 2 ** 32);

    const workflow = buildFlux1DevWorkflow({
      prompt: enhancedPrompt,
      negativePrompt: '',
      width: 512,
      height: 512,
      steps: 20,
      cfg: 3.5,
      seed,
      unetModel: this.config.unetModel,
      vaeModel: this.config.vaeModel,
      clipL: this.config.clipL,
      clipG: this.config.clipG,
      t5xxl: this.config.t5xxl,
    });

    const images = await client.generate(workflow, onProgress);
    return images[0] ?? '';
  }
}

/** Singleton adapter — lazily re-created when config changes. */
let _adapter: ComfyUIImagenAdapter | null = null;
let _adapterConfigKey = '';

export function getComfyUIAdapter(config: ComfyUIAdapterConfig): ComfyUIImagenAdapter {
  const key = JSON.stringify(config);
  if (!_adapter || _adapterConfigKey !== key) {
    _adapter = new ComfyUIImagenAdapter(config);
    _adapterConfigKey = key;
  }
  return _adapter;
}
