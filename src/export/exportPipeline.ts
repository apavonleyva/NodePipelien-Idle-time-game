/**
 * Main export pipeline — validates all entities, serializes them to JSON,
 * and atomically writes the adventure folder via the dev-server API.
 *
 * Returns ExportResult so callers can surface errors/warnings in UI.
 */

import type { PipelineContextData } from '@/types/pipeline'
import type { ExportResult, ExportOptions, ExportPayload, ExportApiResponse } from './types'
import { serializeWorldBible } from './serializers/worldBible.serializer'
import { serializeFactions } from './serializers/faction.serializer'
import { serializeLocations } from './serializers/location.serializer'
import { serializeNpcs } from './serializers/npc.serializer'
import { serializeNarrativeBeats } from './serializers/narrativeBeat.serializer'
import { serializeQuests } from './serializers/quest.serializer'

/** Derive a URL-safe slug from a string */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 60) || 'unnamed-world'
}

export async function exportPipeline(
  context: PipelineContextData,
  options: ExportOptions,
): Promise<ExportResult> {
  const allErrors: string[] = []
  const allWarnings: string[] = []

  // ── 1. Run all serializers ────────────────────────────────────────────────

  const worldBibleResult = serializeWorldBible(context.worldConcept, context.config, context.prompt)
  const factionsResult   = serializeFactions(context.factions)
  const locationsResult  = serializeLocations(context.biomes)
  const npcsResult       = serializeNpcs(context.npcs)
  const beatsResult      = serializeNarrativeBeats(context.narrativeGraphs)
  const questsResult     = serializeQuests(context.quests)

  const results = [
    worldBibleResult, factionsResult, locationsResult,
    npcsResult, beatsResult, questsResult,
  ]

  for (const r of results) {
    allErrors.push(...r.errors)
    allWarnings.push(...r.warnings)
  }

  // ── 2. Gate on zero errors ────────────────────────────────────────────────

  if (allErrors.length > 0) {
    return {
      success: false,
      errors: allErrors,
      warnings: allWarnings,
      outputPath: '',
      fileCount: 0,
    }
  }

  // ── 3. Build file map (filename → JSON string) ────────────────────────────

  const files: Record<string, string> = {
    'world-bible.json':      JSON.stringify(worldBibleResult.data, null, 2),
    'factions.json':         JSON.stringify(factionsResult.data, null, 2),
    'locations.json':        JSON.stringify(locationsResult.data, null, 2),
    'npcs.json':             JSON.stringify(npcsResult.data, null, 2),
    'narrative-beats.json':  JSON.stringify(beatsResult.data, null, 2),
    'quests.json':           JSON.stringify(questsResult.data, null, 2),
  }

  // ── 4. Atomic write via dev-server API ────────────────────────────────────

  const payload: ExportPayload = {
    slug: options.worldSlug,
    files,
  }

  let apiResponse: ExportApiResponse

  try {
    const res = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const body = await res.text()
      return {
        success: false,
        errors: [`Server error (${res.status}): ${body}`],
        warnings: allWarnings,
        outputPath: '',
        fileCount: 0,
      }
    }

    apiResponse = await res.json() as ExportApiResponse
  } catch (err) {
    return {
      success: false,
      errors: [`Network error: ${String(err)}`],
      warnings: allWarnings,
      outputPath: '',
      fileCount: 0,
    }
  }

  if (!apiResponse.ok) {
    return {
      success: false,
      errors: [apiResponse.error ?? 'Unknown server error'],
      warnings: allWarnings,
      outputPath: '',
      fileCount: 0,
    }
  }

  return {
    success: true,
    errors: [],
    warnings: allWarnings,
    outputPath: apiResponse.path,
    fileCount: apiResponse.fileCount,
  }
}
