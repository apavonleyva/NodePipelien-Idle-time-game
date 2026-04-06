/** ComfyUI integration — shared types */

export interface ComfyUIConfig {
  baseUrl: string
  enabled: boolean
  /** Flux1-dev UNET model filename */
  modelName: string
  /** CLIP-L filename for DualCLIPLoader */
  clipL: string
  /** T5-XXL filename for DualCLIPLoader */
  t5xxl: string
  /** VAE filename */
  vaeName: string
  /** Model used for inpainting (separate checkpoint) */
  inpaintModelName: string
}

export const DEFAULT_COMFYUI_CONFIG: ComfyUIConfig = {
  baseUrl: 'http://127.0.0.1:8188',
  enabled: true,
  modelName: 'flux1-dev.safetensors',
  clipL: 'clip_l.safetensors',
  t5xxl: 't5xxl_fp8_e4m3fn.safetensors',
  vaeName: 'ae.safetensors',
  inpaintModelName: 'dreamshaper_8_inpainting.safetensors',
}

export interface GeneratedImage {
  id: string
  filename: string
  subfolder: string
  type: string
  /** Object URL (blob) created from the /view response */
  url: string
  prompt: string
  /** Pipeline node ID this image is attached to */
  nodeId?: string
  style?: string
  aspectRatio?: string
  createdAt: number
}

export type GenerationStatus = 'idle' | 'queued' | 'running' | 'completed' | 'error'

export interface GenerationProgress {
  status: GenerationStatus
  promptId?: string
  step?: number
  totalSteps?: number
  currentNode?: string
  error?: string
}

export interface QueuePromptResponse {
  prompt_id: string
  number: number
  node_errors: Record<string, unknown>
}

export interface ComfyUIImageOutput {
  filename: string
  subfolder: string
  type: string
}

export interface WSExecutedOutput {
  images?: ComfyUIImageOutput[]
}

export interface WSMessageData {
  node?: string
  display_node?: string
  prompt_id?: string
  value?: number
  max?: number
  output?: WSExecutedOutput
  exception_message?: string
}

export interface WSMessage {
  type: string
  data: WSMessageData
}

// ─── Workflow param types ───

export interface Flux1DevParams {
  positivePrompt: string
  negativePrompt?: string
  width?: number
  height?: number
  steps?: number
  guidance?: number
  seed?: number
  modelName?: string
  clipL?: string
  t5xxl?: string
  vaeName?: string
}

export interface InpaintParams {
  positivePrompt: string
  negativePrompt?: string
  /** Filename of the uploaded source image (as returned by /upload/image) */
  imageName: string
  /** Filename of the uploaded mask image */
  maskName: string
  denoise?: number
  steps?: number
  cfg?: number
  seed?: number
  modelName?: string
}

// ─── Aspect ratio helpers ───

export interface AspectRatioOption {
  label: string
  value: string
  width: number
  height: number
}

export const ASPECT_RATIOS: AspectRatioOption[] = [
  { label: 'Square (1:1)', value: '1:1', width: 1024, height: 1024 },
  { label: 'Landscape (16:9)', value: '16:9', width: 1360, height: 768 },
  { label: 'Portrait (9:16)', value: '9:16', width: 768, height: 1360 },
  { label: 'Cinematic (21:9)', value: '21:9', width: 1536, height: 640 },
]

// ─── Style presets ───

export interface StylePreset {
  label: string
  value: string
  suffix: string
}

export const STYLE_PRESETS: StylePreset[] = [
  { label: 'Realistic', value: 'realistic', suffix: 'photorealistic, highly detailed, 8k uhd' },
  { label: 'Cinematic', value: 'cinematic', suffix: 'cinematic lighting, dramatic composition, film still' },
  { label: 'Anime', value: 'anime', suffix: 'anime style, cel shaded, vibrant colors' },
  { label: 'Fantasy Art', value: 'fantasy', suffix: 'fantasy concept art, painterly, digital art' },
  { label: 'Pixel Art', value: 'pixel', suffix: 'pixel art, 16-bit, retro game style' },
  { label: 'Dark Fantasy', value: 'dark', suffix: 'dark fantasy, gothic, dramatic shadows, moody' },
]
