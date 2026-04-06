import { NpcSchema } from '@/export/schemas'
import type { SerializerResult } from '@/export/types'
import type { NpcDefinition } from '@/types/game'

export function serializeNpcs(
  npcs: NpcDefinition[],
): SerializerResult<NpcDefinition[]> {
  const errors: string[] = []
  const warnings: string[] = []

  if (npcs.length === 0) {
    warnings.push('No NPCs defined — npcs.json will be an empty array')
    return { data: [], errors, warnings }
  }

  const seenIds = new Set<string>()
  const validNpcs: NpcDefinition[] = []

  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i]
    const result = NpcSchema.safeParse(npc)

    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(`npcs[${i}] (${npc.id ?? '?'}): ${issue.path.join('.')}: ${issue.message}`)
      }
      continue
    }

    if (seenIds.has(result.data.id)) {
      errors.push(`Duplicate NPC id "${result.data.id}" at index ${i}`)
      continue
    }

    seenIds.add(result.data.id)
    validNpcs.push(result.data as NpcDefinition)
  }

  if (errors.length > 0) return { data: null, errors, warnings }
  return { data: validNpcs, errors, warnings }
}
