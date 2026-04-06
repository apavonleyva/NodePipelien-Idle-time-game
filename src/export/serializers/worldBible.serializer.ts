import type { GraphNode } from '@/types/nodeTypes';
import type { WorldBible } from '@shared/worldBible';
import { worldBibleSchema } from '@shared/worldBible';
import type { SerializerResult } from '@/export/types';

export function serializeWorldBibles(nodes: GraphNode[]): SerializerResult<WorldBible> {
  const matching = nodes.filter((n) => n.entityType === 'worldBible');
  const data: WorldBible[] = [];
  const errors: string[] = [];

  for (const node of matching) {
    const result = worldBibleSchema.safeParse(node.data);
    if (result.success) {
      data.push(result.data);
    } else {
      errors.push(`worldBible ${node.id}: ${result.error.message}`);
    }
  }

  return { entityType: 'worldBible', data, count: data.length, errors };
}
