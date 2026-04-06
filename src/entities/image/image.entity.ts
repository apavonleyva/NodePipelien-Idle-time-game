import type { EntityTypeDescriptor } from '@/types/entityDescriptor';
import type { ImageAsset } from '@shared/image';
import { imageSchema } from '@shared/image';
import { createImageDefaults } from './image.defaults';

export const imageDescriptor: EntityTypeDescriptor<ImageAsset> = {
  type: 'image',
  displayName: 'Image',
  layer: 'world',
  schema: imageSchema,
  createDefaults: createImageDefaults,
  color: '#f472b6',
  icon: '\uD83D\uDDBC\uFE0F',
};
