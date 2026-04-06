/**
 * LLM Settings dialog — configure provider URLs, default model, test connection.
 */

import { useState, useCallback } from 'react';
import { useStore } from '@/store';

interface LLMSettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function LLMSettingsDialog({ open, onClose }: LLMSettingsDialogProps): JSX.Element | null {
  if (!open) return null;

  const providerConfig = useStore((s) => s.providerConfig);
  const setProviderConfig = useStore((s) => s.setProviderConfig);
  const activeProvider = useStore((s) => s.activeProvider);

  const [ollamaUrl, setOllamaUrl] = useState(providerConfig.ollamaUrl);
  const [lmStudioUrl, setLmStudioUrl] = useState(providerConfig.lmStudioUrl);
  const [defaultModel, setDefaultModel] = useState(providerConfig.defaultModel);
  const [healthStatus, setHealthStatus] = useState<'idle' | 'checking' | 'ok' | 'fail'>('idle');

  const handleSave = useCallback(() => {
    setProviderConfig({ ollamaUrl, lmStudioUrl, defaultModel });
    onClose();
  }, [ollamaUrl, lmStudioUrl, defaultModel, setProviderConfig, onClose]);

  const handleTestConnection = useCallback(async () => {
    setHealthStatus('checking');
    try {
      const ok = await activeProvider.healthCheck();
      setHealthStatus(ok ? 'ok' : 'fail');
    } catch {
      setHealthStatus('fail');
    }
  }, [activeProvider]);

  const inputStyle = {
    backgroundColor: 'var(--game-bg-elevated)',
    color: 'var(--game-text-primary)',
    border: '1px solid var(--game-border)',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}>
      <div className="rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
        style={{ backgroundColor: 'var(--game-bg-surface)', border: '1px solid var(--game-border)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b"
          style={{ borderColor: 'var(--game-border)' }}>
          <span className="font-semibold" style={{ color: 'var(--game-text-primary)' }}>
            LLM Settings
          </span>
          <button className="text-sm" style={{ color: 'var(--game-text-muted)' }} onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--game-text-secondary)' }}>
              Active Provider
            </label>
            <div className="flex items-center gap-2">
              <span className="text-sm font-mono px-2 py-1 rounded"
                style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-accent)' }}>
                {activeProvider.name}
              </span>
              <button
                className="px-2 py-1 text-xs rounded"
                style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-primary)' }}
                onClick={handleTestConnection}
                disabled={healthStatus === 'checking'}
              >
                {healthStatus === 'checking' ? '...' : 'Test'}
              </button>
              {healthStatus === 'ok' && <span style={{ color: 'var(--game-success)' }}>Connected</span>}
              {healthStatus === 'fail' && <span style={{ color: 'var(--game-error)' }}>Failed</span>}
            </div>
          </div>

          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--game-text-secondary)' }}>
              Ollama URL
            </label>
            <input
              type="text"
              className="w-full px-3 py-1.5 text-sm rounded"
              style={inputStyle}
              value={ollamaUrl}
              onChange={(e) => setOllamaUrl(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--game-text-secondary)' }}>
              LM Studio URL
            </label>
            <input
              type="text"
              className="w-full px-3 py-1.5 text-sm rounded"
              style={inputStyle}
              value={lmStudioUrl}
              onChange={(e) => setLmStudioUrl(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--game-text-secondary)' }}>
              Default Model
            </label>
            <input
              type="text"
              className="w-full px-3 py-1.5 text-sm rounded"
              style={inputStyle}
              value={defaultModel}
              onChange={(e) => setDefaultModel(e.target.value)}
              placeholder="e.g., llama3.1:8b"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-5 py-3 border-t"
          style={{ borderColor: 'var(--game-border)' }}>
          <button
            className="px-4 py-1.5 text-sm rounded"
            style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-primary)' }}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="px-4 py-1.5 text-sm rounded font-medium"
            style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}
            onClick={handleSave}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
