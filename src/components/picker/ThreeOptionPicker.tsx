/**
 * ThreeOptionPicker — modal overlay presenting 3 LLM-generated alternatives.
 * User can pick one, regenerate all, or edit manually (dismiss and use inspector).
 */

import { useStore } from '@/store';
import { entityTypeRegistry } from '@/registries';
import { useLLMGeneration } from '@/hooks/useLLMGeneration';
import { generateId } from '@/engine/idGenerator';
import type { GraphNode } from '@/types/nodeTypes';
import { useCallback } from 'react';

export function ThreeOptionPicker(): JSX.Element | null {
  const pendingOptions = useStore((s) => s.pendingOptions);
  const pendingEntityType = useStore((s) => s.pendingEntityType);
  const pendingContext = useStore((s) => s.pendingContext);
  const isGenerating = useStore((s) => s.isGenerating);
  const lastError = useStore((s) => s.lastError);
  const clearOptions = useStore((s) => s.clearOptions);
  const addNode = useStore((s) => s.addNode);
  const nodes = useStore((s) => s.nodes);
  const { generate } = useLLMGeneration();

  const handlePick = useCallback((option: unknown) => {
    if (!pendingEntityType) return;
    const descriptor = entityTypeRegistry.tryGet(pendingEntityType);
    if (!descriptor) return;

    const data = option as Record<string, unknown>;
    const id = (data.id as string) ?? generateId(
      pendingEntityType as import('@shared/common').EntityType,
      pendingEntityType,
      new Set(nodes.map((n) => (n.data as Record<string, unknown>).id as string)),
    );

    const position = (pendingContext?.position as { x: number; y: number }) ?? { x: 0, y: 0 };

    const graphNode: GraphNode = {
      id,
      entityType: pendingEntityType,
      layer: descriptor.layer,
      position,
      data: { ...data, id },
      locked: false,
      source: 'llm',
    };

    addNode(graphNode);
    clearOptions();
  }, [pendingEntityType, pendingContext, nodes, addNode, clearOptions]);

  const handleRegenerate = useCallback(() => {
    if (!pendingEntityType) return;
    generate({
      entityType: pendingEntityType,
      context: pendingContext ?? undefined,
    });
  }, [pendingEntityType, pendingContext, generate]);

  // Don't render if no options and not generating
  if (!pendingOptions && !isGenerating && !lastError) return null;

  const descriptor = pendingEntityType ? entityTypeRegistry.tryGet(pendingEntityType) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}>
      <div className="rounded-xl shadow-2xl max-w-4xl w-full mx-4 overflow-hidden"
        style={{ backgroundColor: 'var(--game-bg-surface)', border: '1px solid var(--game-border)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b"
          style={{ borderColor: 'var(--game-border)' }}>
          <div className="flex items-center gap-2">
            <span>{descriptor?.icon ?? '✨'}</span>
            <span className="font-semibold" style={{ color: 'var(--game-text-primary)' }}>
              Choose a {descriptor?.displayName ?? 'Option'}
            </span>
          </div>
          <button
            className="px-3 py-1 text-sm rounded"
            style={{ color: 'var(--game-text-muted)' }}
            onClick={clearOptions}
          >
            Cancel
          </button>
        </div>

        {/* Body */}
        <div className="p-5">
          {/* Loading state */}
          {isGenerating && (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin inline-block w-8 h-8 border-2 rounded-full mb-3"
                  style={{ borderColor: 'var(--game-accent)', borderTopColor: 'transparent' }} />
                <p className="text-sm" style={{ color: 'var(--game-text-secondary)' }}>
                  Generating options...
                </p>
              </div>
            </div>
          )}

          {/* Error state */}
          {lastError && (
            <div className="rounded-lg p-4 mb-4"
              style={{ backgroundColor: 'var(--game-error)', color: 'white' }}>
              <p className="text-sm font-medium">Generation failed</p>
              <p className="text-xs mt-1 opacity-90">{lastError}</p>
            </div>
          )}

          {/* Options grid */}
          {pendingOptions && pendingOptions.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {pendingOptions.map((option, index) => {
                const data = option as Record<string, unknown>;
                const title = (data.title ?? data.name ?? `Option ${index + 1}`) as string;
                const description = (data.premise ?? data.description ?? '') as string;

                return (
                  <button
                    key={index}
                    className="text-left rounded-lg p-4 transition-all hover:scale-[1.02]"
                    style={{
                      backgroundColor: 'var(--game-bg-elevated)',
                      border: `2px solid var(--game-border)`,
                    }}
                    onClick={() => handlePick(option)}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = descriptor?.color ?? 'var(--game-accent)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--game-border)';
                    }}
                  >
                    <h3 className="font-semibold text-sm mb-2" style={{ color: descriptor?.color ?? 'var(--game-text-primary)' }}>
                      {title}
                    </h3>
                    <p className="text-xs line-clamp-4" style={{ color: 'var(--game-text-secondary)' }}>
                      {description}
                    </p>
                    {/* Show a few extra fields as tags */}
                    <div className="flex flex-wrap gap-1 mt-3">
                      {Array.isArray(data.themes) && (data.themes as string[]).slice(0, 3).map((t) => (
                        <span key={t} className="px-1.5 py-0.5 rounded text-[10px]"
                          style={{ backgroundColor: 'var(--game-bg-surface)', color: 'var(--game-text-muted)' }}>
                          {t}
                        </span>
                      ))}
                      {typeof data.biomeType === 'string' && (
                        <span className="px-1.5 py-0.5 rounded text-[10px]"
                          style={{ backgroundColor: 'var(--game-bg-surface)', color: 'var(--game-text-muted)' }}>
                          {String(data.biomeType)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t"
          style={{ borderColor: 'var(--game-border)' }}>
          <p className="text-xs" style={{ color: 'var(--game-text-muted)' }}>
            {pendingOptions ? `${pendingOptions.length} option${pendingOptions.length !== 1 ? 's' : ''} generated` : ''}
          </p>
          <div className="flex gap-2">
            <button
              className="px-4 py-1.5 text-sm rounded transition-colors"
              style={{
                backgroundColor: 'var(--game-bg-elevated)',
                color: 'var(--game-text-primary)',
              }}
              onClick={handleRegenerate}
              disabled={isGenerating}
            >
              🔄 Regenerate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
