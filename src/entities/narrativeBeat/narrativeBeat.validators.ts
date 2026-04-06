import type { ValidationCheck, ValidationIssue } from '@/engine/validation/types';

export const narrativeBeatSemanticCheck: ValidationCheck = {
  id: 'narrativeBeat-semantic',
  name: 'Narrative Beat Semantic',
  description: 'Checks that narrative beats have required fields like title.',
  scope: 'node',
  run(context) {
    const issues: ValidationIssue[] = [];
    for (const node of context.nodes) {
      if (node.entityType !== 'narrativeBeat') continue;
      const data = node.data;
      if (!data.title || (data.title as string).trim() === '') {
        issues.push({
          nodeId: node.id,
          message: 'Narrative beat has no title',
          severity: 'warning',
          checkId: 'narrativeBeat-semantic',
        });
      }
    }
    return issues;
  },
};
