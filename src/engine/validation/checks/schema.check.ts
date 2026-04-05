/**
 * Schema validation check — runs Zod schema for each node's entity type.
 */

import type { ValidationCheck, ValidationIssue, ValidationContext } from '../types';
import { entityTypeRegistry } from '@/registries';

export const schemaCheck: ValidationCheck = {
  id: 'schema',
  name: 'Schema Validation',
  description: 'Validates every node\'s data against its entity type Zod schema.',
  scope: 'graph',
  run(context: ValidationContext): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    for (const node of context.nodes) {
      const descriptor = entityTypeRegistry.tryGet(node.entityType);
      if (!descriptor) {
        issues.push({
          severity: 'error',
          nodeId: node.id,
          message: `Unknown entity type: "${node.entityType}"`,
          checkId: 'schema.unknownType',
        });
        continue;
      }

      const result = descriptor.schema.safeParse(node.data);
      if (!result.success) {
        for (const err of result.error.issues) {
          issues.push({
            severity: 'error',
            nodeId: node.id,
            field: err.path.join('.'),
            message: err.message,
            checkId: 'schema.zodError',
          });
        }
      }
    }

    return issues;
  },
};
