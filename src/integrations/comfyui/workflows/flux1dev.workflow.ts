/**
 * Flux1-dev workflow for ComfyUI API.
 *
 * Uses the native ComfyUI Flux node suite:
 *   UNETLoader → DualCLIPLoader → VAELoader
 *   CLIPTextEncodeFlux → BasicGuider
 *   RandomNoise → BasicScheduler → KSamplerSelect → SamplerCustomAdvanced
 *   VAEDecode → SaveImage
 */

import type { Flux1DevParams } from '../types'

export function buildFlux1DevWorkflow(
  params: Flux1DevParams,
): Record<string, unknown> {
  const {
    positivePrompt,
    negativePrompt = '',
    width = 1024,
    height = 1024,
    steps = 20,
    guidance = 3.5,
    seed = Math.floor(Math.random() * 2 ** 32),
    modelName = 'flux1-dev.safetensors',
    clipL = 'clip_l.safetensors',
    t5xxl = 't5xxl_fp8_e4m3fn.safetensors',
    vaeName = 'ae.safetensors',
  } = params

  // Negative prompt is unused by Flux natively but kept for parity
  void negativePrompt

  return {
    // 1 — Load Flux UNET
    '1': {
      class_type: 'UNETLoader',
      inputs: {
        unet_name: modelName,
        weight_dtype: 'fp8_e4m3fn',
      },
    },

    // 2 — Load dual CLIP (CLIP-L + T5-XXL)
    '2': {
      class_type: 'DualCLIPLoader',
      inputs: {
        clip_name1: clipL,
        clip_name2: t5xxl,
        type: 'flux',
        device: 'default',
      },
    },

    // 3 — Load VAE
    '3': {
      class_type: 'VAELoader',
      inputs: {
        vae_name: vaeName,
      },
    },

    // 4 — Encode text with Flux CLIP encoder
    '4': {
      class_type: 'CLIPTextEncodeFlux',
      inputs: {
        clip_l: positivePrompt,
        t5xxl: positivePrompt,
        guidance,
        clip: ['2', 0],
      },
    },

    // 5 — Empty SD3/Flux latent image
    '5': {
      class_type: 'EmptySD3LatentImage',
      inputs: {
        width,
        height,
        batch_size: 1,
      },
    },

    // 6 — Random noise with seed
    '6': {
      class_type: 'RandomNoise',
      inputs: {
        noise_seed: seed,
      },
    },

    // 7 — Basic guider (model + conditioning)
    '7': {
      class_type: 'BasicGuider',
      inputs: {
        model: ['1', 0],
        conditioning: ['4', 0],
      },
    },

    // 8 — Sampler selection
    '8': {
      class_type: 'KSamplerSelect',
      inputs: {
        sampler_name: 'euler',
      },
    },

    // 9 — Scheduler (simple = Flux-appropriate)
    '9': {
      class_type: 'BasicScheduler',
      inputs: {
        model: ['1', 0],
        scheduler: 'simple',
        steps,
        denoise: 1.0,
      },
    },

    // 10 — Run sampling
    '10': {
      class_type: 'SamplerCustomAdvanced',
      inputs: {
        noise: ['6', 0],
        guider: ['7', 0],
        sampler: ['8', 0],
        sigmas: ['9', 0],
        latent_image: ['5', 0],
      },
    },

    // 11 — Decode latent to pixel space
    '11': {
      class_type: 'VAEDecode',
      inputs: {
        samples: ['10', 0],
        vae: ['3', 0],
      },
    },

    // 12 — Save output
    '12': {
      class_type: 'SaveImage',
      inputs: {
        filename_prefix: 'pipeline_idle',
        images: ['11', 0],
      },
    },
  }
}
