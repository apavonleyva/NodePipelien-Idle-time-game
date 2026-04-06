/**
 * Central registries — initialized once at startup.
 * Each registry is populated via auto-discovery of descriptor files.
 */

import { Registry } from '@/core/registry';
import type { EntityTypeDescriptor } from '@/types/entityDescriptor';

// ─── Entity Type Registry ────────────────────────────────────────────────────
export const entityTypeRegistry = new Registry<string, EntityTypeDescriptor>('EntityTypeRegistry');

// ─── Layer Registry ──────────────────────────────────────────────────────────
export interface LayerDescriptor {
  id: string;
  displayName: string;
  color: string;
  allowedEntityTypes: string[];
  sortOrder: number;
}

export const layerRegistry = new Registry<string, LayerDescriptor>('LayerRegistry');

// ─── Graph Op Registry ───────────────────────────────────────────────────────

/**
 * Descriptor for a registered graph operation type.
 * Used by ProposedOpsList and any future tooling that needs to know about ops.
 */
export interface GraphOpHandler {
  /** Must match the `op` discriminant in GraphOpSchema. */
  opType: string;
  displayName: string;
  /** Short description of what this op does. */
  description: string;
  /** Tailwind-compatible color token or CSS color for the diff card accent. */
  color: string;
}

export const graphOpRegistry = new Registry<string, GraphOpHandler>('GraphOpRegistry');

// ─── Prompt Template Registry ────────────────────────────────────────────────
export interface PromptTemplate {
  id: string;
  name: string;
  entityType?: string;
  buildPrompt: (context: Record<string, unknown>) => string;
}

export const promptTemplateRegistry = new Registry<string, PromptTemplate>('PromptTemplateRegistry');
