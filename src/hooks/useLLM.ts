/**
 * useLLM — React hook for LLM configuration and status.
 */

import { useState, useCallback, useEffect } from 'react'
import { LLMManager } from '@/llm'
import type { LLMConfig, LLMProviderType } from '@/llm'

export function useLLM() {
  const manager = LLMManager.getInstance()
  const [config, setConfigState] = useState<LLMConfig>(manager.getConfig())
  const [health, setHealth] = useState<{ ok: boolean; checking: boolean; error?: string }>({
    ok: false,
    checking: true,
  })
  const [models, setModels] = useState<string[]>([])

  const refreshConfig = useCallback(() => {
    setConfigState(manager.getConfig())
  }, [manager])

  const setProvider = useCallback((type: LLMProviderType) => {
    manager.setProvider(type)
    refreshConfig()
  }, [manager, refreshConfig])

  const updateOllamaConfig = useCallback((updates: Partial<LLMConfig['ollama']>) => {
    manager.updateProviderConfig('ollama', updates)
    refreshConfig()
  }, [manager, refreshConfig])

  const updateClaudeConfig = useCallback((updates: Partial<LLMConfig['claude']>) => {
    manager.updateProviderConfig('claude', updates)
    refreshConfig()
  }, [manager, refreshConfig])

  const updateOpenAIConfig = useCallback((updates: Partial<LLMConfig['openai']>) => {
    manager.updateProviderConfig('openai', updates)
    refreshConfig()
  }, [manager, refreshConfig])

  const checkHealth = useCallback(async () => {
    setHealth(h => ({ ...h, checking: true }))
    const result = await manager.healthCheck()
    setHealth({ ok: result.ok, checking: false, error: result.error })
    return result.ok
  }, [manager])

  const fetchModels = useCallback(async () => {
    const m = await manager.listModels()
    setModels(m)
    return m
  }, [manager])

  // Check health on mount and when provider changes
  useEffect(() => {
    checkHealth()
    fetchModels()
  }, [config.provider, checkHealth, fetchModels])

  return {
    config,
    health,
    models,
    providers: manager.getAvailableProviders(),
    setProvider,
    updateOllamaConfig,
    updateClaudeConfig,
    updateOpenAIConfig,
    checkHealth,
    fetchModels,
  }
}
