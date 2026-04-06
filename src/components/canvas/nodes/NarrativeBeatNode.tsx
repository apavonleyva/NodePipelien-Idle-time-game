/**
 * NarrativeBeatNode — canvas node for NarrativeBeat entities.
 * Shows beat type as a color-coded pill (problem/investigation/discovery/
 * choice/consequence/climax/resolution) plus the description summary.
 */

import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode, type BaseNodeData } from './BaseNode';
import type { NarrativeNodeType } from '@shared/narrativeGraph';

const BEAT_TYPE_COLORS: Record<NarrativeNodeType, string> = {
  problem:       '#ef4444',
  investigation: '#3b82f6',
  discovery:     '#10b981',
  choice:        '#8b5cf6',
  consequence:   '#f97316',
  climax:        '#eab308',
  resolution:    '#06b6d4',
};

function NarrativeBeatNodeInner(props: NodeProps): JSX.Element {
  const data = props.data as BaseNodeData;
  const fields = data.fields as Record<string, unknown>;
  const beatType = (fields.type as NarrativeNodeType) ?? 'problem';
  const description = (fields.description as string) ?? '';
  const typeColor = BEAT_TYPE_COLORS[beatType] ?? '#f59e0b';

  return (
    <BaseNode nodeProps={props}>
      <div className="mb-1.5">
        <span
          className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide"
          style={{ backgroundColor: typeColor + '33', color: typeColor }}
        >
          {beatType}
        </span>
      </div>
      {description && (
        <p className="line-clamp-3 text-[11px] leading-relaxed" style={{ color: 'var(--game-text-secondary)' }}>
          {description}
        </p>
      )}
    </BaseNode>
  );
}

export const NarrativeBeatNode = memo(NarrativeBeatNodeInner);
