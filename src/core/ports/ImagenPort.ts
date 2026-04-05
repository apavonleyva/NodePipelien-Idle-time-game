/**
 * Port interface for image generation and editing.
 * Default implementation: ComfyUI. Could be swapped for Automatic1111, SwarmUI, cloud API, etc.
 */

export interface ImageGenRequest {
  prompt: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  /** Workflow key from workflowRegistry (e.g., 'fluxUsoStyle', 'fluxInpaint'). */
  workflowId: string;
  /** Style reference image as base64, if applicable. */
  styleRefBase64?: string;
  /** Source image for inpainting/variation. */
  sourceImageBase64?: string;
  /** Mask for inpainting (white = edit region). */
  maskBase64?: string;
}

export interface ImageGenResult {
  /** Generated image as base64. */
  imageBase64: string;
  /** File format. */
  format: 'png' | 'jpg' | 'webp';
  /** Seed used for reproducibility. */
  seed?: number;
}

export interface ImageGenJob {
  jobId: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress?: number;
  result?: ImageGenResult;
  error?: string;
}

export interface ImagenPort {
  readonly id: string;
  readonly name: string;

  healthCheck(): Promise<boolean>;
  submit(request: ImageGenRequest): Promise<string>; // returns jobId
  getStatus(jobId: string): Promise<ImageGenJob>;
  cancel(jobId: string): Promise<void>;
  onProgress?(jobId: string, callback: (progress: number) => void): () => void;
}
