/**
 * Port interface for LLM text generation.
 * Any provider (Ollama, LM Studio, Anthropic, OpenAI-compat) implements this.
 */

export interface LLMRequest {
  prompt: string;
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}

export interface LLMResponse {
  text: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
  };
}

export interface LLMPort {
  readonly id: string;
  readonly name: string;

  /** Check if the provider is available / reachable. */
  healthCheck(): Promise<boolean>;

  /** List available models. */
  listModels(): Promise<string[]>;

  /** Generate a text completion. */
  generate(request: LLMRequest): Promise<LLMResponse>;

  /**
   * Generate a text completion with token-by-token streaming.
   * Yields each text chunk as it arrives.
   * Optional — if not implemented, callers should fall back to generate().
   */
  generateStream?(request: LLMRequest): AsyncGenerator<string, void, unknown>;
}
