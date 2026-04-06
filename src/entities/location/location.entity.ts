import type { EntityTypeDescriptor } from '@/types/entityDescriptor';
import type { Location } from '@shared/location';
import { locationSchema } from '@shared/location';
import { createLocationDefaults } from './location.defaults';

export const locationDescriptor: EntityTypeDescriptor<Location> = {
  type: 'location',
  displayName: 'Location',
  layer: 'world',
  schema: locationSchema,
  createDefaults: createLocationDefaults,
  color: '#38bdf8',
  icon: '📍',
};
