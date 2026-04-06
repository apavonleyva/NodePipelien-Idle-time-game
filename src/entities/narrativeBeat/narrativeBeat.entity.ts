import type { EntityTypeDescriptor } from '@/types/entityDescriptor';
import type { NarrativeNode } from '@shared/narrativeGraph';
import { narrativeNodeSchema } from '@shared/narrativeGraph';
import { createNarrativeBeatDefaults } from './narrativeBeat.defaults';

export const narrativeBeatDescriptor: EntityTypeDescriptor<NarrativeNode> = {
  type: 'narrativeBeat',
  displayName: 'Narrative Beat',
  layer: 'narrative',
  schema: narrativeNodeSchema,
  createDefaults: createNarrativeBeatDefaults,
  color: '#f59e0b',
  icon: '📖',
};
