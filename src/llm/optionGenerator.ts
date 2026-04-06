/**
 * Option generator — runs N parallel LLM calls to produce alternatives.
 * Each option goes through the full validation + repair pipeline.
 * Returns exactly `count` validated options, or fewer if some fail after retries.
 */

import type { LLMPort, LLMRequest } from '@/core/ports/LLMPort';
import type { z } from 'zod';
import { appConfig } from '@config/app.config';
import { generateWithRepair, type RepairPassResult } from './repairPass';
import type { SemanticCheck } from './schemaValidators';

export interface GenerateOptionsRequest<T> {
  provider: LLMPort;
  request: LLMRequest;
  schema: z.ZodType<T>;
  semanticChecks?: Array<SemanticCheck<T>>;
  existingIds?: ReadonlySet<string>;
  count?: number;
}

export interface OptionResult<T> {
  /** Successfully validated options. */
  options: T[];
  /** Errors from failed attempts (if any). */
  failures: Array<{ errors: string[]; rawText: string }>;
  /** Total attempts made across all options. */
  totalAttempts: number;
}

/**
 * Generate multiple validated options in parallel.
 * Each option independently goes through the repair pass pipeline.
 * Temperature is slightly varied per call for diversity.
 */
export async function generateOptions<T>(
  req: GenerateOptionsRequest<T>,
): Promise<OptionResult<T>> {
  const count = req.count ?? appConfig.llm.optionCount;
  const baseTemp = req.request.temperature ?? appConfig.llm.defaultTemperature;

  // Vary temperature slightly for diversity
  const tempVariations = Array.from({ length: count }, (_, i) => {
    const offset = (i - Math.floor(count / 2)) * 0.05;
    return Math.max(0.1, Math.min(1.5, baseTemp + offset));
  });

  const promises: Array<Promise<RepairPassResult<T>>> = tempVariations.map((temp) =>
    generateWithRepair({
      provider: req.provider,
      request: { ...req.request, temperature: temp },
      schema: req.schema,
      semanticChecks: req.semanticChecks,
      existingIds: req.existingIds,
    }),
  );

  const results = await Promise.allSettled(promises);

  const options: T[] = [];
  const failures: Array<{ errors: string[]; rawText: string }> = [];
  let totalAttempts = 0;

  for (const result of results) {
    if (result.status === 'rejected') {
      failures.push({ errors: [String(result.reason)], rawText: '' });
      totalAttempts += 1;
      continue;
    }

    const value = result.value;
    totalAttempts += value.attempts;

    if (value.success) {
      options.push(value.data);
    } else {
      failures.push({ errors: value.errors, rawText: value.rawText });
    }
  }

  return { options, failures, totalAttempts };
}
