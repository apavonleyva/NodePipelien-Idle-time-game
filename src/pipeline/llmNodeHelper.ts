/**
 * Helper for pipeline nodes to call LLM with fallback to template generation.
 */

import { LLMManager } from '@/llm'
import type { LLMRequest } from '@/llm'

export interface LLMNodeOptions<T> {
  /** The LLM prompt (system + user) */
  request: LLMRequest
  /** Parse and validate the LLM response JSON into the expected type */
  parseResponse: (json: unknown) => T | null
  /** Fallback: generate using templates (no LLM) */
  fallback: () => T
  /** Lower temperature for more deterministic output */
  temperature?: number
  /** Debug log collector */
  debugLog?: string[]
}

/**
 * Try LLM generation first. If LLM is unavailable, fails, or returns
 * unparseable output, falls back to template generation.
 */
export async function generateWithLLM<T>(options: LLMNodeOptions<T>): Promise<T> {
  const { request, parseResponse, fallback, temperature, debugLog = [] } = options
  const llm = LLMManager.getInstance()

  if (llm.getActiveProviderType() === 'none') {
    debugLog.push('LLM disabled — using template fallback')
    return fallback()
  }

  try {
    const response = await llm.generate({
      ...request,
      expectJson: true,
      temperature: temperature ?? request.temperature,
    })

    if (!response) {
      debugLog.push('LLM returned null — using template fallback')
      return fallback()
    }

    debugLog.push(`LLM responded in ${response.durationMs.toFixed(0)}ms (${response.model})`)

    if (response.tokens) {
      debugLog.push(`Tokens: ${response.tokens.input} in, ${response.tokens.output} out`)
    }

    // Try to parse the JSON response
    const json = response.json ?? tryParseContent(response.content)
    if (json === undefined || json === null) {
      debugLog.push('LLM response was not valid JSON — using template fallback')
      debugLog.push(`Raw response (first 200 chars): ${response.content.slice(0, 200)}`)
      return fallback()
    }

    const parsed = parseResponse(json)
    if (parsed === null) {
      debugLog.push('LLM response did not match expected schema — using template fallback')
      return fallback()
    }

    debugLog.push('LLM generation successful')
    return parsed
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    debugLog.push(`LLM error: ${msg} — using template fallback`)
    return fallback()
  }
}

function tryParseContent(content: string): unknown {
  try { return JSON.parse(content) } catch { /* continue */ }
  const m = content.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/)
  if (m) { try { return JSON.parse(m[1]) } catch { /* continue */ } }
  const start = content.search(/[{[]/)
  if (start >= 0) {
    const bracket = content[start]
    const close = bracket === '{' ? '}' : ']'
    let depth = 0
    for (let i = start; i < content.length; i++) {
      if (content[i] === bracket) depth++
      if (content[i] === close) depth--
      if (depth === 0) {
        try { return JSON.parse(content.slice(start, i + 1)) } catch { break }
      }
    }
  }
  return undefined
}
