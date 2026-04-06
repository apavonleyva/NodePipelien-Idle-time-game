/**
 * SD inpaint workflow for ComfyUI API.
 *
 * Uses a standard SD inpainting checkpoint (e.g. dreamshaper_8_inpainting):
 *   CheckpointLoaderSimple
 *   LoadImage (source) + LoadImage (mask)
 *   VAEEncodeForInpaint → KSampler → VAEDecode → SaveImage
 */

import type { InpaintParams } from '../types'

export function buildInpaintWorkflow(
  params: InpaintParams,
): Record<string, unknown> {
  const {
    positivePrompt,
    negativePrompt = 'blurry, low quality, artifacts, watermark',
    imageName,
    maskName,
    denoise = 0.85,
    steps = 20,
    cfg = 7,
    seed = Math.floor(Math.random() * 2 ** 32),
    modelName = 'dreamshaper_8_inpainting.safetensors',
  } = params

  return {
    // 1 — Load inpainting checkpoint
    '1': {
      class_type: 'CheckpointLoaderSimple',
      inputs: {
        ckpt_name: modelName,
      },
    },

    // 2 — Load source image (uploaded to ComfyUI via /upload/image)
    '2': {
      class_type: 'LoadImage',
      inputs: {
        image: imageName,
      },
    },

    // 3 — Load mask image (white = inpaint area, black = keep)
    '3': {
      class_type: 'LoadImage',
      inputs: {
        image: maskName,
      },
    },

    // 4 — Encode image + mask into inpaint latent
    '4': {
      class_type: 'VAEEncodeForInpaint',
      inputs: {
        pixels: ['2', 0],
        vae: ['1', 2],
        mask: ['3', 0],
        grow_mask_by: 6,
      },
    },

    // 5 — Positive conditioning
    '5': {
      class_type: 'CLIPTextEncode',
      inputs: {
        text: positivePrompt,
        clip: ['1', 1],
      },
    },

    // 6 — Negative conditioning
    '6': {
      class_type: 'CLIPTextEncode',
      inputs: {
        text: negativePrompt,
        clip: ['1', 1],
      },
    },

    // 7 — Sample with partial denoise (preserves unmasked areas)
    '7': {
      class_type: 'KSampler',
      inputs: {
        model: ['1', 0],
        positive: ['5', 0],
        negative: ['6', 0],
        latent_image: ['4', 0],
        seed,
        steps,
        cfg,
        sampler_name: 'euler',
        scheduler: 'normal',
        denoise,
      },
    },

    // 8 — Decode latent
    '8': {
      class_type: 'VAEDecode',
      inputs: {
        samples: ['7', 0],
        vae: ['1', 2],
      },
    },

    // 9 — Save output
    '9': {
      class_type: 'SaveImage',
      inputs: {
        filename_prefix: 'inpaint',
        images: ['8', 0],
      },
    },
  }
}
