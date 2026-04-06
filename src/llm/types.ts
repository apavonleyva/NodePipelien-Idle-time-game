/** LLM provider configuration and interfaces */

export type LLMProviderType = 'ollama' | 'claude' | 'openai' | 'none'

export interface LLMConfig {
  provider: LLMProviderType
  /** Ollama settings */
  ollama: {
    baseUrl: string
    model: string
    /** Lower = more deterministic, higher = more creative */
    temperature: number
    /** Request timeout in ms */
    timeoutMs: number
  }
  /** Claude API settings */
  claude: {
    apiKey: string
    model: string
    temperature: number
    maxTokens: number
  }
  /** OpenAI-compatible settings */
  openai: {
    baseUrl: string
    apiKey: string
    model: string
    temperature: number
    maxTokens: number
  }
}

export interface LLMRequest {
  /** System prompt setting context for the generation */
  system: string
  /** User prompt with specific generation instructions */
  prompt: string
  /** Temperature override for this specific request (optional) */
  temperature?: number
  /** Expected JSON output — if true, the provider will try to parse/validate JSON */
  expectJson?: boolean
}

export interface LLMResponse {
  content: string
  /** Parsed JSON if expectJson was true and parsing succeeded */
  json?: unknown
  /** Model that was used */
  model: string
  /** Provider that handled the request */
  provider: LLMProviderType
  /** Generation time in ms */
  durationMs: number
  /** Token counts if available */
  tokens?: { input: number; output: number }
}

export interface LLMProvider {
  readonly type: LLMProviderType
  readonly name: string
  /** Test if the provider is reachable */
  healthCheck(): Promise<boolean>
  /** List available models */
  listModels(): Promise<string[]>
  /** Generate a completion */
  generate(request: LLMRequest): Promise<LLMResponse>
}

export const DEFAULT_LLM_CONFIG: LLMConfig = {
  provider: 'ollama',
  ollama: {
    baseUrl: 'http://localhost:11434',
    model: 'mistral-nemo',
    temperature: 0.7,
    timeoutMs: 120000,
  },
  claude: {
    apiKey: '',
    model: 'claude-sonnet-4-6',
    temperature: 0.7,
    maxTokens: 4096,
  },
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    temperature: 0.7,
    maxTokens: 4096,
  },
}
