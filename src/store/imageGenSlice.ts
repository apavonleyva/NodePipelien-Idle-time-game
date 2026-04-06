/**
 * ImageGen slice — manages ComfyUI/Qwen image generation state.
 * Separate from the existing imageSlice (which handles ImageAsset entities).
 */

import type { StateCreator } from 'zustand';

/** A single generated image result stored in session memory. */
export interface GeneratedImage {
  id: string;
  /** Base64 data URL of the generated image. */
  imageBase64: string;
  /** Prompt used to generate this image. */
  prompt: string;
  /** Unix timestamp (ms). */
  timestamp: number;
  /** Node ID this image has been assigned to, if any. */
  attachedNodeId?: string;
}

export interface ComfyUIConfig {
  /** ComfyUI server URL. */
  url: string;
  /** Whether ComfyUI integration is enabled. */
  enabled: boolean;
  /** UNET model filename (Flux1-dev). */
  unetModel: string;
  /** VAE model filename. */
  vaeModel: string;
  /** CLIP-L model filename. */
  clipL: string;
  /** CLIP-G model filename. */
  clipG: string;
  /** T5-XXL model filename. */
  t5xxl: string;
  /** SD checkpoint for inpainting. */
  sdCheckpoint: string;
}

export interface ImageGenSlice {
  /** Generated images from this session. */
  generatedImages: GeneratedImage[];

  /** Current generation progress (0–100). */
  generationProgress: number;

  /** Node ID for which the ImageGenPanel was opened (null = not open). */
  selectedNodeForImage: string | null;

  /** Whether the ImageGenPanel modal is open. */
  imageGenPanelOpen: boolean;

  /** ComfyUI backend configuration. */
  comfyuiConfig: ComfyUIConfig;

  /**
   * Qwen endpoint — Ollama base URL used by QwenImageEditor.
   */
  qwenEndpoint: string;

  /**
   * Maps nodeId → generated image ID (the image currently assigned to that node).
   * Separate from ImageSlice.attachedNodeIds which covers uploaded ImageAssets.
   */
  nodeImageMap: Record<string, string>;

  // ─── Actions ───────────────────────────────────────────────────────────────
  addGeneratedImage: (image: GeneratedImage) => void;
  removeGeneratedImage: (imageId: string) => void;
  setGenerationProgress: (progress: number) => void;
  openImageGen: (nodeId: string | null) => void;
  closeImageGen: () => void;
  assignImageToNode: (imageId: string, nodeId: string) => void;
  unassignImageFromNode: (nodeId: string) => void;
  updateComfyuiConfig: (patch: Partial<ComfyUIConfig>) => void;
  setQwenEndpoint: (url: string) => void;
}

const DEFAULT_COMFYUI_CONFIG: ComfyUIConfig = {
  url: 'http://127.0.0.1:8188',
  enabled: false,
  unetModel: '',
  vaeModel: '',
  clipL: '',
  clipG: '',
  t5xxl: '',
  sdCheckpoint: '',
};

export const createImageGenSlice: StateCreator<ImageGenSlice, [], [], ImageGenSlice> = (set) => ({
  generatedImages: [],
  generationProgress: 0,
  selectedNodeForImage: null,
  imageGenPanelOpen: false,
  comfyuiConfig: DEFAULT_COMFYUI_CONFIG,
  qwenEndpoint: 'http://127.0.0.1:11434',
  nodeImageMap: {},

  addGeneratedImage: (image) =>
    set((state) => ({
      generatedImages: [image, ...state.generatedImages].slice(0, 100),
    })),

  removeGeneratedImage: (imageId) =>
    set((state) => {
      const generatedImages = state.generatedImages.filter((img) => img.id !== imageId);
      const nodeImageMap = { ...state.nodeImageMap };
      for (const [nodeId, id] of Object.entries(nodeImageMap)) {
        if (id === imageId) delete nodeImageMap[nodeId];
      }
      return { generatedImages, nodeImageMap };
    }),

  setGenerationProgress: (progress) => set({ generationProgress: progress }),

  openImageGen: (nodeId) =>
    set({ imageGenPanelOpen: true, selectedNodeForImage: nodeId }),

  closeImageGen: () =>
    set({ imageGenPanelOpen: false, selectedNodeForImage: null, generationProgress: 0 }),

  assignImageToNode: (imageId, nodeId) =>
    set((state) => {
      const nodeImageMap = { ...state.nodeImageMap, [nodeId]: imageId };
      const generatedImages = state.generatedImages.map((img) =>
        img.id === imageId ? { ...img, attachedNodeId: nodeId } : img,
      );
      return { nodeImageMap, generatedImages };
    }),

  unassignImageFromNode: (nodeId) =>
    set((state) => {
      const imageId = state.nodeImageMap[nodeId];
      const nodeImageMap = { ...state.nodeImageMap };
      delete nodeImageMap[nodeId];
      const generatedImages = imageId
        ? state.generatedImages.map((img) =>
            img.id === imageId ? { ...img, attachedNodeId: undefined } : img,
          )
        : state.generatedImages;
      return { nodeImageMap, generatedImages };
    }),

  updateComfyuiConfig: (patch) =>
    set((state) => ({
      comfyuiConfig: { ...state.comfyuiConfig, ...patch },
    })),

  setQwenEndpoint: (url) => set({ qwenEndpoint: url }),
});
