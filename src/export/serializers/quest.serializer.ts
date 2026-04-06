import { QuestSchema } from '@/export/schemas'
import type { SerializerResult } from '@/export/types'
import type { QuestDefinition } from '@/types/game'

export function serializeQuests(
  quests: QuestDefinition[],
): SerializerResult<QuestDefinition[]> {
  const errors: string[] = []
  const warnings: string[] = []

  if (quests.length === 0) {
    warnings.push('No quests defined — quests.json will be an empty array')
    return { data: [], errors, warnings }
  }

  const seenIds = new Set<string>()
  const validQuests: QuestDefinition[] = []

  for (let i = 0; i < quests.length; i++) {
    const quest = quests[i]
    const result = QuestSchema.safeParse(quest)

    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(`quests[${i}] (${quest.id ?? '?'}): ${issue.path.join('.')}: ${issue.message}`)
      }
      continue
    }

    if (seenIds.has(result.data.id)) {
      errors.push(`Duplicate quest id "${result.data.id}" at index ${i}`)
      continue
    }

    seenIds.add(result.data.id)
    validQuests.push(result.data as QuestDefinition)
  }

  if (errors.length > 0) return { data: null, errors, warnings }
  return { data: validQuests, errors, warnings }
}
