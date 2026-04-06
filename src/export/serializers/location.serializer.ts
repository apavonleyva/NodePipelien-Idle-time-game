import { LocationSchema } from '@/export/schemas'
import type { SerializerResult } from '@/export/types'
import type { BiomeDefinition } from '@/types/game'

export function serializeLocations(
  biomes: BiomeDefinition[],
): SerializerResult<BiomeDefinition[]> {
  const errors: string[] = []
  const warnings: string[] = []

  if (biomes.length === 0) {
    warnings.push('No locations (biomes) defined — locations.json will be an empty array')
    return { data: [], errors, warnings }
  }

  const seenIds = new Set<string>()
  const validLocations: BiomeDefinition[] = []

  for (let i = 0; i < biomes.length; i++) {
    const biome = biomes[i]
    const result = LocationSchema.safeParse(biome)

    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(`locations[${i}] (${biome.id ?? '?'}): ${issue.path.join('.')}: ${issue.message}`)
      }
      continue
    }

    if (seenIds.has(result.data.id)) {
      errors.push(`Duplicate location id "${result.data.id}" at index ${i}`)
      continue
    }

    seenIds.add(result.data.id)
    validLocations.push(result.data as BiomeDefinition)
  }

  if (errors.length > 0) return { data: null, errors, warnings }
  return { data: validLocations, errors, warnings }
}
