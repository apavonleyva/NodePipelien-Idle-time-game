/**
 * NodePalette — floating toolbar in the top-left of the canvas.
 * Shows buttons to add nodes and trigger auto-layout.
 */

import { useState } from 'react';

interface PaletteType {
  type: string;
  displayName: string;
  icon: string;
  color: string;
}

interface NodePaletteProps {
  allowedTypes: PaletteType[];
  onAddNode: (entityType: string) => void;
  onAutoLayout: () => void;
}

export function NodePalette({ allowedTypes, onAddNode, onAutoLayout }: NodePaletteProps): JSX.Element {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="absolute top-3 left-3 z-40 flex flex-col gap-1 rounded-lg p-2 shadow-lg"
      style={{
        backgroundColor: 'var(--game-bg-surface)',
        border: '1px solid var(--game-border)',
      }}
    >
      <button
        className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium rounded transition-colors"
        style={{ color: 'var(--game-accent)' }}
        onClick={() => setExpanded(!expanded)}
        title="Toggle node palette"
      >
        <span>{expanded ? '▼' : '▶'}</span>
        <span>Add Node</span>
      </button>

      {expanded && (
        <>
          {allowedTypes.map(({ type, displayName, icon, color }) => (
            <button
              key={type}
              className="flex items-center gap-2 px-2 py-1.5 text-xs rounded transition-colors"
              style={{ color: 'var(--game-text-primary)' }}
              onClick={() => onAddNode(type)}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = color + '22'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              <span>{icon}</span>
              <span>{displayName}</span>
            </button>
          ))}
          <div className="border-t my-1" style={{ borderColor: 'var(--game-border)' }} />
        </>
      )}

      <button
        className="flex items-center gap-2 px-2 py-1.5 text-xs rounded transition-colors"
        style={{ color: 'var(--game-text-secondary)' }}
        onClick={onAutoLayout}
        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--game-bg-elevated)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
        title="Auto-layout nodes (dagre)"
      >
        <span>⬡</span>
        <span>Auto Layout</span>
      </button>
    </div>
  );
}
