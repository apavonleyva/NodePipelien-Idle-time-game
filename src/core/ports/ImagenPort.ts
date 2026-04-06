/** ImagenPort — abstract interface for image generation services */

import type { GeneratedImage, GenerationProgress } from '@/integrations/comfyui/types'

export interface GenerateOptions {
  onProgress?: (p: GenerationProgress) => void
}

export interface ImagenPort {
  generateImage(
    prompt: string,
    style: string,
    aspectRatio: string,
    options?: GenerateOptions,
  ): Promise<GeneratedImage>

  inpaintImage(
    imageBase64: string,
    maskBase64: string,
    prompt: string,
    options?: GenerateOptions,
  ): Promise<GeneratedImage>

  editImage(
    imageBase64: string,
    instruction: string,
    options?: GenerateOptions,
  ): Promise<GeneratedImage>
}
