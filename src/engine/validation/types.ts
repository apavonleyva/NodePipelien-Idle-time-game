/**
 * Validation system types.
 */

export type Severity = 'error' | 'warning' | 'info';

export interface ValidationIssue {
  severity: Severity;
  nodeId?: string;
  field?: string;
  message: string;
  checkId: string;
  autoFix?: () => void;
}

export interface ValidationReport {
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  info: ValidationIssue[];
  timestamp: string;
}

/**
 * A validation check function. Each check module exports one.
 * Pure function: graph state in → issues out.
 */
export interface ValidationCheck {
  id: string;
  name: string;
  description: string;
  scope: 'node' | 'graph' | 'export';
  run: (context: ValidationContext) => ValidationIssue[];
}

export interface ValidationContext {
  nodes: Array<{ id: string; entityType: string; data: Record<string, unknown> }>;
  edges: Array<{ id: string; from: string; to: string; condition?: Record<string, unknown> }>;
  allIds: ReadonlySet<string>;
}

/**
 * Aggregate issues into a ValidationReport.
 */
export function createReport(issues: ValidationIssue[]): ValidationReport {
  return {
    errors: issues.filter((i) => i.severity === 'error'),
    warnings: issues.filter((i) => i.severity === 'warning'),
    info: issues.filter((i) => i.severity === 'info'),
    timestamp: new Date().toISOString(),
  };
}
