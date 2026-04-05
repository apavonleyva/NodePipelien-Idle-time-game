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
export interface GraphOpHandler {
  opType: string;
  displayName: string;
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
