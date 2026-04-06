import type { Faction } from '@shared/faction';

export function createFactionDefaults(id: string): Faction {
  return {
    id,
    name: 'Unnamed Faction',
    description: 'A faction with an untold story.',
  };
}
