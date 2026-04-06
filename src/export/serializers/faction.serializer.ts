import { FactionSchema } from '@/export/schemas'
import type { SerializerResult } from '@/export/types'
import type { FactionDefinition } from '@/types/game'

export function serializeFactions(
  factions: FactionDefinition[],
): SerializerResult<FactionDefinition[]> {
  const errors: string[] = []
  const warnings: string[] = []

  if (factions.length === 0) {
    warnings.push('No factions defined — factions.json will be an empty array')
    return { data: [], errors, warnings }
  }

  const seenIds = new Set<string>()
  const validFactions: FactionDefinition[] = []

  for (let i = 0; i < factions.length; i++) {
    const faction = factions[i]
    const result = FactionSchema.safeParse(faction)

    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(`factions[${i}] (${faction.id ?? '?'}): ${issue.path.join('.')}: ${issue.message}`)
      }
      continue
    }

    if (seenIds.has(result.data.id)) {
      errors.push(`Duplicate faction id "${result.data.id}" at index ${i}`)
      continue
    }

    seenIds.add(result.data.id)
    validFactions.push(result.data as FactionDefinition)
  }

  if (errors.length > 0) return { data: null, errors, warnings }
  return { data: validFactions, errors, warnings }
}
