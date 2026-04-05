/**
 * Port interface for vision model (image description).
 * Implementations: Ollama vision, LM Studio multimodal, Claude vision, etc.
 */

export interface VisionRequest {
  /** Base64-encoded image data. */
  imageBase64: string;
  /** MIME type of the image. */
  mimeType: string;
  /** Prompt guiding the description. */
  prompt: string;
  model?: string;
  maxTokens?: number;
}

export interface VisionResponse {
  text: string;
  model: string;
}

export interface VisionPort {
  readonly id: string;
  readonly name: string;

  healthCheck(): Promise<boolean>;
  describe(request: VisionRequest): Promise<VisionResponse>;
}
