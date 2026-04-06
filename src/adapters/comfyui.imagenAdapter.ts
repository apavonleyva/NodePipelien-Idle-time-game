/**
 * ComfyUIImagenAdapter — implements ImagenPort using:
 *   - ComfyUIClient + Flux1-dev workflow for generateImage / editImage
 *   - ComfyUIClient + SD inpaint workflow for inpaintImage
 *   - QwenImageEditor for instruction understanding in editImage
 */

import type { ImagenPort, GenerateOptions } from '@/core/ports/ImagenPort'
import { ComfyUIClient } from '@/integrations/comfyui/comfyuiClient'
import { buildFlux1DevWorkflow } from '@/integrations/comfyui/workflows/flux1dev.workflow'
import { buildInpaintWorkflow } from '@/integrations/comfyui/workflows/inpaint.workflow'
import { QwenImageEditor } from '@/integrations/qwen/qwenImageEdit'
import type { ComfyUIConfig, GeneratedImage } from '@/integrations/comfyui/types'
import { ASPECT_RATIOS, STYLE_PRESETS } from '@/integrations/comfyui/types'

export class ComfyUIImagenAdapter implements ImagenPort {
  private client: ComfyUIClient
  private qwen: QwenImageEditor
  private config: ComfyUIConfig

  constructor(config: ComfyUIConfig, qwenEndpoint = 'http://localhost:11434') {
    this.config = config
    this.client = new ComfyUIClient(config)
    this.qwen = new QwenImageEditor({ ollamaUrl: qwenEndpoint })
  }

  // ─── generateImage ──────────────────────────────────────────────────────────

  async generateImage(
    prompt: string,
    style: string,
    aspectRatio: string,
    options?: GenerateOptions,
  ): Promise<GeneratedImage> {
    const stylePreset = STYLE_PRESETS.find(s => s.value === style)
    const fullPrompt = stylePreset ? `${prompt}, ${stylePreset.suffix}` : prompt

    const ratio = ASPECT_RATIOS.find(r => r.value === aspectRatio) ?? ASPECT_RATIOS[0]

    const workflow = buildFlux1DevWorkflow({
      positivePrompt: fullPrompt,
      width: ratio.width,
      height: ratio.height,
      modelName: this.config.modelName,
      clipL: this.config.clipL,
      t5xxl: this.config.t5xxl,
      vaeName: this.config.vaeName,
    })

    return this.runWorkflow(workflow, prompt, style, aspectRatio, options)
  }

  // ─── inpaintImage ───────────────────────────────────────────────────────────

  async inpaintImage(
    imageBase64: string,
    maskBase64: string,
    prompt: string,
    options?: GenerateOptions,
  ): Promise<GeneratedImage> {
    options?.onProgress?.({ status: 'queued' })

    // Upload source image
    const imgBlob = base64ToBlob(imageBase64, 'image/png')
    const imgName = await this.client.uploadImage(imgBlob, `source_${Date.now()}.png`)

    // Upload mask image
    const maskBlob = base64ToBlob(maskBase64, 'image/png')
    const maskName = await this.client.uploadImage(maskBlob, `mask_${Date.now()}.png`)

    const workflow = buildInpaintWorkflow({
      positivePrompt: prompt,
      imageName: imgName,
      maskName,
      modelName: this.config.inpaintModelName,
    })

    return this.runWorkflow(workflow, prompt, 'inpaint', '1:1', options)
  }

  // ─── editImage ──────────────────────────────────────────────────────────────

  async editImage(
    imageBase64: string,
    instruction: string,
    options?: GenerateOptions,
  ): Promise<GeneratedImage> {
    options?.onProgress?.({ status: 'queued' })

    // Qwen analyzes the image + instruction → enhanced prompt
    let enhancedPrompt = instruction
    try {
      enhancedPrompt = await this.qwen.editImage(imageBase64, instruction)
    } catch {
      // Fall back to raw instruction if Qwen is unavailable
    }

    // Use Flux txt2img with the enhanced prompt
    const workflow = buildFlux1DevWorkflow({
      positivePrompt: enhancedPrompt,
      modelName: this.config.modelName,
      clipL: this.config.clipL,
      t5xxl: this.config.t5xxl,
      vaeName: this.config.vaeName,
    })

    return this.runWorkflow(workflow, enhancedPrompt, 'qwen-edit', '1:1', options)
  }

  // ─── Internal ───────────────────────────────────────────────────────────────

  private async runWorkflow(
    workflow: Record<string, unknown>,
    prompt: string,
    style: string,
    aspectRatio: string,
    options?: GenerateOptions,
  ): Promise<GeneratedImage> {
    const outputs = await this.client.generate(workflow, options?.onProgress)

    if (outputs.length === 0) {
      throw new Error('ComfyUI returned no images')
    }

    const first = outputs[0]
    const blob = await this.client.getImage(first.filename, first.subfolder, first.type)
    const url = URL.createObjectURL(blob)

    return {
      id: crypto.randomUUID(),
      filename: first.filename,
      subfolder: first.subfolder,
      type: first.type,
      url,
      prompt,
      style,
      aspectRatio,
      createdAt: Date.now(),
    }
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteChars = atob(base64)
  const bytes = new Uint8Array(byteChars.length)
  for (let i = 0; i < byteChars.length; i++) {
    bytes[i] = byteChars.charCodeAt(i)
  }
  return new Blob([bytes], { type: mimeType })
}
