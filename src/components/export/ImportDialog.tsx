/**
 * Phase 8 — Import dialog.
 * Lets the user enter an adventure slug, fetches from /api/import,
 * validates the data, and loads it into the graph store.
 */

import { useState, useCallback } from 'react';
import { useStore } from '@/store';
import { importAdventureData } from '@/import/importAdventureData';
import type { ImportResult } from '@/export/types';

interface Props {
  open: boolean;
  onClose: () => void;
  initialSlug?: string;
}

const inputStyle = {
  backgroundColor: 'var(--game-bg-elevated)',
  color: 'var(--game-text-primary)',
  border: '1px solid var(--game-border)',
};

export function ImportDialog({ open, onClose, initialSlug }: Props): JSX.Element | null {
  const loadGraph = useStore((s) => s.loadGraph);
  const [slug, setSlug] = useState(initialSlug ?? '');
  const [status, setStatus] = useState<'idle' | 'running' | 'done'>('idle');
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleImport = useCallback(async () => {
    setStatus('running');
    setResult(null);
    const { result: r, nodes } = await importAdventureData(slug);
    setResult(r);
    setStatus('done');
    if (r.ok) {
      loadGraph(nodes, []);
    }
  }, [slug, loadGraph]);

  const handleClose = useCallback(() => {
    setSlug('');
    setStatus('idle');
    setResult(null);
    onClose();
  }, [onClose]);

  if (!open) return null;

  const slugValid = slug.length > 0;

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
            Import Adventure
          </span>
          <button className="text-sm" style={{ color: 'var(--game-text-muted)' }} onClick={handleClose}>
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          <p className="text-xs" style={{ color: 'var(--game-text-secondary)' }}>
            Load a previously exported adventure from disk. This replaces the current graph.
          </p>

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
          </div>

          {/* Result */}
          {result && (
            <div
              className="px-3 py-2 rounded text-sm"
              style={{
                backgroundColor: 'var(--game-bg-elevated)',
                color: result.ok ? 'var(--game-success)' : 'var(--game-error)',
              }}
            >
              {result.ok ? (
                <>
                  <p>✓ Imported {Object.values(result.entityCounts).reduce((a, b) => a + b, 0)} entities</p>
                  <div className="mt-1 grid grid-cols-2 gap-0.5 text-xs" style={{ color: 'var(--game-text-secondary)' }}>
                    {Object.entries(result.entityCounts).map(([type, count]) => (
                      <span key={type}>{type}: {count}</span>
                    ))}
                  </div>
                </>
              ) : (
                `✗ ${result.errors.join(' · ')}`
              )}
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
            onClick={handleImport}
          >
            {status === 'running' ? 'Importing…' : 'Import'}
          </button>
        </div>
      </div>
    </div>
  );
}
