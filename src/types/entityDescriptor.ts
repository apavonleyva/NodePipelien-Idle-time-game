/**
 * EntityTypeDescriptor — the shape of every entity registration.
 * Each entity type provides one of these to the entityTypeRegistry.
 */

import type { z } from 'zod';
import type { EntityType } from '@shared/common';

/**
 * Describes everything needed for a complete entity vertical slice.
 * React-specific fields (node component, inspector) are lazy-loaded
 * to avoid importing React in the engine layer.
 */
export interface EntityTypeDescriptor<T = unknown> {
  /** Entity type key (matches EntityType union). */
  type: EntityType;
  /** Human-readable display name. */
  displayName: string;
  /** Which graph layer this entity belongs to. */
  layer: string;
  /** Zod schema for validation. */
  schema: z.ZodType<T>;
  /** Factory that returns a default/blank entity. */
  createDefaults: (id: string) => T;
  /** Color used in the node canvas. */
  color: string;
  /** Icon name or emoji for the node header. */
  icon: string;
}
