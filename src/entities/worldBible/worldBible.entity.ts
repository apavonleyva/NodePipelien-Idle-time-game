/**
 * WorldBible entity descriptor — registered in entityTypeRegistry.
 */

import type { EntityTypeDescriptor } from '@/types/entityDescriptor';
import type { WorldBible } from '@shared/worldBible';
import { worldBibleSchema } from '@shared/worldBible';
import { createWorldBibleDefaults } from './worldBible.defaults';

export const worldBibleDescriptor: EntityTypeDescriptor<WorldBible> = {
  type: 'worldBible',
  displayName: 'World Bible',
  layer: 'world',
  schema: worldBibleSchema,
  createDefaults: createWorldBibleDefaults,
  color: '#6366f1',
  icon: '🌍',
};
