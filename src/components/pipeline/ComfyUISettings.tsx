/** ComfyUISettings — collapsible panel for ComfyUI + Qwen endpoint configuration. */

import { useState } from 'react'
import { useImageGen } from '@/hooks/useImageGen'

export function ComfyUISettings() {
  const { comfyuiConfig, qwenEndpoint, updateComfyUIConfig, setQwenEndpoint } = useImageGen()
  const [expanded, setExpanded] = useState(false)
  const [health, setHealth] = useState<'unknown' | 'ok' | 'error'>('unknown')
  const [checking, setChecking] = useState(false)

  const checkHealth = async () => {
    setChecking(true)
    try {
      const resp = await fetch(`${comfyuiConfig.baseUrl}/queue`, { signal: AbortSignal.timeout(3000) })
      setHealth(resp.ok ? 'ok' : 'error')
    } catch {
      setHealth('error')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="bg-surface-800/50 border border-surface-700 rounded-lg">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-surface-700/30 transition-colors rounded-lg"
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-surface-300">ComfyUI / Image Gen</span>
          <span className="text-xs px-2 py-0.5 rounded bg-surface-700 text-surface-400">
            {comfyuiConfig.baseUrl}
          </span>
          <span className={`w-2 h-2 rounded-full ${
            checking ? 'bg-yellow-400 animate-pulse' :
            health === 'ok' ? 'bg-green-400' :
            health === 'error' ? 'bg-red-400' :
            'bg-surface-600'
          }`} />
        </div>
        <span className="text-surface-500 text-xs">{expanded ? 'Collapse' : 'Configure'}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-surface-700 pt-4">
          {/* ComfyUI section */}
          <div className="space-y-3">
            <p className="text-xs text-surface-500 font-medium uppercase tracking-wide">ComfyUI Server</p>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="text-xs text-surface-400 mb-1 block">Server URL</label>
                <input
                  type="text"
                  value={comfyuiConfig.baseUrl}
                  onChange={(e) => updateComfyUIConfig({ baseUrl: e.target.value })}
                  className="w-full bg-surface-900 border border-surface-600 rounded px-3 py-1.5 text-xs text-surface-200 focus:border-accent-500 focus:outline-none"
                />
              </div>
              <button
                onClick={checkHealth}
                disabled={checking}
                className="text-xs px-3 py-1.5 bg-surface-700 hover:bg-surface-600 rounded disabled:opacity-50"
              >
                {checking ? '…' : 'Test'}
              </button>
            </div>

            {health !== 'unknown' && (
              <p className={`text-xs ${health === 'ok' ? 'text-green-400' : 'text-red-400'}`}>
                {health === 'ok' ? 'ComfyUI is reachable' : 'Cannot connect to ComfyUI'}
              </p>
            )}

            <div className="flex items-center gap-3">
              <label className="text-xs text-surface-400">Enabled</label>
              <input
                type="checkbox"
                checked={comfyuiConfig.enabled}
                onChange={(e) => updateComfyUIConfig({ enabled: e.target.checked })}
                className="accent-amber-500"
              />
            </div>

            <ModelInput
              label="Flux1-dev UNET"
              value={comfyuiConfig.modelName}
              onChange={(v) => updateComfyUIConfig({ modelName: v })}
            />
            <ModelInput
              label="CLIP-L"
              value={comfyuiConfig.clipL}
              onChange={(v) => updateComfyUIConfig({ clipL: v })}
            />
            <ModelInput
              label="T5-XXL"
              value={comfyuiConfig.t5xxl}
              onChange={(v) => updateComfyUIConfig({ t5xxl: v })}
            />
            <ModelInput
              label="VAE"
              value={comfyuiConfig.vaeName}
              onChange={(v) => updateComfyUIConfig({ vaeName: v })}
            />
            <ModelInput
              label="Inpaint Model"
              value={comfyuiConfig.inpaintModelName}
              onChange={(v) => updateComfyUIConfig({ inpaintModelName: v })}
            />
          </div>

          <div className="border-t border-surface-700 pt-3 space-y-3">
            <p className="text-xs text-surface-500 font-medium uppercase tracking-wide">Qwen (Image Edit)</p>
            <div>
              <label className="text-xs text-surface-400 mb-1 block">Ollama / Qwen Endpoint</label>
              <input
                type="text"
                value={qwenEndpoint}
                onChange={(e) => setQwenEndpoint(e.target.value)}
                placeholder="http://localhost:11434"
                className="w-full bg-surface-900 border border-surface-600 rounded px-3 py-1.5 text-xs text-surface-200 focus:border-accent-500 focus:outline-none"
              />
              <p className="text-xs text-surface-600 mt-1">
                Used for Qwen Edit tab — must have qwen2-vl:7b (or similar) in Ollama.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ModelInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs text-surface-400 mb-1 block">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-surface-900 border border-surface-600 rounded px-3 py-1.5 text-xs text-surface-200 focus:border-accent-500 focus:outline-none"
      />
    </div>
  )
}
