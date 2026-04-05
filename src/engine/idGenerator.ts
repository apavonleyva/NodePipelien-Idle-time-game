/**
 * ID Generator with entity prefix enforcement and slug validation.
 * The ONLY source of new entity IDs. Refuses to produce malformed IDs.
 */

import { ENTITY_ID_PREFIXES, type EntityType } from '@shared/common';

const SLUG_REGEX = /^[a-z0-9][a-z0-9_]{0,63}$/;

/** Track all generated IDs for uniqueness within a session. */
const usedIds = new Set<string>();

/**
 * Validate that a slug portion of an ID is well-formed.
 * Rules: lowercase alphanumeric + underscores, 1-64 chars, no double underscores, no leading/trailing underscores.
 */
export function isValidSlug(slug: string): boolean {
  return SLUG_REGEX.test(slug) && !slug.includes('__') && !slug.endsWith('_');
}

/**
 * Get the prefix for a given entity type.
 */
export function getPrefix(entityType: EntityType): string {
  const prefix = ENTITY_ID_PREFIXES[entityType];
  if (!prefix) {
    throw new Error(`Unknown entity type: "${entityType}". Known types: ${Object.keys(ENTITY_ID_PREFIXES).join(', ')}`);
  }
  return prefix;
}

/**
 * Detect entity type from an ID string by matching its prefix.
 * Returns undefined if no prefix matches.
 */
export function detectEntityType(id: string): EntityType | undefined {
  for (const [type, prefix] of Object.entries(ENTITY_ID_PREFIXES)) {
    if (id.startsWith(prefix)) {
      return type as EntityType;
    }
  }
  return undefined;
}

/**
 * Validate a full entity ID: correct prefix for type, valid slug, no double underscores.
 */
export function isValidEntityId(id: string, expectedType?: EntityType): boolean {
  const detectedType = detectEntityType(id);
  if (!detectedType) return false;
  if (expectedType && detectedType !== expectedType) return false;

  const prefix = ENTITY_ID_PREFIXES[detectedType];
  const slug = id.slice(prefix.length);
  return isValidSlug(slug);
}

/**
 * Normalize a user-provided string into a valid slug.
 * Lowercases, replaces spaces/hyphens/special chars with underscores, collapses multiples.
 */
export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_/, '')
    .replace(/_$/, '')
    .slice(0, 64);
}

/**
 * Generate a new entity ID. The ONLY way to create IDs in this system.
 *
 * @param entityType - The entity type (determines prefix).
 * @param slug - Human-readable slug (will be normalized).
 * @param existingIds - Optional set of existing IDs to check uniqueness against.
 * @returns A valid, unique entity ID.
 * @throws If the slug is empty after normalization.
 */
export function generateId(
  entityType: EntityType,
  slug: string,
  existingIds?: ReadonlySet<string>,
): string {
  const prefix = getPrefix(entityType);
  const normalizedSlug = toSlug(slug);

  if (!normalizedSlug) {
    throw new Error(`Cannot generate ID for "${entityType}": slug "${slug}" normalizes to empty string.`);
  }

  let candidate = `${prefix}${normalizedSlug}`;
  const allIds = existingIds ?? usedIds;

  // Auto-suffix with counter on collision
  if (allIds.has(candidate)) {
    let counter = 2;
    while (allIds.has(`${prefix}${normalizedSlug}_${counter}`)) {
      counter++;
    }
    candidate = `${prefix}${normalizedSlug}_${counter}`;
  }

  usedIds.add(candidate);
  return candidate;
}

/**
 * Register an externally-created ID (e.g., from import) so uniqueness tracking is aware of it.
 */
export function registerExistingId(id: string): void {
  usedIds.add(id);
}

/**
 * Clear all tracked IDs. Used in tests.
 */
export function clearIdRegistry(): void {
  usedIds.clear();
}
