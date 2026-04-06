/**
 * ComfyUISettings — collapsible panel for configuring the ComfyUI integration.
 * Fields: enable toggle, server URL, UNET model, VAE model, CLIP models,
 *         T5 model, SD checkpoint, "Test Connection" button, Qwen endpoint.
 */

import { useCallback, useState } from 'react';
import { useStore } from '@/store';
import { getComfyUIClient } from '@/integrations/comfyui/comfyuiClient';

export function ComfyUISettings(): JSX.Element {
  const comfyuiConfig = useStore((s) => s.comfyuiConfig);
  const qwenEndpoint = useStore((s) => s.qwenEndpoint);
  const updateComfyuiConfig = useStore((s) => s.updateComfyuiConfig);
  const setQwenEndpoint = useStore((s) => s.setQwenEndpoint);

  const [collapsed, setCollapsed] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'checking' | 'ok' | 'fail'>('idle');

  const handleTestConnection = useCallback(async () => {
    setConnectionStatus('checking');
    try {
      const client = getComfyUIClient(comfyuiConfig.url);
      const ok = await client.healthCheck();
      setConnectionStatus(ok ? 'ok' : 'fail');
    } catch {
      setConnectionStatus('fail');
    }
  }, [comfyuiConfig.url]);

  const inputStyle = {
    backgroundColor: 'var(--game-bg-elevated)',
    color: 'var(--game-text-primary)',
    border: '1px solid var(--game-border)',
    width: '100%',
    padding: '4px 8px',
    fontSize: '12px',
    borderRadius: 4,
  };

  const labelStyle = {
    display: 'block',
    fontSize: 10,
    color: 'var(--game-text-muted)',
    marginBottom: 3,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
  };

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{ border: '1px solid var(--game-border)', backgroundColor: 'var(--game-bg-surface)' }}
    >
      {/* Header / collapse toggle */}
      <button
        className="w-full flex items-center justify-between px-3 py-2 text-sm font-semibold text-left"
        style={{ color: 'var(--game-text-primary)', backgroundColor: 'var(--game-bg-elevated)' }}
        onClick={() => setCollapsed((c) => !c)}
      >
        <span>ComfyUI Settings</span>
        <span style={{ color: 'var(--game-text-muted)', fontSize: 10 }}>
          {collapsed ? '▶' : '▼'}
        </span>
      </button>

      {!collapsed && (
        <div className="p-3 flex flex-col gap-3">
          {/* Enable toggle */}
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: 'var(--game-text-secondary)' }}>
              Enable ComfyUI Integration
            </span>
            <button
              className="px-3 py-1 text-xs rounded font-medium"
              style={{
                backgroundColor: comfyuiConfig.enabled ? 'var(--game-accent)' : 'var(--game-bg-elevated)',
                color: comfyuiConfig.enabled ? 'var(--game-bg-base)' : 'var(--game-text-muted)',
                border: '1px solid var(--game-border)',
              }}
              onClick={() => updateComfyuiConfig({ enabled: !comfyuiConfig.enabled })}
            >
              {comfyuiConfig.enabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          {/* Server URL + test */}
          <div>
            <label style={labelStyle}>ComfyUI Server URL</label>
            <div className="flex gap-2">
              <input
                type="text"
                style={{ ...inputStyle, flex: 1 }}
                value={comfyuiConfig.url}
                onChange={(e) => updateComfyuiConfig({ url: e.target.value })}
                placeholder="http://127.0.0.1:8188"
              />
              <button
                className="px-2 py-1 text-xs rounded flex-shrink-0"
                style={{
                  backgroundColor: connectionStatus === 'ok'
                    ? '#22c55e'
                    : connectionStatus === 'fail'
                    ? 'var(--game-error)'
                    : 'var(--game-bg-elevated)',
                  color: connectionStatus === 'idle' ? 'var(--game-text-primary)' : 'white',
                  border: '1px solid var(--game-border)',
                  minWidth: 60,
                }}
                onClick={() => void handleTestConnection()}
                disabled={connectionStatus === 'checking'}
              >
                {connectionStatus === 'checking' ? '…' : connectionStatus === 'ok' ? 'OK' : connectionStatus === 'fail' ? 'Fail' : 'Test'}
              </button>
            </div>
          </div>

          {/* UNET model */}
          <div>
            <label style={labelStyle}>UNET Model (Flux1-dev)</label>
            <input
              type="text"
              style={inputStyle}
              value={comfyuiConfig.unetModel}
              onChange={(e) => updateComfyuiConfig({ unetModel: e.target.value })}
              placeholder="flux1-dev.safetensors"
            />
          </div>

          {/* VAE */}
          <div>
            <label style={labelStyle}>VAE Model</label>
            <input
              type="text"
              style={inputStyle}
              value={comfyuiConfig.vaeModel}
              onChange={(e) => updateComfyuiConfig({ vaeModel: e.target.value })}
              placeholder="ae.safetensors"
            />
          </div>

          {/* CLIP-L */}
          <div>
            <label style={labelStyle}>CLIP-L Model</label>
            <input
              type="text"
              style={inputStyle}
              value={comfyuiConfig.clipL}
              onChange={(e) => updateComfyuiConfig({ clipL: e.target.value })}
              placeholder="clip_l.safetensors"
            />
          </div>

          {/* CLIP-G */}
          <div>
            <label style={labelStyle}>CLIP-G Model</label>
            <input
              type="text"
              style={inputStyle}
              value={comfyuiConfig.clipG}
              onChange={(e) => updateComfyuiConfig({ clipG: e.target.value })}
              placeholder="clip_g.safetensors"
            />
          </div>

          {/* T5-XXL */}
          <div>
            <label style={labelStyle}>T5-XXL Model</label>
            <input
              type="text"
              style={inputStyle}
              value={comfyuiConfig.t5xxl}
              onChange={(e) => updateComfyuiConfig({ t5xxl: e.target.value })}
              placeholder="t5xxl_fp8_e4m3fn.safetensors"
            />
          </div>

          {/* SD checkpoint */}
          <div>
            <label style={labelStyle}>SD Checkpoint (Inpainting)</label>
            <input
              type="text"
              style={inputStyle}
              value={comfyuiConfig.sdCheckpoint}
              onChange={(e) => updateComfyuiConfig({ sdCheckpoint: e.target.value })}
              placeholder="v1-5-pruned-emaonly.ckpt"
            />
          </div>

          {/* Divider */}
          <div className="border-t pt-3" style={{ borderColor: 'var(--game-border)' }}>
            <div>
              <label style={labelStyle}>Qwen Endpoint (Ollama URL)</label>
              <input
                type="text"
                style={inputStyle}
                value={qwenEndpoint}
                onChange={(e) => setQwenEndpoint(e.target.value)}
                placeholder="http://127.0.0.1:11434"
              />
              <p className="text-[10px] mt-1" style={{ color: 'var(--game-text-muted)' }}>
                Needs <code>qwen2-vl</code> pulled in Ollama for the Qwen Edit tab.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
