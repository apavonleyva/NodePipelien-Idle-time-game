/**
 * WorldBible-specific validation checks.
 */

import type { WorldBible } from '@shared/worldBible';
import { worldBibleSchema } from '@shared/worldBible';
import type { ValidationIssue } from '@/engine/validation/types';

/**
 * Validate a WorldBible entity against its schema + semantic rules.
 */
export function validateWorldBible(data: unknown, nodeId: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  // Schema validation
  const result = worldBibleSchema.safeParse(data);
  if (!result.success) {
    for (const err of result.error.issues) {
      issues.push({
        severity: 'error',
        nodeId,
        field: err.path.join('.'),
        message: err.message,
        checkId: 'worldBible.schema',
      });
    }
    return issues;
  }

  const wb = result.data as WorldBible;

  // Semantic checks
  if (!wb.premise || wb.premise.trim().length < 50) {
    issues.push({
      severity: 'warning',
      nodeId,
      field: 'premise',
      message: 'World premise is very short. Consider adding more detail for better LLM generation.',
      checkId: 'worldBible.premiseTooShort',
    });
  }

  if (wb.themes.length === 0) {
    issues.push({
      severity: 'error',
      nodeId,
      field: 'themes',
      message: 'At least one theme is required.',
      checkId: 'worldBible.noThemes',
    });
  }

  // Check faction ID uniqueness
  if (wb.factions) {
    const factionIds = new Set<string>();
    for (const f of wb.factions) {
      if (factionIds.has(f.id)) {
        issues.push({
          severity: 'error',
          nodeId,
          field: `factions.${f.id}`,
          message: `Duplicate faction ID: "${f.id}"`,
          checkId: 'worldBible.duplicateFactionId',
        });
      }
      factionIds.add(f.id);
    }
  }

  return issues;
}
