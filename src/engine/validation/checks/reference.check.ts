/**
 * Reference integrity check — detects dangling and orphan references.
 */

import type { ValidationCheck, ValidationIssue, ValidationContext } from '../types';

export const referenceCheck: ValidationCheck = {
  id: 'reference',
  name: 'Reference Integrity',
  description: 'Checks that all ID references point to existing entities.',
  scope: 'graph',
  run(context: ValidationContext): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    // All edge endpoints must reference existing nodes
    const nodeIds = new Set(context.nodes.map((n) => n.id));

    for (const edge of context.edges) {
      if (!nodeIds.has(edge.from)) {
        issues.push({
          severity: 'error',
          message: `Edge "${edge.id}" references non-existent source node "${edge.from}"`,
          checkId: 'reference.danglingEdgeSource',
        });
      }
      if (!nodeIds.has(edge.to)) {
        issues.push({
          severity: 'error',
          message: `Edge "${edge.id}" references non-existent target node "${edge.to}"`,
          checkId: 'reference.danglingEdgeTarget',
        });
      }
    }

    // Check cross-entity ID references in node data
    for (const node of context.nodes) {
      const refFields = ['npcId', 'factionId', 'locationId', 'homeLocationId', 'npcGiverId', 'narrativeBeatId', 'questId', 'dialogTreeId'];
      for (const field of refFields) {
        const value = node.data[field];
        if (typeof value === 'string' && value.length > 0 && !context.allIds.has(value)) {
          issues.push({
            severity: 'warning',
            nodeId: node.id,
            field,
            message: `References non-existent entity: "${value}"`,
            checkId: 'reference.danglingRef',
          });
        }
      }
    }

    return issues;
  },
};
