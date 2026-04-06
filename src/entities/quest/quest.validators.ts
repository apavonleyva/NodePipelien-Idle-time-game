import type { ValidationCheck, ValidationIssue } from '@/engine/validation/types';

export const questSemanticCheck: ValidationCheck = {
  id: 'quest-semantic',
  name: 'Quest Semantic',
  description: 'Checks that quests have required fields like title and objectives.',
  scope: 'node',
  run(context) {
    const issues: ValidationIssue[] = [];
    for (const node of context.nodes) {
      if (node.entityType !== 'quest') continue;
      const data = node.data;
      if (!data.title || (data.title as string).trim() === '') {
        issues.push({
          nodeId: node.id,
          message: 'Quest has no title',
          severity: 'warning',
          checkId: 'quest-semantic',
        });
      }
      const objectives = data.objectives as Array<Record<string, unknown>> | undefined;
      if (!objectives || objectives.length === 0) {
        issues.push({
          nodeId: node.id,
          message: 'Quest has no objectives',
          severity: 'error',
          checkId: 'quest-semantic',
        });
      }
    }
    return issues;
  },
};
