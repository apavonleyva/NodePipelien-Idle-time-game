import type { GraphNode } from '@/types/nodeTypes';
import type { NarrativeNode } from '@shared/narrativeGraph';
import { narrativeNodeSchema } from '@shared/narrativeGraph';
import type { SerializerResult } from '@/export/types';

export function serializeNarrativeBeats(nodes: GraphNode[]): SerializerResult<NarrativeNode> {
  const matching = nodes.filter((n) => n.entityType === 'narrativeBeat');
  const data: NarrativeNode[] = [];
  const errors: string[] = [];

  for (const node of matching) {
    const result = narrativeNodeSchema.safeParse(node.data);
    if (result.success) {
      data.push(result.data);
    } else {
      errors.push(`narrativeBeat ${node.id}: ${result.error.message}`);
    }
  }

  return { entityType: 'narrativeBeat', data, count: data.length, errors };
}
