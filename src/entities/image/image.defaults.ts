import type { ImageAsset } from '@shared/image';

export function createImageDefaults(id: string): ImageAsset {
  return {
    id,
    filename: 'untitled.png',
    mimeType: 'image/png',
    width: 512,
    height: 512,
    sizeBytes: 1,
    sourceType: 'upload',
    attachedNodeIds: [],
  };
}
