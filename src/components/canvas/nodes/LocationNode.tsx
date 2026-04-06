import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode, type BaseNodeData } from './BaseNode';

function LocationNodeInner(props: NodeProps): JSX.Element {
  const data = props.data as BaseNodeData;
  const fields = data.fields as Record<string, unknown>;
  const description = (fields.description as string) ?? '';
  const biomeType = (fields.biomeType as string) ?? '';

  return (
    <BaseNode nodeProps={props}>
      <p className="line-clamp-2 mb-1">{description}</p>
      {biomeType && (
        <span
          className="px-1.5 py-0.5 rounded text-[10px]"
          style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-muted)' }}
        >
          {biomeType}
        </span>
      )}
    </BaseNode>
  );
}

export const LocationNode = memo(LocationNodeInner);
