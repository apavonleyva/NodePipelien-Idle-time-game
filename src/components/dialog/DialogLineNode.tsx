/**
 * DialogLineNode — compact node rendered only inside the DialogSubGraphEditor.
 * Shows the NPC speaker label and truncated dialog text.
 * Rendered as a React Flow node inside the dialog mini-canvas.
 */

import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';

export interface DialogLineNodeData {
  npcName: string;
  text: string;
  setsFlag?: string;
  triggersQuest?: string;
  isEntry?: boolean;
}

function DialogLineNodeInner(props: NodeProps): JSX.Element {
  const data = props.data as unknown as DialogLineNodeData;
  const isSelected = props.selected;

  return (
    <div
      className="rounded-lg shadow-md overflow-hidden"
      style={{
        minWidth: 200,
        maxWidth: 280,
        backgroundColor: 'var(--game-bg-surface)',
        border: `2px solid ${isSelected ? 'var(--game-accent)' : (data.isEntry ? '#10b981' : '#3b82f6')}`,
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !border-2"
        style={{ backgroundColor: '#3b82f6', borderColor: 'var(--game-bg-base)' }}
      />

      {/* Header: speaker name */}
      <div
        className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold"
        style={{
          backgroundColor: data.isEntry ? '#10b98122' : '#3b82f622',
          color: data.isEntry ? '#10b981' : '#3b82f6',
        }}
      >
        {data.isEntry && (
          <span className="text-[9px] px-1 py-0.5 rounded" style={{ backgroundColor: '#10b98133' }}>
            ENTRY
          </span>
        )}
        <span className="truncate">{data.npcName}</span>
      </div>

      {/* Body: dialog text */}
      <div className="px-2.5 py-2">
        <p
          className="text-[11px] leading-relaxed line-clamp-3"
          style={{ color: 'var(--game-text-secondary)' }}
        >
          {data.text || <span style={{ color: 'var(--game-text-muted)', fontStyle: 'italic' }}>No text yet…</span>}
        </p>

        {/* Flags / quest indicators */}
        <div className="flex flex-wrap gap-1 mt-1.5">
          {data.setsFlag && (
            <span
              className="px-1.5 py-0.5 rounded text-[9px]"
              style={{ backgroundColor: '#f59e0b22', color: '#f59e0b' }}
            >
              🚩 {data.setsFlag}
            </span>
          )}
          {data.triggersQuest && (
            <span
              className="px-1.5 py-0.5 rounded text-[9px]"
              style={{ backgroundColor: '#ef444422', color: '#ef4444' }}
            >
              📜 {data.triggersQuest}
            </span>
          )}
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !border-2"
        style={{ backgroundColor: '#3b82f6', borderColor: 'var(--game-bg-base)' }}
      />
    </div>
  );
}

export const DialogLineNode = memo(DialogLineNodeInner);
