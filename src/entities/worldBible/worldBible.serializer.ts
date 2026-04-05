/**
 * Serialization: graph node data ↔ adventureData JSON for WorldBible.
 */

import type { WorldBible } from '@shared/worldBible';
import { worldBibleSchema } from '@shared/worldBible';
import type { GraphNode } from '@/types/nodeTypes';

/**
 * Convert a WorldBible graph node to its JSON file representation.
 */
export function serializeWorldBible(node: GraphNode): WorldBible {
  const result = worldBibleSchema.parse(node.data);
  return result;
}

/**
 * Convert a WorldBible JSON file into graph node data.
 */
export function deserializeWorldBible(data: WorldBible, position?: { x: number; y: number }): GraphNode {
  return {
    id: data.id,
    entityType: 'worldBible',
    layer: 'world',
    position: position ?? { x: 0, y: 0 },
    data: data as unknown as Record<string, unknown>,
    locked: false,
    source: 'import',
  };
}
