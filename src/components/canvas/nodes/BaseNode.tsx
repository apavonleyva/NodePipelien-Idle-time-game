/**
 * BaseNode — shared wrapper for all entity node types.
 * Renders the colored header, icon, title, and lock indicator.
 * Children slot for entity-specific content.
 */

import { Handle, Position, type NodeProps } from '@xyflow/react';
import { memo, type ReactNode } from 'react';

export interface BaseNodeData {
  entityType: string;
  label: string;
  color: string;
  icon: string;
  locked: boolean;
  fields: Record<string, unknown>;
  [key: string]: unknown;
}

interface BaseNodeProps {
  nodeProps: NodeProps;
  children?: ReactNode;
}

function BaseNodeInner({ nodeProps, children }: BaseNodeProps): JSX.Element {
  const data = nodeProps.data as BaseNodeData;
  const isSelected = nodeProps.selected;

  return (
    <div
      className="rounded-lg shadow-lg overflow-hidden"
      style={{
        minWidth: 220,
        maxWidth: 300,
        backgroundColor: 'var(--game-bg-surface)',
        border: `2px solid ${isSelected ? 'var(--game-accent)' : data.color}`,
        opacity: data.locked ? 0.8 : 1,
      }}
    >
      <Handle type="target" position={Position.Top} className="!w-3 !h-3 !border-2"
        style={{ backgroundColor: data.color, borderColor: 'var(--game-bg-base)' }} />

      {/* Header */}
      <div
        className="flex items-center gap-2 px-3 py-2 text-sm font-semibold"
        style={{ backgroundColor: data.color + '22', color: data.color }}
      >
        <span>{data.icon}</span>
        <span className="truncate flex-1">{data.label}</span>
        {data.locked && <span title="Locked">🔒</span>}
      </div>

      {/* Body */}
      <div className="px-3 py-2 text-xs" style={{ color: 'var(--game-text-secondary)' }}>
        {children}
      </div>

      <Handle type="source" position={Position.Bottom} className="!w-3 !h-3 !border-2"
        style={{ backgroundColor: data.color, borderColor: 'var(--game-bg-base)' }} />
    </div>
  );
}

export const BaseNode = memo(BaseNodeInner);
