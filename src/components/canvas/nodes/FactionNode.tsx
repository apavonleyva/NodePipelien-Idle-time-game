import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode, type BaseNodeData } from './BaseNode';

function FactionNodeInner(props: NodeProps): JSX.Element {
  const data = props.data as BaseNodeData;
  const fields = data.fields as Record<string, unknown>;
  const description = (fields.description as string) ?? '';
  const motivation = (fields.motivation as string) ?? '';
  const relations = (fields.relations as Record<string, string>) ?? {};
  const relationCount = Object.keys(relations).length;

  return (
    <BaseNode nodeProps={props}>
      <p className="line-clamp-2 mb-1">{description}</p>
      {motivation && (
        <p className="line-clamp-1 italic" style={{ color: 'var(--game-text-muted)' }}>
          {motivation}
        </p>
      )}
      {relationCount > 0 && (
        <p className="mt-1" style={{ color: 'var(--game-text-muted)' }}>
          {relationCount} relation{relationCount !== 1 ? 's' : ''}
        </p>
      )}
    </BaseNode>
  );
}

export const FactionNode = memo(FactionNodeInner);
