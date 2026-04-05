/**
 * ID validation check — prefix correctness, slug rules, uniqueness.
 */

import type { ValidationCheck, ValidationIssue, ValidationContext } from '../types';
import { isValidEntityId, detectEntityType } from '@/engine/idGenerator';
import { entityTypeRegistry } from '@/registries';

export const idCheck: ValidationCheck = {
  id: 'id',
  name: 'ID Validation',
  description: 'Validates ID format, prefix correctness, and uniqueness.',
  scope: 'graph',
  run(context: ValidationContext): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const seenIds = new Set<string>();

    for (const node of context.nodes) {
      // Uniqueness
      if (seenIds.has(node.id)) {
        issues.push({
          severity: 'error',
          nodeId: node.id,
          message: `Duplicate node ID: "${node.id}"`,
          checkId: 'id.duplicate',
        });
      }
      seenIds.add(node.id);

      // Format
      if (!isValidEntityId(node.id)) {
        issues.push({
          severity: 'error',
          nodeId: node.id,
          message: `Malformed entity ID: "${node.id}". Must be prefix_slug format.`,
          checkId: 'id.malformed',
        });
        continue;
      }

      // Prefix matches entity type
      const detectedType = detectEntityType(node.id);
      const descriptor = entityTypeRegistry.tryGet(node.entityType);
      if (descriptor && detectedType !== descriptor.type) {
        issues.push({
          severity: 'error',
          nodeId: node.id,
          message: `ID prefix doesn't match entity type. ID suggests "${detectedType}", node is "${node.entityType}".`,
          checkId: 'id.prefixMismatch',
        });
      }
    }

    return issues;
  },
};
