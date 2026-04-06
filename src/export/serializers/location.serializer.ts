import type { GraphNode } from '@/types/nodeTypes';
import type { Location } from '@shared/location';
import { locationSchema } from '@shared/location';
import type { SerializerResult } from '@/export/types';

export function serializeLocations(nodes: GraphNode[]): SerializerResult<Location> {
  const matching = nodes.filter((n) => n.entityType === 'location');
  const data: Location[] = [];
  const errors: string[] = [];

  for (const node of matching) {
    const result = locationSchema.safeParse(node.data);
    if (result.success) {
      data.push(result.data);
    } else {
      errors.push(`location ${node.id}: ${result.error.message}`);
    }
  }

  return { entityType: 'location', data, count: data.length, errors };
}
