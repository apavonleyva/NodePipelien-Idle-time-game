/**
 * QwenImageEditor — uses Qwen2-VL (via Ollama or a direct HTTP endpoint)
 * to interpret an image + instruction and return an enhanced edit prompt.
 *
 * Since Qwen2-VL is a vision-language model (not an image generation model),
 * this adapter returns a detailed text description of the desired edit.
 * The ComfyUI adapter chains this output into a generation workflow.
 *
 * Ollama API:  POST http://localhost:11434/api/generate
 * Fallback:    POST {endpoint}/v1/chat/completions  (OpenAI-compatible)
 */

export interface QwenConfig {
  /** Base URL for Ollama (default: http://localhost:11434) */
  ollamaUrl: string
  /** Qwen model name in Ollama (default: qwen2-vl:7b) */
  model: string
  /** Fallback endpoint if Ollama is unavailable (OpenAI-compatible) */
  fallbackUrl: string
}

export const DEFAULT_QWEN_CONFIG: QwenConfig = {
  ollamaUrl: 'http://localhost:11434',
  model: 'qwen2-vl:7b',
  fallbackUrl: 'http://localhost:8080',
}

interface OllamaGenerateResponse {
  response: string
  done: boolean
}

interface OpenAIMessage {
  role: string
  content: string | OpenAIContentPart[]
}

interface OpenAIContentPart {
  type: 'text' | 'image_url'
  text?: string
  image_url?: { url: string }
}

interface OpenAIChatResponse {
  choices: Array<{ message: { content: string } }>
}

export class QwenImageEditor {
  private config: QwenConfig

  constructor(config: Partial<QwenConfig> = {}) {
    this.config = { ...DEFAULT_QWEN_CONFIG, ...config }
  }

  /**
   * editImage — sends an image + instruction to Qwen and returns an
   * enhanced prompt describing what the edited image should look like.
   *
   * The returned string is suitable for use as a ComfyUI generation prompt.
   */
  async editImage(imageBase64: string, instruction: string): Promise<string> {
    // Try Ollama first, fall back to OpenAI-compatible endpoint
    try {
      return await this.callOllama(imageBase64, instruction)
    } catch (ollamaErr) {
      console.warn('[QwenImageEditor] Ollama unavailable, trying fallback:', ollamaErr)
      try {
        return await this.callFallback(imageBase64, instruction)
      } catch (fallbackErr) {
        console.warn('[QwenImageEditor] Fallback also failed:', fallbackErr)
        // Last resort: use the instruction as-is as the prompt
        return instruction
      }
    }
  }

  private buildSystemPrompt(): string {
    return (
      'You are an expert image editor assistant. ' +
      'Given an image and an editing instruction, describe in detail what the edited image should look like. ' +
      'Write your response as a vivid, detailed image generation prompt (2-4 sentences). ' +
      'Preserve all elements of the original image that are not mentioned in the instruction. ' +
      'Do not explain — only output the prompt.'
    )
  }

  private async callOllama(imageBase64: string, instruction: string): Promise<string> {
    const url = `${this.config.ollamaUrl.replace(/\/$/, '')}/api/generate`

    const body = JSON.stringify({
      model: this.config.model,
      prompt: `${this.buildSystemPrompt()}\n\nInstruction: ${instruction}`,
      images: [imageBase64],
      stream: false,
    })

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(30_000),
    })

    if (!resp.ok) throw new Error(`Ollama responded ${resp.status}`)

    const data = (await resp.json()) as OllamaGenerateResponse
    return data.response.trim()
  }

  private async callFallback(imageBase64: string, instruction: string): Promise<string> {
    const url = `${this.config.fallbackUrl.replace(/\/$/, '')}/v1/chat/completions`

    const messages: OpenAIMessage[] = [
      {
        role: 'system',
        content: this.buildSystemPrompt(),
      },
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: `data:image/png;base64,${imageBase64}` },
          },
          {
            type: 'text',
            text: `Instruction: ${instruction}`,
          },
        ],
      },
    ]

    const body = JSON.stringify({
      model: this.config.model,
      messages,
      max_tokens: 300,
    })

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(30_000),
    })

    if (!resp.ok) throw new Error(`Fallback endpoint responded ${resp.status}`)

    const data = (await resp.json()) as OpenAIChatResponse
    return data.choices[0]?.message?.content?.trim() ?? instruction
  }
}
