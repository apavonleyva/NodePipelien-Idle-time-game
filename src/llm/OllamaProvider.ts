import type { LLMProvider, LLMRequest, LLMResponse, LLMConfig } from './types'

export class OllamaProvider implements LLMProvider {
  readonly type = 'ollama' as const
  readonly name = 'Ollama (Local)'

  constructor(private config: LLMConfig['ollama']) {}

  async healthCheck(): Promise<boolean> {
    try {
      const res = await fetch(`${this.config.baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(5000),
      })
      return res.ok
    } catch {
      return false
    }
  }

  async listModels(): Promise<string[]> {
    try {
      const res = await fetch(`${this.config.baseUrl}/api/tags`)
      if (!res.ok) return []
      const data = await res.json()
      return (data.models ?? []).map((m: { name: string }) => m.name)
    } catch {
      return []
    }
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const start = performance.now()

    const body = {
      model: this.config.model,
      system: request.system,
      prompt: request.prompt,
      stream: false,
      options: {
        temperature: request.temperature ?? this.config.temperature,
        num_predict: 4096,
      },
      ...(request.expectJson ? { format: 'json' } : {}),
    }

    const res = await fetch(`${this.config.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.config.timeoutMs),
    })

    if (!res.ok) {
      const text = await res.text().catch(() => 'Unknown error')
      throw new Error(`Ollama error ${res.status}: ${text}`)
    }

    const data = await res.json()
    const content: string = data.response ?? ''
    const durationMs = performance.now() - start

    let json: unknown = undefined
    if (request.expectJson) {
      json = tryParseJson(content)
    }

    return {
      content,
      json,
      model: this.config.model,
      provider: 'ollama',
      durationMs,
      tokens: data.eval_count ? { input: data.prompt_eval_count ?? 0, output: data.eval_count } : undefined,
    }
  }

  updateConfig(config: Partial<LLMConfig['ollama']>): void {
    Object.assign(this.config, config)
  }
}

function tryParseJson(text: string): unknown {
  // Try direct parse
  try { return JSON.parse(text) } catch { /* continue */ }

  // Try extracting JSON from markdown code blocks
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/)
  if (codeBlockMatch) {
    try { return JSON.parse(codeBlockMatch[1]) } catch { /* continue */ }
  }

  // Try finding first { or [ to end of matching bracket
  const start = text.search(/[{[]/)
  if (start >= 0) {
    const bracket = text[start]
    const closeBracket = bracket === '{' ? '}' : ']'
    let depth = 0
    for (let i = start; i < text.length; i++) {
      if (text[i] === bracket) depth++
      if (text[i] === closeBracket) depth--
      if (depth === 0) {
        try { return JSON.parse(text.slice(start, i + 1)) } catch { break }
      }
    }
  }

  return undefined
}
