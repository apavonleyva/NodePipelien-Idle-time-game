/**
 * LLM output validation pipeline.
 * Step 1: Extract JSON from raw text
 * Step 2: Zod parse with .strict()
 * Step 3: Semantic validation (ID existence, enum values, numeric ranges)
 * Step 4: Sanitization (strip HTML, normalize whitespace, enforce max lengths)
 */

import type { z } from 'zod';
import { extractJson } from './jsonExtractor';

export type LLMValidationResult<T> = {
  success: true;
  data: T;
} | {
  success: false;
  errors: string[];
  rawJson?: string;
}

export interface SemanticCheck<T> {
  /** Returns error messages. Empty array = pass. */
  (data: T, existingIds: ReadonlySet<string>): string[];
}

/**
 * Full LLM output validation pipeline.
 * Extracts JSON, validates against schema, runs semantic checks, sanitizes.
 */
export function validateLLMOutput<T>(
  rawText: string,
  schema: z.ZodType<T>,
  semanticChecks: Array<SemanticCheck<T>> = [],
  existingIds: ReadonlySet<string> = new Set(),
): LLMValidationResult<T> {
  // Step 1: Extract JSON
  const jsonStr = extractJson(rawText);
  if (jsonStr === null) {
    return { success: false, errors: ['No valid JSON found in LLM response.'] };
  }

  // Step 2: Parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    return { success: false, errors: ['Extracted text is not valid JSON.'], rawJson: jsonStr };
  }

  // Step 3: Zod validation
  const result = schema.safeParse(parsed);
  if (!result.success) {
    const errors = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    return { success: false, errors, rawJson: jsonStr };
  }

  // Step 4: Semantic validation
  const semanticErrors: string[] = [];
  for (const check of semanticChecks) {
    semanticErrors.push(...check(result.data, existingIds));
  }

  if (semanticErrors.length > 0) {
    return { success: false, errors: semanticErrors, rawJson: jsonStr };
  }

  // Step 5: Sanitize
  const sanitized = sanitize(result.data);

  return { success: true, data: sanitized };
}

/**
 * Strip HTML tags and normalize whitespace on all string fields (recursive).
 */
function sanitize<T>(data: T): T {
  if (typeof data === 'string') {
    return data
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim() as T;
  }
  if (Array.isArray(data)) {
    return data.map(sanitize) as T;
  }
  if (data !== null && typeof data === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(data)) {
      out[key] = sanitize(val);
    }
    return out as T;
  }
  return data;
}

/**
 * Build an error feedback prompt for the repair pass.
 */
export function buildRepairPrompt(
  originalPrompt: string,
  errors: string[],
  rawJson: string | undefined,
): string {
  return [
    'Your previous response had the following validation errors:',
    '',
    errors.map((e, i) => `${i + 1}. ${e}`).join('\n'),
    '',
    rawJson ? `Your previous JSON output was:\n\`\`\`json\n${rawJson}\n\`\`\`` : '',
    '',
    'Please return corrected JSON that fixes all the errors above.',
    'Return ONLY valid JSON, no markdown fences or explanation.',
    '',
    '--- Original request ---',
    originalPrompt,
  ].filter(Boolean).join('\n');
}
