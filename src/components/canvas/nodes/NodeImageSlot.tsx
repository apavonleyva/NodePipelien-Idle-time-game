/**
 * NodeImageSlot — shared image-drop area rendered inside all content nodes.
 * Shows a thumbnail if an image is attached, or a drop target if not.
 */

import { memo, useCallback, useState } from 'react';
import { useStore } from '@/store';

interface NodeImageSlotProps {
  nodeId: string;
}

function NodeImageSlotInner({ nodeId }: NodeImageSlotProps): JSX.Element {
  const images = useStore((s) => s.getImagesForNode(nodeId));
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    // Check for image ID being dragged from ImageLibrary or another node
    const imageId = e.dataTransfer.getData('application/x-image-id');
    if (imageId) {
      useStore.getState().attachImageToNode(imageId, nodeId);
    }
  }, [nodeId]);

  const primaryImage = images[0];

  if (primaryImage) {
    return (
      <div
        className="mt-1 rounded overflow-hidden relative group"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {primaryImage.relativePath ? (
          <img
            src={`/api/images/${encodeURIComponent(primaryImage.relativePath)}`}
            alt={primaryImage.caption?.text ?? primaryImage.filename}
            className="w-full h-20 object-cover rounded"
            style={{ border: '1px solid var(--game-border)' }}
          />
        ) : (
          <div
            className="w-full h-20 flex items-center justify-center rounded text-[10px]"
            style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-muted)' }}
          >
            {primaryImage.filename}
          </div>
        )}
        {images.length > 1 && (
          <span
            className="absolute top-1 right-1 px-1 rounded text-[9px]"
            style={{ backgroundColor: 'var(--game-bg-base)', color: 'var(--game-text-secondary)' }}
          >
            +{images.length - 1}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className="mt-1 rounded text-center text-[10px] py-2 transition-colors"
      style={{
        border: `1px dashed ${isDragOver ? 'var(--game-accent)' : 'var(--game-border)'}`,
        color: 'var(--game-text-muted)',
        backgroundColor: isDragOver ? 'var(--game-accent)11' : 'transparent',
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      Drop image here
    </div>
  );
}

export const NodeImageSlot = memo(NodeImageSlotInner);
