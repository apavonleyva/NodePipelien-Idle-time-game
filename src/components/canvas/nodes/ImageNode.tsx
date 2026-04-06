/**
 * ImageNode — stand-alone image node on the canvas.
 * Shows the image thumbnail, caption, and tags.
 * Can be "graduated" into an NPC/Location/Narrative node via story seeds.
 */

import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode, type BaseNodeData } from './BaseNode';
import { useStore } from '@/store';

function ImageNodeInner(props: NodeProps): JSX.Element {
  const data = props.data as BaseNodeData;
  const fields = data.fields as Record<string, unknown>;
  const imageId = fields.id as string;
  const filename = (fields.filename as string) ?? 'image';
  const caption = fields.caption as { text?: string; tags?: string[] } | undefined;
  const relativePath = fields.relativePath as string | undefined;
  const sourceType = (fields.sourceType as string) ?? 'upload';

  const isDescribing = useStore((s) => s.describingImageId === imageId);

  return (
    <BaseNode nodeProps={props}>
      {/* Image preview */}
      {relativePath ? (
        <img
          src={`/api/images/${encodeURIComponent(relativePath)}`}
          alt={caption?.text ?? filename}
          className="w-full h-32 object-cover rounded mb-1"
          style={{ border: '1px solid var(--game-border)' }}
        />
      ) : (
        <div
          className="w-full h-32 flex items-center justify-center rounded mb-1"
          style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-muted)' }}
        >
          {filename}
        </div>
      )}

      {/* Source badge */}
      <div className="flex items-center gap-1 mb-1">
        <span
          className="px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider"
          style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-muted)' }}
        >
          {sourceType}
        </span>
        {isDescribing && (
          <span
            className="px-1.5 py-0.5 rounded text-[9px] animate-pulse"
            style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}
          >
            describing...
          </span>
        )}
      </div>

      {/* Caption */}
      {caption?.text && (
        <p className="line-clamp-2 text-[10px] mb-1" style={{ color: 'var(--game-text-secondary)' }}>
          {caption.text}
        </p>
      )}

      {/* Tags */}
      {caption?.tags && caption.tags.length > 0 && (
        <div className="flex flex-wrap gap-0.5">
          {caption.tags.slice(0, 5).map((tag) => (
            <span
              key={tag}
              className="px-1 py-0.5 rounded text-[9px]"
              style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-muted)' }}
            >
              {tag}
            </span>
          ))}
          {caption.tags.length > 5 && (
            <span className="text-[9px]" style={{ color: 'var(--game-text-muted)' }}>
              +{caption.tags.length - 5}
            </span>
          )}
        </div>
      )}
    </BaseNode>
  );
}

export const ImageNode = memo(ImageNodeInner);
