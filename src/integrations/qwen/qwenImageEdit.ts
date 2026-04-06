/**
 * Qwen image editor — uses a multimodal LLM to generate an enhanced prompt
 * from an existing image and a natural-language instruction.
 *
 * Strategy:
 *  1. Try Ollama /api/generate with qwen2-vl (local multimodal model).
 *  2. Fall back to an OpenAI-compatible endpoint if Ollama fails.
 *
 * Returns the model's text response, which callers use as an enhanced prompt
 * for a subsequent ComfyUI generation pass.
 */

export interface QwenConfig {
  /** Ollama base URL, e.g. "http://127.0.0.1:11434" */
  ollamaUrl: string;
  /** OpenAI-compatible fallback URL, e.g. "http://127.0.0.1:1234/v1" */
  openaiCompatUrl?: string;
  /** Timeout per attempt in ms. */
  timeoutMs?: number;
}

/** Strip the data URL prefix so we can pass raw base64 to the API. */
function stripDataUrlPrefix(base64: string): string {
  return base64.replace(/^data:[^;]+;base64,/, '');
}

/** Determine MIME type from a base64 data URL (defaults to image/png). */
function mimeFromDataUrl(base64: string): string {
  const match = /^data:([^;]+);base64,/.exec(base64);
  return match?.[1] ?? 'image/png';
}

export class QwenImageEditor {
  private readonly config: Required<QwenConfig>;

  constructor(config: QwenConfig) {
    this.config = {
      ollamaUrl: config.ollamaUrl.replace(/\/$/, ''),
      openaiCompatUrl: (config.openaiCompatUrl ?? '').replace(/\/$/, ''),
      timeoutMs: config.timeoutMs ?? 30_000,
    };
  }

  /**
   * Analyse `imageBase64` and `instruction`, returning an enhanced generation
   * prompt that captures both the original image's content and requested edits.
   *
   * @param imageBase64 - Full data URL or raw base64 of the source image.
   * @param instruction - Natural-language edit instruction, e.g. "make it rainy".
   */
  async editImage(imageBase64: string, instruction: string): Promise<string> {
    // Try Ollama first
    const ollamaResult = await this.tryOllama(imageBase64, instruction);
    if (ollamaResult !== null) return ollamaResult;

    // Fallback to OpenAI-compatible endpoint
    if (this.config.openaiCompatUrl) {
      const openaiResult = await this.tryOpenAICompat(imageBase64, instruction);
      if (openaiResult !== null) return openaiResult;
    }

    throw new Error(
      'QwenImageEditor: all endpoints failed. Check that Ollama is running with qwen2-vl or configure an OpenAI-compatible fallback.',
    );
  }

  private async tryOllama(imageBase64: string, instruction: string): Promise<string | null> {
    try {
      const rawBase64 = stripDataUrlPrefix(imageBase64);
      const body = {
        model: 'qwen2-vl',
        prompt: buildSystemPrompt(instruction),
        images: [rawBase64],
        stream: false,
        options: { temperature: 0.6, num_predict: 512 },
      };

      const response = await fetch(`${this.config.ollamaUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });

      if (!response.ok) return null;

      const json = await response.json() as { response?: string };
      return json.response?.trim() ?? null;
    } catch {
      return null;
    }
  }

  private async tryOpenAICompat(imageBase64: string, instruction: string): Promise<string | null> {
    if (!this.config.openaiCompatUrl) return null;

    try {
      const mimeType = mimeFromDataUrl(imageBase64);
      const rawBase64 = stripDataUrlPrefix(imageBase64);
      const dataUrl = `data:${mimeType};base64,${rawBase64}`;

      const body = {
        model: 'qwen2-vl',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: { url: dataUrl },
              },
              {
                type: 'text',
                text: buildSystemPrompt(instruction),
              },
            ],
          },
        ],
        max_tokens: 512,
        temperature: 0.6,
      };

      const response = await fetch(`${this.config.openaiCompatUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });

      if (!response.ok) return null;

      const json = await response.json() as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return json.choices?.[0]?.message?.content?.trim() ?? null;
    } catch {
      return null;
    }
  }
}

/** Build the system prompt sent to Qwen for image analysis + edit description. */
function buildSystemPrompt(instruction: string): string {
  return (
    'You are an expert image-generation prompt writer. ' +
    'Analyse the provided image thoroughly and describe it in rich visual detail. ' +
    'Then incorporate the following edit instruction into the description, ' +
    'producing a single, self-contained Stable Diffusion prompt that captures ' +
    'both the original scene and the requested change. ' +
    'Output ONLY the prompt text, no preamble.\n\n' +
    `Edit instruction: ${instruction}`
  );
}
