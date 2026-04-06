/**
 * optionGenerator — asks an LLMProvider for N generated options and
 * validates each against a Zod schema, with a lightweight repair pass
 * for minor schema violations.
 */

import { z } from 'zod'
import type { LLMProvider, LLMRequest } from './types'

export const OptionSchema = z.object({
  label: z.string().min(1, 'label is required'),
  description: z.string(),
  data: z.record(z.string(), z.unknown()),
})

export type Option = z.infer<typeof OptionSchema>

/**
 * Parse the LLM text response, returning a raw array or throwing on failure.
 */
function parseRawOptions(text: string): unknown[] {
  // Direct JSON parse
  try {
    const parsed = JSON.parse(text)
    if (Array.isArray(parsed)) return parsed
  } catch { /* fall through to repair */ }

  // Repair: extract first JSON array from text
  const match = text.match(/\[[\s\S]*\]/)
  if (match) {
    try {
      const parsed = JSON.parse(match[0])
      if (Array.isArray(parsed)) return parsed
    } catch { /* fall through */ }
  }

  throw new Error('Could not parse options array from LLM response')
}

/**
 * Attempt to coerce a raw value into a valid Option.
 * Handles common LLM deviations: missing description, name instead of label, etc.
 */
function repairOption(raw: unknown): Option | null {
  if (typeof raw !== 'object' || raw === null) return null
  const obj = raw as Record<string, unknown>

  const repaired = {
    label: String(obj['label'] ?? obj['name'] ?? obj['title'] ?? 'Option'),
    description: String(obj['description'] ?? obj['summary'] ?? ''),
    data: typeof obj['data'] === 'object' && obj['data'] !== null
      ? obj['data'] as Record<string, unknown>
      : obj,
  }

  const result = OptionSchema.safeParse(repaired)
  return result.success ? result.data : null
}

/**
 * Generate `count` options using the provided LLM provider.
 * Validates each option with OptionSchema and attempts a repair pass on failures.
 */
export async function generateOptions(
  provider: LLMProvider,
  request: LLMRequest,
  count = 3,
): Promise<Option[]> {
  const response = await provider.generate(request)
  const rawItems = parseRawOptions(response.content)

  const options: Option[] = []
  for (const item of rawItems.slice(0, count)) {
    const result = OptionSchema.safeParse(item)
    if (result.success) {
      options.push(result.data)
    } else {
      // Repair pass
      const repaired = repairOption(item)
      if (repaired) options.push(repaired)
    }
  }

  return options
}
