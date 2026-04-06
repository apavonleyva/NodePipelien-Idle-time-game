/**
 * Phase 8 — Export dialog.
 * Lets the user enter an adventure slug, previews entity counts,
 * then runs the export pipeline and reports success/error.
 */

import { useState, useCallback } from 'react';
import { useStore } from '@/store';
import { exportAdventure } from '@/export/exportPipeline';
import type { ExportResult } from '@/export/types';

interface Props {
  open: boolean;
  onClose: () => void;
}

const ENTITY_TYPES = ['worldBible', 'faction', 'location', 'npc', 'narrativeBeat', 'quest'] as const;

const inputStyle = {
  backgroundColor: 'var(--game-bg-elevated)',
  color: 'var(--game-text-primary)',
  border: '1px solid var(--game-border)',
};

export function ExportDialog({ open, onClose }: Props): JSX.Element | null {
  const nodes = useStore((s) => s.nodes);
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState<'idle' | 'running' | 'done'>('idle');
  const [result, setResult] = useState<ExportResult | null>(null);

  const counts = ENTITY_TYPES.reduce<Record<string, number>>((acc, type) => {
    acc[type] = nodes.filter((n) => n.entityType === type).length;
    return acc;
  }, {});

  const handleExport = useCallback(async () => {
    setStatus('running');
    setResult(null);
    const r = await exportAdventure(nodes, { adventureSlug: slug });
    setResult(r);
    setStatus('done');
  }, [nodes, slug]);

  const handleClose = useCallback(() => {
    setSlug('');
    setStatus('idle');
    setResult(null);
    onClose();
  }, [onClose]);

  if (!open) return null;

  const slugValid = /^[a-z0-9][a-z0-9_-]{0,63}$/.test(slug);
  const totalEntities = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
    >
      <div
        className="rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
        style={{ backgroundColor: 'var(--game-bg-surface)', border: '1px solid var(--game-border)' }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3 border-b"
          style={{ borderColor: 'var(--game-border)' }}
        >
          <span className="font-semibold" style={{ color: 'var(--game-text-primary)' }}>
            Export Adventure
          </span>
          <button className="text-sm" style={{ color: 'var(--game-text-muted)' }} onClick={handleClose}>
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          {/* Slug input */}
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--game-text-secondary)' }}>
              Adventure Slug
            </label>
            <input
              type="text"
              className="w-full px-3 py-1.5 text-sm rounded"
              style={inputStyle}
              placeholder="e.g. my-adventure"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              disabled={status === 'running'}
            />
            {slug && !slugValid && (
              <p className="text-xs mt-1" style={{ color: 'var(--game-error)' }}>
                Slug must be lowercase alphanumeric, hyphens or underscores.
              </p>
            )}
          </div>

          {/* Entity summary */}
          <div>
            <p className="text-xs mb-2" style={{ color: 'var(--game-text-secondary)' }}>
              {totalEntities} entities to export
            </p>
            <div className="grid grid-cols-2 gap-1">
              {ENTITY_TYPES.map((type) => (
                <div
                  key={type}
                  className="flex justify-between px-2 py-1 rounded text-xs"
                  style={{ backgroundColor: 'var(--game-bg-elevated)' }}
                >
                  <span style={{ color: 'var(--game-text-secondary)' }}>{type}</span>
                  <span style={{ color: 'var(--game-text-primary)' }}>{counts[type]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Result */}
          {result && (
            <div
              className="px-3 py-2 rounded text-sm"
              style={{
                backgroundColor: result.ok ? 'var(--game-bg-elevated)' : 'var(--game-bg-elevated)',
                color: result.ok ? 'var(--game-success)' : 'var(--game-error)',
              }}
            >
              {result.ok
                ? `✓ Exported to adventureData/${result.slug}/`
                : `✗ ${result.errors.join(' · ')}`}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex justify-end gap-2 px-5 py-3 border-t"
          style={{ borderColor: 'var(--game-border)' }}
        >
          <button
            className="px-4 py-1.5 text-sm rounded"
            style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-primary)' }}
            onClick={handleClose}
          >
            {result?.ok ? 'Close' : 'Cancel'}
          </button>
          <button
            className="px-4 py-1.5 text-sm rounded font-medium"
            style={{
              backgroundColor: slugValid && status !== 'running' ? 'var(--game-accent)' : 'var(--game-bg-elevated)',
              color: slugValid && status !== 'running' ? 'var(--game-bg-base)' : 'var(--game-text-muted)',
            }}
            disabled={!slugValid || status === 'running'}
            onClick={handleExport}
          >
            {status === 'running' ? 'Exporting…' : 'Export'}
          </button>
        </div>
      </div>
    </div>
  );
}
