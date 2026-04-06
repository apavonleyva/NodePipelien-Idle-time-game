import type { ValidationCheck, ValidationIssue } from '@/engine/validation/types';

export const npcSemanticCheck: ValidationCheck = {
  id: 'npc-semantic',
  name: 'NPC Semantic',
  description: 'Checks that NPCs have required fields like name.',
  scope: 'node',
  run(context) {
    const issues: ValidationIssue[] = [];
    for (const node of context.nodes) {
      if (node.entityType !== 'npc') continue;
      const data = node.data;
      if (!data.name || (data.name as string).trim() === '') {
        issues.push({
          nodeId: node.id,
          message: 'NPC has no name',
          severity: 'warning',
          checkId: 'npc-semantic',
        });
      }
    }
    return issues;
  },
};
