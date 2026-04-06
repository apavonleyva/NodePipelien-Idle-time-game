/**
 * QuestNode — canvas node for Quest entities.
 * Shows title (in header), objective count badge, objective type summary,
 * repeatable indicator, and NPC giver ID.
 */

import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode, type BaseNodeData } from './BaseNode';

type ObjectiveRecord = Record<string, unknown>;

function QuestNodeInner(props: NodeProps): JSX.Element {
  const data = props.data as BaseNodeData;
  const fields = data.fields as Record<string, unknown>;
  const objectives = (fields.objectives as ObjectiveRecord[] | undefined) ?? [];
  const isRepeatable = (fields.isRepeatable as boolean | undefined) ?? false;
  const npcGiverId = (fields.npcGiverId as string | undefined) ?? '';

  // Count objective types for the summary row
  const typeCount = objectives.reduce<Record<string, number>>((acc, obj) => {
    const t = (obj.type as string | undefined) ?? 'custom';
    acc[t] = (acc[t] ?? 0) + 1;
    return acc;
  }, {});

  const objCount = objectives.length;

  return (
    <BaseNode nodeProps={props}>
      {/* Objective count + repeatable badge */}
      <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
        <span
          className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
          style={{
            backgroundColor: objCount === 0 ? '#ef444433' : '#ef444422',
            color: objCount === 0 ? '#ef4444' : 'var(--game-text-muted)',
          }}
        >
          {objCount} {objCount === 1 ? 'objective' : 'objectives'}
        </span>

        {isRepeatable && (
          <span
            className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
            style={{ backgroundColor: '#8b5cf633', color: '#8b5cf6' }}
          >
            repeatable
          </span>
        )}
      </div>

      {/* Objective type pills */}
      {Object.keys(typeCount).length > 0 && (
        <div className="flex flex-wrap gap-1 mb-1.5">
          {Object.entries(typeCount).map(([type, count]) => (
            <span
              key={type}
              className="px-1.5 py-0.5 rounded text-[10px]"
              style={{
                backgroundColor: 'var(--game-bg-elevated)',
                color: 'var(--game-text-muted)',
              }}
            >
              {type}{count > 1 ? ` ×${count}` : ''}
            </span>
          ))}
        </div>
      )}

      {/* NPC giver */}
      {npcGiverId && (
        <p className="text-[10px]" style={{ color: 'var(--game-text-muted)' }}>
          📋 {npcGiverId}
        </p>
      )}

      {/* Warning if no objectives */}
      {objCount === 0 && (
        <p className="text-[10px] italic mt-0.5" style={{ color: '#ef4444' }}>
          ⚠ No objectives — add one in Inspector
        </p>
      )}
    </BaseNode>
  );
}

export const QuestNode = memo(QuestNodeInner);
