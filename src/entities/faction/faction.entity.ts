import type { EntityTypeDescriptor } from '@/types/entityDescriptor';
import type { Faction } from '@shared/faction';
import { factionSchema } from '@shared/faction';
import { createFactionDefaults } from './faction.defaults';

export const factionDescriptor: EntityTypeDescriptor<Faction> = {
  type: 'faction',
  displayName: 'Faction',
  layer: 'world',
  schema: factionSchema,
  createDefaults: createFactionDefaults,
  color: '#818cf8',
  icon: '⚔️',
};
