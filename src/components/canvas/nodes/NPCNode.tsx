/**
 * NPCNode — canvas node for NPC entities.
 * Shows name, optional title/role, faction affiliation, and personality summary.
 * Double-click opens the DialogSubGraphEditor modal.
 */

import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode, type BaseNodeData } from './BaseNode';

function NPCNodeInner(props: NodeProps): JSX.Element {
  const data = props.data as BaseNodeData;
  const fields = data.fields as Record<string, unknown>;
  const title = (fields.title as string) ?? '';
  const personality = (fields.personality as string) ?? '';
  const factionId = (fields.factionId as string) ?? '';

  return (
    <BaseNode nodeProps={props}>
      {title && (
        <p
          className="text-[11px] font-medium mb-1"
          style={{ color: 'var(--game-text-primary)' }}
        >
          {title}
        </p>
      )}
      {personality && (
        <p className="line-clamp-2 mb-1.5 text-[11px] leading-relaxed">
          {personality}
        </p>
      )}
      {factionId && (
        <div className="flex items-center gap-1">
          <span
            className="px-1.5 py-0.5 rounded text-[10px]"
            style={{
              backgroundColor: 'var(--game-bg-elevated)',
              color: 'var(--game-text-muted)',
            }}
          >
            {factionId}
          </span>
        </div>
      )}
      <p
        className="text-[10px] mt-1.5 italic"
        style={{ color: 'var(--game-accent)' }}
      >
        Double-click → edit dialog
      </p>
    </BaseNode>
  );
}

export const NPCNode = memo(NPCNodeInner);
