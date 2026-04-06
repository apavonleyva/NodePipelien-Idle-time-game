import type { EntityTypeDescriptor } from '@/types/entityDescriptor';
import type { NPC } from '@shared/npc';
import { npcSchema } from '@shared/npc';
import { createNPCDefaults } from './npc.defaults';

export const npcDescriptor: EntityTypeDescriptor<NPC> = {
  type: 'npc',
  displayName: 'NPC',
  layer: 'npc',
  schema: npcSchema,
  createDefaults: createNPCDefaults,
  color: '#10b981',
  icon: '👤',
};
