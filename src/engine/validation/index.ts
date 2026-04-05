/**
 * Validation orchestrator. Runs all registered checks.
 */

import { Registry } from '@/core/registry';
import type { ValidationCheck, ValidationContext, ValidationIssue, ValidationReport } from './types';
import { createReport } from './types';

/** Registry of all validation checks. */
export const validatorRegistry = new Registry<string, ValidationCheck>('ValidatorRegistry');

/**
 * Run all registered checks against the given context.
 */
export function runValidation(context: ValidationContext, scope?: 'node' | 'graph' | 'export'): ValidationReport {
  const issues: ValidationIssue[] = [];

  for (const check of validatorRegistry.values()) {
    if (scope && check.scope !== scope) continue;
    try {
      const checkIssues = check.run(context);
      issues.push(...checkIssues);
    } catch (err) {
      issues.push({
        severity: 'error',
        message: `Validation check "${check.id}" threw: ${err instanceof Error ? err.message : String(err)}`,
        checkId: check.id,
      });
    }
  }

  return createReport(issues);
}

export type { ValidationCheck, ValidationContext, ValidationIssue, ValidationReport, Severity } from './types';
