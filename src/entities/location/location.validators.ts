import type { ValidationCheck } from '@/engine/validation/types';
import { locationSchema } from '@shared/location';

export const locationSemanticCheck: ValidationCheck = {
  id: 'location-semantic',
  name: 'Location Semantic Checks',
  description: 'Validates location cross-references and semantic rules.',
  scope: 'node',
  run(context) {
    const issues = [];
    for (const node of context.nodes) {
      if (node.entityType !== 'location') continue;
      const result = locationSchema.safeParse(node.data);
      if (!result.success) continue;
      const loc = result.data;
      if (loc.controlledBy) {
        const exists = context.nodes.some((n) => n.data && (n.data as Record<string, unknown>).id === loc.controlledBy);
        if (!exists) {
          issues.push({
            severity: 'warning' as const,
            message: `Location "${loc.name}" references unknown controller "${loc.controlledBy}"`,
            nodeId: node.id,
            checkId: 'location-semantic',
          });
        }
      }
      if (loc.parentLocationId) {
        const exists = context.nodes.some((n) => n.data && (n.data as Record<string, unknown>).id === loc.parentLocationId);
        if (!exists) {
          issues.push({
            severity: 'warning' as const,
            message: `Location "${loc.name}" references unknown parent location "${loc.parentLocationId}"`,
            nodeId: node.id,
            checkId: 'location-semantic',
          });
        }
      }
    }
    return issues;
  },
};
