import type { LLMProvider, LLMRequest, LLMResponse, LLMConfig } from './types'

export class ClaudeProvider implements LLMProvider {
  readonly type = 'claude' as const
  readonly name = 'Claude (Anthropic)'

  constructor(private config: LLMConfig['claude']) {}

  async healthCheck(): Promise<boolean> {
    if (!this.config.apiKey) return false
    try {
      // Simple check — try listing models or just confirm key format
      return this.config.apiKey.startsWith('sk-ant-')
    } catch {
      return false
    }
  }

  async listModels(): Promise<string[]> {
    return [
      'claude-opus-4-6',
      'claude-sonnet-4-6',
      'claude-haiku-4-5-20251001',
    ]
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    if (!this.config.apiKey) {
      throw new Error('Claude API key not configured. Add your key in Settings.')
    }

    const start = performance.now()

    const body = {
      model: this.config.model,
      max_tokens: this.config.maxTokens,
      temperature: request.temperature ?? this.config.temperature,
      system: request.system,
      messages: [
        { role: 'user', content: request.prompt },
      ],
    }

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const text = await res.text().catch(() => 'Unknown error')
      throw new Error(`Claude API error ${res.status}: ${text}`)
    }

    const data = await res.json()
    const content = data.content?.[0]?.text ?? ''
    const durationMs = performance.now() - start

    let json: unknown = undefined
    if (request.expectJson) {
      json = tryParseJson(content)
    }

    return {
      content,
      json,
      model: this.config.model,
      provider: 'claude',
      durationMs,
      tokens: data.usage ? { input: data.usage.input_tokens, output: data.usage.output_tokens } : undefined,
    }
  }

  updateConfig(config: Partial<LLMConfig['claude']>): void {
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
