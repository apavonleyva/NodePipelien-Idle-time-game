import type { WorldBible } from '@shared/worldBible';

/**
 * Create a default/blank WorldBible entity.
 */
export function createWorldBibleDefaults(id: string): WorldBible {
  return {
    id,
    title: 'Untitled World',
    premise: 'A new world awaiting its story to be told.',
    themes: ['adventure'],
    tone: 'Epic fantasy with moments of wonder.',
    setting: {
      timePeriod: 'Medieval fantasy',
      geography: 'A vast and varied landscape.',
    },
  };
}
