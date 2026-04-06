/**
 * SD-based inpainting workflow for ComfyUI.
 * Uses VAEEncodeForInpaint + KSampler on a standard checkpoint.
 * Expects source image and mask to be uploaded first via ComfyUIClient.uploadImage.
 */

export interface InpaintParams {
  prompt: string;
  negativePrompt: string;
  /** Filename returned by ComfyUI after uploading the source image. */
  imageFilename: string;
  /** Filename returned by ComfyUI after uploading the mask image. */
  maskFilename: string;
  width: number;
  height: number;
  steps: number;
  cfg: number;
  seed: number;
  /** SD checkpoint filename (e.g. "v1-5-pruned-emaonly.ckpt") */
  checkpointModel: string;
  /** Denoise strength for inpainting (0.7–1.0 recommended). */
  denoise: number;
}

/**
 * Returns a ComfyUI API-format workflow for SD inpainting.
 */
export function buildInpaintWorkflow(params: InpaintParams): Record<string, unknown> {
  const {
    prompt,
    negativePrompt,
    imageFilename,
    maskFilename,
    width,
    height,
    steps,
    cfg,
    seed,
    checkpointModel,
    denoise,
  } = params;

  return {
    // 1 — Load checkpoint
    '1': {
      class_type: 'CheckpointLoaderSimple',
      inputs: {
        ckpt_name: checkpointModel,
      },
    },

    // 2 — Positive conditioning
    '2': {
      class_type: 'CLIPTextEncode',
      inputs: {
        text: prompt,
        clip: ['1', 1],
      },
    },

    // 3 — Negative conditioning
    '3': {
      class_type: 'CLIPTextEncode',
      inputs: {
        text: negativePrompt,
        clip: ['1', 1],
      },
    },

    // 4 — Load source image from ComfyUI's input folder
    '4': {
      class_type: 'LoadImage',
      inputs: {
        image: imageFilename,
        upload: 'image',
      },
    },

    // 5 — Load mask image
    '5': {
      class_type: 'LoadImage',
      inputs: {
        image: maskFilename,
        upload: 'image',
      },
    },

    // 6 — Convert mask image to mask channel
    '6': {
      class_type: 'ImageToMask',
      inputs: {
        image: ['5', 0],
        channel: 'red',
      },
    },

    // 7 — Scale image to target size
    '7': {
      class_type: 'ImageScale',
      inputs: {
        image: ['4', 0],
        upscale_method: 'lanczos',
        width,
        height,
        crop: 'center',
      },
    },

    // 8 — VAEEncodeForInpaint (encodes image + mask together)
    '8': {
      class_type: 'VAEEncodeForInpaint',
      inputs: {
        pixels: ['7', 0],
        vae: ['1', 2],
        mask: ['6', 0],
        grow_mask_by: 6,
      },
    },

    // 9 — KSampler
    '9': {
      class_type: 'KSampler',
      inputs: {
        model: ['1', 0],
        positive: ['2', 0],
        negative: ['3', 0],
        latent_image: ['8', 0],
        seed,
        steps,
        cfg,
        sampler_name: 'euler_ancestral',
        scheduler: 'karras',
        denoise,
      },
    },

    // 10 — VAEDecode
    '10': {
      class_type: 'VAEDecode',
      inputs: {
        samples: ['9', 0],
        vae: ['1', 2],
      },
    },

    // 11 — SaveImage
    '11': {
      class_type: 'SaveImage',
      inputs: {
        images: ['10', 0],
        filename_prefix: 'idle_creator_inpaint',
      },
    },
  };
}
