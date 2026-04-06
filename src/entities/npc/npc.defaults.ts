import type { NPC } from '@shared/npc';

export function createNPCDefaults(id: string): NPC {
  return {
    id,
    name: 'Unnamed NPC',
    description: 'A character awaiting their story.',
  };
}
