import type { ValidationCheck } from '@/engine/validation/types';
import { factionSchema } from '@shared/faction';

export const factionSemanticCheck: ValidationCheck = {
  id: 'faction-semantic',
  name: 'Faction Semantic Checks',
  description: 'Validates faction cross-references and semantic rules.',
  scope: 'node',
  run(context) {
    const issues = [];
    for (const node of context.nodes) {
      if (node.entityType !== 'faction') continue;
      const result = factionSchema.safeParse(node.data);
      if (!result.success) continue;
      const faction = result.data;
      if (faction.relations) {
        for (const targetId of Object.keys(faction.relations)) {
          const exists = context.nodes.some((n) => n.data && (n.data as Record<string, unknown>).id === targetId);
          if (!exists) {
            issues.push({
              severity: 'warning' as const,
              message: `Faction "${faction.name}" has relation to unknown faction "${targetId}"`,
              nodeId: node.id,
              checkId: 'faction-semantic',
            });
          }
        }
      }
    }
    return issues;
  },
};
