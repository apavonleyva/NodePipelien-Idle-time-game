import type { EntityTypeDescriptor } from '@/types/entityDescriptor';
import type { Quest } from '@shared/quest';
import { questSchema } from '@shared/quest';
import { createQuestDefaults } from './quest.defaults';

export const questDescriptor: EntityTypeDescriptor<Quest> = {
  type: 'quest',
  displayName: 'Quest',
  layer: 'quest',
  schema: questSchema,
  createDefaults: createQuestDefaults,
  color: '#ef4444',
  icon: '⚔️',
};
