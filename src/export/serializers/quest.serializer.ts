import type { GraphNode } from '@/types/nodeTypes';
import type { Quest } from '@shared/quest';
import { questSchema } from '@shared/quest';
import type { SerializerResult } from '@/export/types';

export function serializeQuests(nodes: GraphNode[]): SerializerResult<Quest> {
  const matching = nodes.filter((n) => n.entityType === 'quest');
  const data: Quest[] = [];
  const errors: string[] = [];

  for (const node of matching) {
    const result = questSchema.safeParse(node.data);
    if (result.success) {
      data.push(result.data);
    } else {
      errors.push(`quest ${node.id}: ${result.error.message}`);
    }
  }

  return { entityType: 'quest', data, count: data.length, errors };
}
