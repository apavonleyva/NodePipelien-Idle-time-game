/**
 * Repair pass — retries LLM generation with error feedback when validation fails.
 * Max retries configurable via appConfig.llm.repairPassMaxRetries.
 */

import type { LLMPort, LLMRequest } from '@/core/ports/LLMPort';
import type { z } from 'zod';
import { appConfig } from '@config/app.config';
import { validateLLMOutput, buildRepairPrompt, type SemanticCheck } from './schemaValidators';

export interface RepairPassOptions<T> {
  provider: LLMPort;
  request: LLMRequest;
  schema: z.ZodType<T>;
  semanticChecks?: Array<SemanticCheck<T>>;
  existingIds?: ReadonlySet<string>;
  maxRetries?: number;
}

export type RepairPassResult<T> = {
  success: true;
  data: T;
  attempts: number;
} | {
  success: false;
  errors: string[];
  rawText: string;
  attempts: number;
}

/**
 * Generate LLM output with automatic repair pass on validation failure.
 * Retries up to maxRetries times (default from config), feeding back errors.
 */
export async function generateWithRepair<T>(
  options: RepairPassOptions<T>,
): Promise<RepairPassResult<T>> {
  const {
    provider,
    request,
    schema,
    semanticChecks = [],
    existingIds = new Set(),
    maxRetries = appConfig.llm.repairPassMaxRetries,
  } = options;

  let lastErrors: string[] = [];
  let lastRawText = '';
  let currentRequest = { ...request };

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    const response = await provider.generate(currentRequest);
    lastRawText = response.text;

    const result = validateLLMOutput(
      response.text,
      schema,
      semanticChecks,
      existingIds,
    );

    if (result.success) {
      return { success: true, data: result.data, attempts: attempt };
    }

    lastErrors = result.errors;


    // If we have retries left, build a repair prompt
    if (attempt <= maxRetries) {
      currentRequest = {
        ...request,
        prompt: buildRepairPrompt(request.prompt, result.errors, result.rawJson),
      };
    }
  }

  return {
    success: false,
    errors: lastErrors,
    rawText: lastRawText,
    attempts: maxRetries + 1,
  };
}
