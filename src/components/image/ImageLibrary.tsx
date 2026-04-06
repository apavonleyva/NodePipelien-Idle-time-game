/**
 * ImageLibrary — grid of session-generated images.
 * Click to assign an image to the currently selected node.
 * Remove button per image.
 * Guards on comfyuiConfig.enabled.
 */

import { useStore } from '@/store';
import { useCallback } from 'react';
import type { GeneratedImage } from '@/store/imageGenSlice';

export function ImageLibrary(): JSX.Element {
  const enabled = useStore((s) => s.comfyuiConfig.enabled);
  const generatedImages = useStore((s) => s.generatedImages);
  const selectedNodeForImage = useStore((s) => s.selectedNodeForImage);
  const assignImageToNode = useStore((s) => s.assignImageToNode);
  const removeGeneratedImage = useStore((s) => s.removeGeneratedImage);
  const nodeImageMap = useStore((s) => s.nodeImageMap);

  const handleAssign = useCallback(
    (image: GeneratedImage) => {
      if (!selectedNodeForImage) return;
      assignImageToNode(image.id, selectedNodeForImage);
    },
    [assignImageToNode, selectedNodeForImage],
  );

  const handleRemove = useCallback(
    (e: React.MouseEvent, imageId: string) => {
      e.stopPropagation();
      removeGeneratedImage(imageId);
    },
    [removeGeneratedImage],
  );

  if (!enabled) {
    return (
      <div className="p-4 text-center text-xs" style={{ color: 'var(--game-text-muted)' }}>
        ComfyUI integration is disabled. Enable it in ComfyUI Settings.
      </div>
    );
  }

  if (generatedImages.length === 0) {
    return (
      <div className="p-4 text-center text-xs" style={{ color: 'var(--game-text-muted)' }}>
        No generated images yet. Use the Generate tab to create some.
      </div>
    );
  }

  return (
    <div className="p-3">
      <p className="text-[10px] mb-2" style={{ color: 'var(--game-text-muted)' }}>
        {selectedNodeForImage
          ? 'Click an image to assign it to the selected node.'
          : 'Open from a node to assign images.'}
      </p>

      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))' }}>
        {generatedImages.map((img) => {
          const isAssigned = Object.values(nodeImageMap).includes(img.id);
          const isAssignedHere = selectedNodeForImage
            ? nodeImageMap[selectedNodeForImage] === img.id
            : false;

          return (
            <div
              key={img.id}
              className="relative group cursor-pointer rounded overflow-hidden"
              style={{
                border: `2px solid ${isAssignedHere ? 'var(--game-accent)' : isAssigned ? 'var(--game-warning)' : 'var(--game-border)'}`,
              }}
              onClick={() => handleAssign(img)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleAssign(img); }}
            >
              <img
                src={img.imageBase64}
                alt={img.prompt.slice(0, 40)}
                className="w-full aspect-square object-cover"
                style={{ display: 'block' }}
              />

              {/* Remove button */}
              <button
                className="absolute top-1 right-1 w-5 h-5 rounded-full text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                style={{ backgroundColor: 'var(--game-error)', color: 'white' }}
                onClick={(e) => handleRemove(e, img.id)}
                title="Remove image"
              >
                ✕
              </button>

              {/* Assigned badge */}
              {isAssignedHere && (
                <div
                  className="absolute bottom-0 left-0 right-0 text-[9px] text-center py-0.5"
                  style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}
                >
                  Assigned
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
