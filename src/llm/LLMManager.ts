/**
 * LLMManager — Singleton that manages the active LLM provider.
 * Persists config to localStorage and provides a unified generation API.
 */

import type { LLMConfig, LLMProvider, LLMProviderType, LLMRequest, LLMResponse } from './types'
import { DEFAULT_LLM_CONFIG } from './types'
import { OllamaProvider } from './OllamaProvider'
import { ClaudeProvider } from './ClaudeProvider'
import { OpenAIProvider } from './OpenAIProvider'

const CONFIG_KEY = 'pipeline-llm-config'

export class LLMManager {
  private config: LLMConfig
  private providers: Map<LLMProviderType, LLMProvider> = new Map()
  private static instance: LLMManager | null = null

  private constructor() {
    this.config = this.loadConfig()
    this.initProviders()
  }

  static getInstance(): LLMManager {
    if (!LLMManager.instance) {
      LLMManager.instance = new LLMManager()
    }
    return LLMManager.instance
  }

  /** Get the current config */
  getConfig(): LLMConfig {
    return { ...this.config }
  }

  /** Get the active provider type */
  getActiveProviderType(): LLMProviderType {
    return this.config.provider
  }

  /** Get the active provider instance */
  getActiveProvider(): LLMProvider | null {
    if (this.config.provider === 'none') return null
    return this.providers.get(this.config.provider) ?? null
  }

  /** Update the full config */
  updateConfig(updates: Partial<LLMConfig>): void {
    this.config = { ...this.config, ...updates }
    this.initProviders()
    this.saveConfig()
  }

  /** Update provider-specific config */
  updateProviderConfig<K extends 'ollama' | 'claude' | 'openai'>(
    provider: K,
    updates: Partial<LLMConfig[K]>
  ): void {
    this.config[provider] = { ...this.config[provider], ...updates }
    this.initProviders()
    this.saveConfig()
  }

  /** Switch the active provider */
  setProvider(type: LLMProviderType): void {
    this.config.provider = type
    this.saveConfig()
  }

  /** Generate using the active provider. Falls back to null if provider is 'none'. */
  async generate(request: LLMRequest): Promise<LLMResponse | null> {
    const provider = this.getActiveProvider()
    if (!provider) return null

    return provider.generate(request)
  }

  /** Check if the active provider is reachable */
  async healthCheck(): Promise<{ ok: boolean; provider: LLMProviderType; error?: string }> {
    const provider = this.getActiveProvider()
    if (!provider) return { ok: true, provider: 'none' }

    try {
      const ok = await provider.healthCheck()
      return { ok, provider: this.config.provider, error: ok ? undefined : 'Provider not reachable' }
    } catch (err) {
      return { ok: false, provider: this.config.provider, error: err instanceof Error ? err.message : String(err) }
    }
  }

  /** List models from the active provider */
  async listModels(): Promise<string[]> {
    const provider = this.getActiveProvider()
    if (!provider) return []
    return provider.listModels()
  }

  /** Get all available provider types and their display names */
  getAvailableProviders(): { type: LLMProviderType; name: string }[] {
    return [
      { type: 'ollama', name: 'Ollama (Local)' },
      { type: 'claude', name: 'Claude (Anthropic)' },
      { type: 'openai', name: 'OpenAI-Compatible' },
      { type: 'none', name: 'Templates Only (No LLM)' },
    ]
  }

  private initProviders(): void {
    this.providers.set('ollama', new OllamaProvider(this.config.ollama))
    this.providers.set('claude', new ClaudeProvider(this.config.claude))
    this.providers.set('openai', new OpenAIProvider(this.config.openai))
  }

  private loadConfig(): LLMConfig {
    try {
      const raw = localStorage.getItem(CONFIG_KEY)
      if (raw) {
        const saved = JSON.parse(raw)
        // Deep merge per sub-config so new default fields survive saved configs
        return {
          ...DEFAULT_LLM_CONFIG,
          ...saved,
          ollama: { ...DEFAULT_LLM_CONFIG.ollama, ...saved.ollama },
          claude: { ...DEFAULT_LLM_CONFIG.claude, ...saved.claude },
          openai: { ...DEFAULT_LLM_CONFIG.openai, ...saved.openai },
        }
      }
    } catch { /* use defaults */ }
    return { ...DEFAULT_LLM_CONFIG }
  }

  private saveConfig(): void {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(this.config))
    } catch { /* storage full */ }
  }
}
