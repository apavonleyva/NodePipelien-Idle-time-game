/**
 * Flux1-dev workflow builder for ComfyUI.
 * Node graph: UNETLoader → DualCLIPLoader → CLIPTextEncodeFlux → BasicGuider
 *              → SamplerCustomAdvanced → VAEDecode → SaveImage
 *
 * Node model names default to empty strings — callers should supply real model
 * filenames from the imageGenSlice config before using this.
 */

export interface Flux1DevParams {
  prompt: string;
  negativePrompt: string;
  width: number;
  height: number;
  steps: number;
  cfg: number;
  seed: number;
  /** UNET model filename (e.g. "flux1-dev.safetensors") */
  unetModel: string;
  /** VAE model filename (e.g. "ae.safetensors") */
  vaeModel: string;
  /** CLIP-L model filename */
  clipL: string;
  /** CLIP-G model filename */
  clipG: string;
  /** T5-XXL model filename */
  t5xxl: string;
}

/**
 * Returns a ComfyUI API-format workflow object for Flux1-dev text-to-image.
 * Node IDs are stable strings so callers can patch inputs if needed.
 */
export function buildFlux1DevWorkflow(params: Flux1DevParams): Record<string, unknown> {
  const {
    prompt,
    negativePrompt,
    width,
    height,
    steps,
    cfg,
    seed,
    unetModel,
    vaeModel,
    clipL,
    clipG,
    t5xxl,
  } = params;

  return {
    // 1 — Load UNET (Flux uses a separate unet + VAE)
    '1': {
      class_type: 'UNETLoader',
      inputs: {
        unet_name: unetModel,
        weight_dtype: 'default',
      },
    },

    // 2 — Load dual CLIP (CLIP-L + T5-XXL for Flux)
    '2': {
      class_type: 'DualCLIPLoader',
      inputs: {
        clip_name1: clipL,
        clip_name2: t5xxl,
        type: 'flux',
      },
    },

    // 3 — Encode positive prompt via CLIPTextEncodeFlux
    '3': {
      class_type: 'CLIPTextEncodeFlux',
      inputs: {
        clip: ['2', 0],
        clip_l: prompt,
        t5xxl: prompt,
        guidance: cfg,
      },
    },

    // 4 — Encode negative prompt (used only in guidance; Flux ignores it for unet)
    '4': {
      class_type: 'CLIPTextEncodeFlux',
      inputs: {
        clip: ['2', 0],
        clip_l: negativePrompt,
        t5xxl: negativePrompt,
        guidance: 0,
      },
    },

    // 5 — Load VAE
    '5': {
      class_type: 'VAELoader',
      inputs: {
        vae_name: vaeModel,
      },
    },

    // 6 — Empty latent image
    '6': {
      class_type: 'EmptyLatentImage',
      inputs: {
        width,
        height,
        batch_size: 1,
      },
    },

    // 7 — BasicGuider combines model + conditioning
    '7': {
      class_type: 'BasicGuider',
      inputs: {
        model: ['1', 0],
        conditioning: ['3', 0],
      },
    },

    // 8 — RandomNoise for seeding
    '8': {
      class_type: 'RandomNoise',
      inputs: {
        noise_seed: seed,
      },
    },

    // 9 — BasicScheduler for sigmas
    '9': {
      class_type: 'BasicScheduler',
      inputs: {
        model: ['1', 0],
        scheduler: 'simple',
        steps,
        denoise: 1.0,
      },
    },

    // 10 — SamplerCustomAdvanced
    '10': {
      class_type: 'SamplerCustomAdvanced',
      inputs: {
        noise: ['8', 0],
        guider: ['7', 0],
        sampler: ['11', 0],
        sigmas: ['9', 0],
        latent_image: ['6', 0],
      },
    },

    // 11 — KSamplerSelect (euler for Flux)
    '11': {
      class_type: 'KSamplerSelect',
      inputs: {
        sampler_name: 'euler',
      },
    },

    // 12 — VAEDecode
    '12': {
      class_type: 'VAEDecode',
      inputs: {
        samples: ['10', 0],
        vae: ['5', 0],
      },
    },

    // 13 — SaveImage (output node)
    '13': {
      class_type: 'SaveImage',
      inputs: {
        images: ['12', 0],
        filename_prefix: 'idle_creator',
      },
    },

    // Unused CLIP-G input slot — still load it for completeness
    '14': {
      class_type: 'CLIPLoader',
      inputs: {
        clip_name: clipG,
        type: 'stable_diffusion',
      },
    },
  };
}
