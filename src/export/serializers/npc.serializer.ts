import type { GraphNode } from '@/types/nodeTypes';
import type { NPC } from '@shared/npc';
import { npcSchema } from '@shared/npc';
import type { SerializerResult } from '@/export/types';

export function serializeNpcs(nodes: GraphNode[]): SerializerResult<NPC> {
  const matching = nodes.filter((n) => n.entityType === 'npc');
  const data: NPC[] = [];
  const errors: string[] = [];

  for (const node of matching) {
    const result = npcSchema.safeParse(node.data);
    if (result.success) {
      data.push(result.data);
    } else {
      errors.push(`npc ${node.id}: ${result.error.message}`);
    }
  }

  return { entityType: 'npc', data, count: data.length, errors };
}
