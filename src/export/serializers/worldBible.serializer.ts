import { WorldConceptSchema, GameConfigSchema } from '@/export/schemas'
import type { SerializerResult, WorldBibleFile } from '@/export/types'
import type { WorldConcept, GameConfig } from '@/types/game'

export function serializeWorldBible(
  worldConcept: WorldConcept | null,
  config: GameConfig | null,
  prompt: string,
): SerializerResult<WorldBibleFile> {
  const errors: string[] = []
  const warnings: string[] = []

  if (!worldConcept) {
    errors.push('World concept is missing — run the pipeline first')
    return { data: null, errors, warnings }
  }

  const conceptResult = WorldConceptSchema.safeParse(worldConcept)
  if (!conceptResult.success) {
    for (const issue of conceptResult.error.issues) {
      errors.push(`WorldConcept.${issue.path.join('.')}: ${issue.message}`)
    }
  }

  if (config) {
    const configResult = GameConfigSchema.safeParse(config)
    if (!configResult.success) {
      for (const issue of configResult.error.issues) {
        warnings.push(`GameConfig.${issue.path.join('.')}: ${issue.message}`)
      }
    }
  } else {
    warnings.push('GameConfig is null — world will export without config')
  }

  if (errors.length > 0) return { data: null, errors, warnings }

  const data: WorldBibleFile = {
    schemaVersion: '1.0',
    createdAt: Date.now(),
    prompt,
    worldConcept,
    config,
  }

  return { data, errors, warnings }
}
