import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode, type BaseNodeData } from './BaseNode';

function WorldBibleNodeInner(props: NodeProps): JSX.Element {
  const data = props.data as BaseNodeData;
  const fields = data.fields as Record<string, unknown>;
  const premise = (fields.premise as string) ?? '';
  const themes = (fields.themes as string[]) ?? [];

  return (
    <BaseNode nodeProps={props}>
      <p className="line-clamp-2 mb-1">{premise}</p>
      {themes.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {themes.slice(0, 4).map((t) => (
            <span
              key={t}
              className="px-1.5 py-0.5 rounded text-[10px]"
              style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-muted)' }}
            >
              {t}
            </span>
          ))}
          {themes.length > 4 && (
            <span className="text-[10px]" style={{ color: 'var(--game-text-muted)' }}>
              +{themes.length - 4}
            </span>
          )}
        </div>
      )}
    </BaseNode>
  );
}

export const WorldBibleNode = memo(WorldBibleNodeInner);
