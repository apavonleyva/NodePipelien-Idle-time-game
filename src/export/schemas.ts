/**
 * Phase 8 — Combined Zod schema for full adventure export/import.
 * Entity schemas are sourced from shared-schemas (single source of truth).
 */

import { z } from 'zod';
import { worldBibleSchema } from '@shared/worldBible';
import { factionSchema } from '@shared/faction';
import { locationSchema } from '@shared/location';
import { npcSchema } from '@shared/npc';
import { narrativeNodeSchema } from '@shared/narrativeGraph';
import { questSchema } from '@shared/quest';

export const adventureExportSchema = z.object({
  slug: z.string().min(1).max(100),
  version: z.string(),
  exportedAt: z.string(),
  worldBibles: z.array(worldBibleSchema),
  factions: z.array(factionSchema),
  locations: z.array(locationSchema),
  npcs: z.array(npcSchema),
  narrativeBeats: z.array(narrativeNodeSchema),
  quests: z.array(questSchema),
}).strict();

export type AdventureExport = z.infer<typeof adventureExportSchema>;

// Re-export individual schemas for convenience
export {
  worldBibleSchema,
  factionSchema,
  locationSchema,
  npcSchema,
  narrativeNodeSchema,
  questSchema,
};
