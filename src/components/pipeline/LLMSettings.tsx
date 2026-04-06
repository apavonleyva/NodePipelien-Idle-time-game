import { useState } from 'react'
import { useLLM } from '@/hooks/useLLM'

export function LLMSettings() {
  const {
    config, health, models, providers,
    setProvider, updateOllamaConfig, updateClaudeConfig, updateOpenAIConfig,
    checkHealth, fetchModels,
  } = useLLM()
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="bg-surface-800/50 border border-surface-700 rounded-lg">
      {/* Header — always visible */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-surface-700/30 transition-colors rounded-lg"
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-surface-300">LLM Provider</span>
          <span className="text-xs px-2 py-0.5 rounded bg-surface-700 text-surface-300">
            {providers.find(p => p.type === config.provider)?.name ?? config.provider}
          </span>
          {config.provider !== 'none' && (
            <span className={`w-2 h-2 rounded-full ${
              health.checking ? 'bg-yellow-400 animate-pulse' :
              health.ok ? 'bg-green-400' : 'bg-red-400'
            }`} />
          )}
        </div>
        <span className="text-surface-500 text-xs">{expanded ? 'Collapse' : 'Configure'}</span>
      </button>

      {/* Expanded settings */}
      {expanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-surface-700 pt-4">
          {/* Provider selector */}
          <div>
            <label className="text-xs text-surface-400 mb-1 block">Provider</label>
            <div className="grid grid-cols-2 gap-2">
              {providers.map(p => (
                <button
                  key={p.type}
                  onClick={() => setProvider(p.type)}
                  className={`text-xs px-3 py-2 rounded-lg border transition-colors ${
                    config.provider === p.type
                      ? 'border-accent-500 bg-accent-500/10 text-accent-400'
                      : 'border-surface-600 bg-surface-900 text-surface-400 hover:bg-surface-800'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Health status */}
          {config.provider !== 'none' && (
            <div className="flex items-center gap-2">
              <span className={`text-xs ${health.ok ? 'text-green-400' : 'text-red-400'}`}>
                {health.checking ? 'Checking...' : health.ok ? 'Connected' : `Disconnected${health.error ? `: ${health.error}` : ''}`}
              </span>
              <button
                onClick={checkHealth}
                className="text-xs text-surface-500 hover:text-surface-300 underline"
              >
                Recheck
              </button>
            </div>
          )}

          {/* Ollama settings */}
          {config.provider === 'ollama' && (
            <div className="space-y-3">
              <SettingInput
                label="Base URL"
                value={config.ollama.baseUrl}
                onChange={(v) => updateOllamaConfig({ baseUrl: v })}
              />
              <div>
                <label className="text-xs text-surface-400 mb-1 block">Model</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={config.ollama.model}
                    onChange={(e) => updateOllamaConfig({ model: e.target.value })}
                    className="flex-1 bg-surface-900 border border-surface-600 rounded px-3 py-1.5 text-xs text-surface-200 focus:border-accent-500 focus:outline-none"
                  />
                  <button
                    onClick={fetchModels}
                    className="text-xs px-2 py-1.5 bg-surface-700 hover:bg-surface-600 rounded"
                  >
                    Refresh
                  </button>
                </div>
                {models.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {models.map(m => (
                      <button
                        key={m}
                        onClick={() => updateOllamaConfig({ model: m })}
                        className={`text-xs px-2 py-0.5 rounded ${
                          config.ollama.model === m
                            ? 'bg-accent-500/20 text-accent-400 border border-accent-500/50'
                            : 'bg-surface-800 text-surface-400 hover:bg-surface-700'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <SettingSlider
                label="Temperature"
                value={config.ollama.temperature}
                min={0} max={1.5} step={0.1}
                onChange={(v) => updateOllamaConfig({ temperature: v })}
              />
              <SettingInput
                label="Timeout (ms)"
                value={String(config.ollama.timeoutMs)}
                onChange={(v) => updateOllamaConfig({ timeoutMs: parseInt(v) || 120000 })}
              />
            </div>
          )}

          {/* Claude settings */}
          {config.provider === 'claude' && (
            <div className="space-y-3">
              <SettingInput
                label="API Key"
                value={config.claude.apiKey}
                onChange={(v) => updateClaudeConfig({ apiKey: v })}
                type="password"
              />
              <div>
                <label className="text-xs text-surface-400 mb-1 block">Model</label>
                <select
                  value={config.claude.model}
                  onChange={(e) => updateClaudeConfig({ model: e.target.value })}
                  className="w-full bg-surface-900 border border-surface-600 rounded px-3 py-1.5 text-xs text-surface-200 focus:border-accent-500 focus:outline-none"
                >
                  <option value="claude-opus-4-6">Claude Opus 4.6</option>
                  <option value="claude-sonnet-4-6">Claude Sonnet 4.6</option>
                  <option value="claude-haiku-4-5-20251001">Claude Haiku 4.5</option>
                </select>
              </div>
              <SettingSlider
                label="Temperature"
                value={config.claude.temperature}
                min={0} max={1} step={0.1}
                onChange={(v) => updateClaudeConfig({ temperature: v })}
              />
              <SettingInput
                label="Max Tokens"
                value={String(config.claude.maxTokens)}
                onChange={(v) => updateClaudeConfig({ maxTokens: parseInt(v) || 4096 })}
              />
            </div>
          )}

          {/* OpenAI settings */}
          {config.provider === 'openai' && (
            <div className="space-y-3">
              <SettingInput
                label="Base URL"
                value={config.openai.baseUrl}
                onChange={(v) => updateOpenAIConfig({ baseUrl: v })}
              />
              <SettingInput
                label="API Key"
                value={config.openai.apiKey}
                onChange={(v) => updateOpenAIConfig({ apiKey: v })}
                type="password"
              />
              <div>
                <label className="text-xs text-surface-400 mb-1 block">Model</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={config.openai.model}
                    onChange={(e) => updateOpenAIConfig({ model: e.target.value })}
                    className="flex-1 bg-surface-900 border border-surface-600 rounded px-3 py-1.5 text-xs text-surface-200 focus:border-accent-500 focus:outline-none"
                  />
                  <button
                    onClick={fetchModels}
                    className="text-xs px-2 py-1.5 bg-surface-700 hover:bg-surface-600 rounded"
                  >
                    Refresh
                  </button>
                </div>
                {models.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {models.map(m => (
                      <button
                        key={m}
                        onClick={() => updateOpenAIConfig({ model: m })}
                        className={`text-xs px-2 py-0.5 rounded ${
                          config.openai.model === m
                            ? 'bg-accent-500/20 text-accent-400'
                            : 'bg-surface-800 text-surface-400 hover:bg-surface-700'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <SettingSlider
                label="Temperature"
                value={config.openai.temperature}
                min={0} max={2} step={0.1}
                onChange={(v) => updateOpenAIConfig({ temperature: v })}
              />
            </div>
          )}

          {/* None mode info */}
          {config.provider === 'none' && (
            <p className="text-xs text-surface-500">
              Template-only mode. Worlds are generated using built-in templates — no LLM required.
              Content will be less creative but generation is instant.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Shared sub-components ───

function SettingInput({ label, value, onChange, type = 'text' }: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
}) {
  return (
    <div>
      <label className="text-xs text-surface-400 mb-1 block">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-surface-900 border border-surface-600 rounded px-3 py-1.5 text-xs text-surface-200 focus:border-accent-500 focus:outline-none"
      />
    </div>
  )
}

function SettingSlider({ label, value, min, max, step, onChange }: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
}) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <label className="text-surface-400">{label}</label>
        <span className="text-surface-300">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-amber-500"
      />
    </div>
  )
}
