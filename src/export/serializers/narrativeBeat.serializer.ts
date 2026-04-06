import { NarrativeBeatSchema } from '@/export/schemas'
import type { SerializerResult } from '@/export/types'
import type { NarrativeGraphDefinition } from '@/types/game'

export function serializeNarrativeBeats(
  narrativeGraphs: NarrativeGraphDefinition[],
): SerializerResult<NarrativeGraphDefinition[]> {
  const errors: string[] = []
  const warnings: string[] = []

  if (narrativeGraphs.length === 0) {
    warnings.push('No narrative beats defined — narrative-beats.json will be an empty array')
    return { data: [], errors, warnings }
  }

  const seenIds = new Set<string>()
  const validBeats: NarrativeGraphDefinition[] = []

  for (let i = 0; i < narrativeGraphs.length; i++) {
    const beat = narrativeGraphs[i]
    const result = NarrativeBeatSchema.safeParse(beat)

    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(`narrative-beats[${i}] (${beat.id ?? '?'}): ${issue.path.join('.')}: ${issue.message}`)
      }
      continue
    }

    if (seenIds.has(result.data.id)) {
      errors.push(`Duplicate narrative beat id "${result.data.id}" at index ${i}`)
      continue
    }

    // Check that startNodeId exists in the nodes array
    const nodeIds = new Set(result.data.nodes.map(n => n.id))
    if (!nodeIds.has(result.data.startNodeId)) {
      warnings.push(`narrative-beats[${i}] (${result.data.id}): startNodeId "${result.data.startNodeId}" not found in nodes`)
    }

    // Check for dangling edge references
    for (const edge of result.data.edges) {
      if (!nodeIds.has(edge.from)) {
        warnings.push(`narrative-beats[${i}] (${result.data.id}): edge.from "${edge.from}" references unknown node`)
      }
      if (!nodeIds.has(edge.to)) {
        warnings.push(`narrative-beats[${i}] (${result.data.id}): edge.to "${edge.to}" references unknown node`)
      }
    }

    seenIds.add(result.data.id)
    validBeats.push(result.data as NarrativeGraphDefinition)
  }

  if (errors.length > 0) return { data: null, errors, warnings }
  return { data: validBeats, errors, warnings }
}
