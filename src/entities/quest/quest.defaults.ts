import type { Quest } from '@shared/quest';

export function createQuestDefaults(id: string): Quest {
  return {
    id,
    title: 'Untitled Quest',
    description: 'A quest waiting to be designed.',
    objectives: [{ description: 'Complete the objective', type: 'custom' }],
  };
}
