/**
 * Extracts JSON from LLM output text.
 * Handles markdown fences, leading prose, and nested structures.
 */

/**
 * Extract the first balanced JSON object or array from raw LLM text.
 * Strips markdown code fences and leading/trailing prose.
 * Returns null if no valid JSON structure found.
 */
export function extractJson(raw: string): string | null {
  // Strip markdown code fences
  let text = raw.replace(/```(?:json)?\s*\n?/gi, '').replace(/```\s*$/gm, '');

  // Find the first { or [
  const objStart = text.indexOf('{');
  const arrStart = text.indexOf('[');

  let start: number;
  let open: string;
  let close: string;

  if (objStart === -1 && arrStart === -1) return null;

  if (objStart === -1) {
    start = arrStart;
    open = '[';
    close = ']';
  } else if (arrStart === -1) {
    start = objStart;
    open = '{';
    close = '}';
  } else if (objStart < arrStart) {
    start = objStart;
    open = '{';
    close = '}';
  } else {
    start = arrStart;
    open = '[';
    close = ']';
  }

  // Find the matching closing bracket
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (ch === '\\') {
      escaped = true;
      continue;
    }

    if (ch === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        return text.slice(start, i + 1);
      }
    }
  }

  return null;
}
