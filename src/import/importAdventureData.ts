/**
 * Reads an existing adventureData/<slug>/ folder from the dev-server,
 * validates each JSON file against its Zod schema, and returns a
 * partial PipelineContextData that the store can merge in.
 */

import { type ZodTypeAny } from 'zod'
import type { PipelineContextData } from '@/types/pipeline'
import type { ImportResult, ImportApiResponse, SlugListApiResponse } from '@/export/types'
import {
  WorldBibleFileSchema,
  FactionSchema,
  LocationSchema,
  NpcSchema,
  NarrativeBeatSchema,
  QuestSchema,
} from '@/export/schemas'
import type {
  FactionDefinition,
  BiomeDefinition,
  NpcDefinition,
  NarrativeGraphDefinition,
  QuestDefinition,
} from '@/types/game'

export interface ImportAdventureResult extends ImportResult {
  context?: Partial<PipelineContextData>
}

/** Fetch the list of available adventure slugs from the server */
export async function listAdventureSlugs(): Promise<string[]> {
  const res = await fetch('/api/export/slugs')
  if (!res.ok) return []
  const data = await res.json() as SlugListApiResponse
  return data.slugs ?? []
}

export async function importAdventureData(slug: string): Promise<ImportAdventureResult> {
  const errors: string[] = []
  const entitiesLoaded: Record<string, number> = {}

  // ── 1. Fetch files from server ────────────────────────────────────────────

  let apiResponse: ImportApiResponse

  try {
    const res = await fetch('/api/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
    })

    if (!res.ok) {
      const body = await res.text()
      return {
        success: false,
        errors: [`Server error (${res.status}): ${body}`],
        entitiesLoaded: {},
      }
    }

    apiResponse = await res.json() as ImportApiResponse
  } catch (err) {
    return {
      success: false,
      errors: [`Network error: ${String(err)}`],
      entitiesLoaded: {},
    }
  }

  if (!apiResponse.ok) {
    return {
      success: false,
      errors: [apiResponse.error ?? 'Unknown server error'],
      entitiesLoaded: {},
    }
  }

  const files = apiResponse.files

  // ── 2. Parse world-bible.json ────────────────────────────────────────────

  let prompt = ''
  let worldConcept: PipelineContextData['worldConcept'] = null
  let config: PipelineContextData['config'] = null

  const rawWorldBible = files['world-bible.json']
  if (!rawWorldBible) {
    errors.push('world-bible.json is missing')
  } else {
    const result = WorldBibleFileSchema.safeParse(rawWorldBible)
    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(`world-bible.json: ${issue.path.join('.')}: ${issue.message}`)
      }
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      worldConcept = result.data.worldConcept as any
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      config = result.data.config as any
      prompt = result.data.prompt
      entitiesLoaded['worldConcept'] = 1
    }
  }

  // ── 3. Parse array files ─────────────────────────────────────────────────

  const factions    = parseArray('factions.json',        files, FactionSchema,      errors) as FactionDefinition[]
  const biomes      = parseArray('locations.json',       files, LocationSchema,     errors) as BiomeDefinition[]
  const npcs        = parseArray('npcs.json',            files, NpcSchema,          errors) as NpcDefinition[]
  const narratives  = parseArray('narrative-beats.json', files, NarrativeBeatSchema, errors) as NarrativeGraphDefinition[]
  const quests      = parseArray('quests.json',          files, QuestSchema,        errors) as QuestDefinition[]

  entitiesLoaded['factions']       = factions.length
  entitiesLoaded['locations']      = biomes.length
  entitiesLoaded['npcs']           = npcs.length
  entitiesLoaded['narrativeBeats'] = narratives.length
  entitiesLoaded['quests']         = quests.length

  if (errors.length > 0) {
    return { success: false, errors, entitiesLoaded }
  }

  // ── 4. Build partial context ──────────────────────────────────────────────

  const context: Partial<PipelineContextData> = {
    prompt,
    worldConcept,
    config,
    factions,
    biomes,
    npcs,
    narrativeGraphs: narratives,
    quests,
  }

  return { success: true, errors: [], entitiesLoaded, context }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseArray(
  filename: string,
  files: Record<string, unknown>,
  schema: ZodTypeAny,
  errors: string[],
): unknown[] {
  const raw = files[filename]
  if (raw === undefined) return []

  if (!Array.isArray(raw)) {
    errors.push(`${filename}: expected an array, got ${typeof raw}`)
    return []
  }

  const valid: unknown[] = []
  for (let i = 0; i < raw.length; i++) {
    const result = schema.safeParse(raw[i])
    if (!result.success) {
      for (const issue of result.error.issues) {
        const pathStr = issue.path.map(String).join('.')
        errors.push(`${filename}[${i}]: ${pathStr}: ${issue.message}`)
      }
    } else {
      valid.push(result.data)
    }
  }

  return valid
}
