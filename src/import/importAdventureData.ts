/**
 * Phase 8 — Import pipeline.
 * Fetches an adventure from /api/import, validates with Zod, and converts
 * the entities back to GraphNodes ready for loadGraph().
 */

import type { GraphNode } from '@/types/nodeTypes';
import type { ImportResult } from '@/export/types';
import { adventureExportSchema } from '@/export/schemas';
import type { AdventureExport } from '@/export/schemas';

export interface ImportPayload {
  result: ImportResult;
  nodes: GraphNode[];
}

/** Lay out imported entities in a grid so they don't all stack at (0,0). */
function gridPosition(groupIndex: number, itemIndex: number): { x: number; y: number } {
  return {
    x: 100 + itemIndex * 380,
    y: 100 + groupIndex * 420,
  };
}

function buildGraphNodes(data: AdventureExport): GraphNode[] {
  const nodes: GraphNode[] = [];

  data.worldBibles.forEach((wb, i) => {
    nodes.push({
      id: wb.id,
      entityType: 'worldBible',
      layer: 'world',
      position: gridPosition(0, i),
      data: wb as unknown as Record<string, unknown>,
      locked: false,
      source: 'import',
    });
  });

  data.factions.forEach((f, i) => {
    nodes.push({
      id: f.id,
      entityType: 'faction',
      layer: 'world',
      position: gridPosition(1, i),
      data: f as unknown as Record<string, unknown>,
      locked: false,
      source: 'import',
    });
  });

  data.locations.forEach((loc, i) => {
    nodes.push({
      id: loc.id,
      entityType: 'location',
      layer: 'world',
      position: gridPosition(2, i),
      data: loc as unknown as Record<string, unknown>,
      locked: false,
      source: 'import',
    });
  });

  data.npcs.forEach((npc, i) => {
    nodes.push({
      id: npc.id,
      entityType: 'npc',
      layer: 'npc',
      position: gridPosition(3, i),
      data: npc as unknown as Record<string, unknown>,
      locked: false,
      source: 'import',
    });
  });

  data.narrativeBeats.forEach((beat, i) => {
    nodes.push({
      id: beat.id,
      entityType: 'narrativeBeat',
      layer: 'narrative',
      position: gridPosition(4, i),
      data: beat as unknown as Record<string, unknown>,
      locked: false,
      source: 'import',
    });
  });

  data.quests.forEach((q, i) => {
    nodes.push({
      id: q.id,
      entityType: 'quest',
      layer: 'quest',
      position: gridPosition(5, i),
      data: q as unknown as Record<string, unknown>,
      locked: false,
      source: 'import',
    });
  });

  return nodes;
}

export async function importAdventureData(slug: string): Promise<ImportPayload> {
  const failResult = (errors: string[]): ImportPayload => ({
    result: { ok: false, slug, entityCounts: {}, errors, timestamp: new Date().toISOString() },
    nodes: [],
  });

  try {
    const response = await fetch(`/api/import?slug=${encodeURIComponent(slug)}`);

    if (!response.ok) {
      const err = (await response.json()) as { error: string };
      return failResult([err.error]);
    }

    const raw: unknown = await response.json();
    const parsed = adventureExportSchema.safeParse(raw);

    if (!parsed.success) {
      return failResult([parsed.error.message]);
    }

    const data: AdventureExport = parsed.data;
    const nodes = buildGraphNodes(data);

    const entityCounts: Record<string, number> = {
      worldBible: data.worldBibles.length,
      faction: data.factions.length,
      location: data.locations.length,
      npc: data.npcs.length,
      narrativeBeat: data.narrativeBeats.length,
      quest: data.quests.length,
    };

    return {
      result: { ok: true, slug, entityCounts, errors: [], timestamp: new Date().toISOString() },
      nodes,
    };
  } catch (err) {
    return failResult([String(err)]);
  }
}
