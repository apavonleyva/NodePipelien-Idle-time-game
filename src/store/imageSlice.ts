/**
 * Image slice — manages uploaded/generated images, captions, and node attachments.
 */

import type { StateCreator } from 'zustand';
import type { ImageAsset, ImageCaption } from '@shared/image';
import { eventBus } from '@/core/eventBus';

export interface ImageSlice {
  /** All images in the current adventure, keyed by image ID. */
  images: Record<string, ImageAsset>;

  /** Whether a vision describe request is in flight. */
  isDescribing: boolean;

  /** Image currently being described by the vision model. */
  describingImageId: string | null;

  addImage: (image: ImageAsset) => void;
  removeImage: (imageId: string) => void;
  updateImageCaption: (imageId: string, caption: ImageCaption) => void;
  attachImageToNode: (imageId: string, nodeId: string) => void;
  detachImageFromNode: (imageId: string, nodeId: string) => void;
  setDescribing: (imageId: string | null) => void;
  getImage: (imageId: string) => ImageAsset | undefined;
  getImagesForNode: (nodeId: string) => ImageAsset[];
  getOrphanImages: () => ImageAsset[];
  clearImages: () => void;
}

export const createImageSlice: StateCreator<ImageSlice, [], [], ImageSlice> = (set, get) => ({
  images: {},
  isDescribing: false,
  describingImageId: null,

  addImage: (image) =>
    set((state) => ({
      images: { ...state.images, [image.id]: image },
    })),

  removeImage: (imageId) =>
    set((state) => {
      const { [imageId]: _, ...rest } = state.images;
      return { images: rest };
    }),

  updateImageCaption: (imageId, caption) =>
    set((state) => {
      const img = state.images[imageId];
      if (!img) return state;
      return {
        images: {
          ...state.images,
          [imageId]: { ...img, caption },
        },
      };
    }),

  attachImageToNode: (imageId, nodeId) =>
    set((state) => {
      const img = state.images[imageId];
      if (!img) return state;
      if (img.attachedNodeIds.includes(nodeId)) return state;
      const updated = {
        ...img,
        attachedNodeIds: [...img.attachedNodeIds, nodeId],
      };
      eventBus.emit('image.attached', { imageId, nodeId });
      return {
        images: { ...state.images, [imageId]: updated },
      };
    }),

  detachImageFromNode: (imageId, nodeId) =>
    set((state) => {
      const img = state.images[imageId];
      if (!img) return state;
      return {
        images: {
          ...state.images,
          [imageId]: {
            ...img,
            attachedNodeIds: img.attachedNodeIds.filter((id) => id !== nodeId),
          },
        },
      };
    }),

  setDescribing: (imageId) =>
    set({
      isDescribing: imageId !== null,
      describingImageId: imageId,
    }),

  getImage: (imageId) => get().images[imageId],

  getImagesForNode: (nodeId) =>
    Object.values(get().images).filter((img) => img.attachedNodeIds.includes(nodeId)),

  getOrphanImages: () =>
    Object.values(get().images).filter((img) => img.attachedNodeIds.length === 0),

  clearImages: () => set({ images: {} }),
});
