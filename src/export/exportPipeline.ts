/**
 * Phase 8 — Export pipeline.
 * Runs all serializers against the current graph nodes, then POSTs to /api/export.
 */

import type { GraphNode } from '@/types/nodeTypes';
import type { ExportOptions, ExportResult } from '@/export/types';
import { serializeWorldBibles } from '@/export/serializers/worldBible.serializer';
import { serializeFactions } from '@/export/serializers/faction.serializer';
import { serializeLocations } from '@/export/serializers/location.serializer';
import { serializeNpcs } from '@/export/serializers/npc.serializer';
import { serializeNarrativeBeats } from '@/export/serializers/narrativeBeat.serializer';
import { serializeQuests } from '@/export/serializers/quest.serializer';

export async function exportAdventure(
  nodes: GraphNode[],
  options: ExportOptions,
): Promise<ExportResult> {
  const wb = serializeWorldBibles(nodes);
  const factions = serializeFactions(nodes);
  const locations = serializeLocations(nodes);
  const npcs = serializeNpcs(nodes);
  const beats = serializeNarrativeBeats(nodes);
  const quests = serializeQuests(nodes);

  const allErrors = [
    ...wb.errors,
    ...factions.errors,
    ...locations.errors,
    ...npcs.errors,
    ...beats.errors,
    ...quests.errors,
  ];

  const entityCounts: Record<string, number> = {
    worldBible: wb.count,
    faction: factions.count,
    location: locations.count,
    npc: npcs.count,
    narrativeBeat: beats.count,
    quest: quests.count,
  };

  const payload = {
    slug: options.adventureSlug,
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    worldBibles: wb.data,
    factions: factions.data,
    locations: locations.data,
    npcs: npcs.data,
    narrativeBeats: beats.data,
    quests: quests.data,
  };

  try {
    const response = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const err = (await response.json()) as { error: string };
      return {
        ok: false,
        slug: options.adventureSlug,
        entityCounts,
        errors: [...allErrors, err.error],
        timestamp: new Date().toISOString(),
      };
    }

    return {
      ok: true,
      slug: options.adventureSlug,
      entityCounts,
      errors: allErrors,
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      slug: options.adventureSlug,
      entityCounts,
      errors: [...allErrors, String(err)],
      timestamp: new Date().toISOString(),
    };
  }
}
