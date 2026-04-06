import type { LLMProvider, LLMRequest, LLMResponse, LLMConfig } from './types'

/**
 * OpenAI-compatible provider — works with OpenAI, LM Studio,
 * text-generation-webui, and any OpenAI-compatible API.
 */
export class OpenAIProvider implements LLMProvider {
  readonly type = 'openai' as const
  readonly name = 'OpenAI-Compatible'

  constructor(private config: LLMConfig['openai']) {}

  async healthCheck(): Promise<boolean> {
    try {
      const res = await fetch(`${this.config.baseUrl}/models`, {
        headers: this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : {},
        signal: AbortSignal.timeout(5000),
      })
      return res.ok
    } catch {
      return false
    }
  }

  async listModels(): Promise<string[]> {
    try {
      const res = await fetch(`${this.config.baseUrl}/models`, {
        headers: this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : {},
      })
      if (!res.ok) return []
      const data = await res.json()
      return (data.data ?? []).map((m: { id: string }) => m.id)
    } catch {
      return []
    }
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const start = performance.now()

    const body = {
      model: this.config.model,
      max_tokens: this.config.maxTokens,
      temperature: request.temperature ?? this.config.temperature,
      messages: [
        { role: 'system', content: request.system },
        { role: 'user', content: request.prompt },
      ],
      ...(request.expectJson ? { response_format: { type: 'json_object' } } : {}),
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (this.config.apiKey) headers['Authorization'] = `Bearer ${this.config.apiKey}`

    const res = await fetch(`${this.config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const text = await res.text().catch(() => 'Unknown error')
      throw new Error(`OpenAI API error ${res.status}: ${text}`)
    }

    const data = await res.json()
    const content = data.choices?.[0]?.message?.content ?? ''
    const durationMs = performance.now() - start

    let json: unknown = undefined
    if (request.expectJson) {
      json = tryParseJson(content)
    }

    return {
      content,
      json,
      model: this.config.model,
      provider: 'openai',
      durationMs,
      tokens: data.usage ? { input: data.usage.prompt_tokens, output: data.usage.completion_tokens } : undefined,
    }
  }

  updateConfig(config: Partial<LLMConfig['openai']>): void {
    Object.assign(this.config, config)
  }
}

function tryParseJson(text: string): unknown {
  try { return JSON.parse(text) } catch { /* continue */ }
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/)
  if (codeBlockMatch) {
    try { return JSON.parse(codeBlockMatch[1]) } catch { /* continue */ }
  }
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
