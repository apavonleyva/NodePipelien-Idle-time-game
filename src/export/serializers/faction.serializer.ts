import type { GraphNode } from '@/types/nodeTypes';
import type { Faction } from '@shared/faction';
import { factionSchema } from '@shared/faction';
import type { SerializerResult } from '@/export/types';

export function serializeFactions(nodes: GraphNode[]): SerializerResult<Faction> {
  const matching = nodes.filter((n) => n.entityType === 'faction');
  const data: Faction[] = [];
  const errors: string[] = [];

  for (const node of matching) {
    const result = factionSchema.safeParse(node.data);
    if (result.success) {
      data.push(result.data);
    } else {
      errors.push(`faction ${node.id}: ${result.error.message}`);
    }
  }

  return { entityType: 'faction', data, count: data.length, errors };
}
