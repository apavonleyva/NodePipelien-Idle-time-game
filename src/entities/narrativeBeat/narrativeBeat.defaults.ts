import type { NarrativeNode } from '@shared/narrativeGraph';

export function createNarrativeBeatDefaults(id: string): NarrativeNode {
  return {
    id,
    type: 'problem',
    title: 'Untitled Beat',
    description: 'A story moment waiting to unfold.',
  };
}
