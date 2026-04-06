/**
 * PipelineContext — Shared mutable context that nodes read from and write to.
 * Acts as the data bus connecting all pipeline nodes.
 */

import type { PipelineContextData } from '@/types/pipeline'

export function createEmptyContext(prompt: string = ''): PipelineContextData {
  return {
    prompt,
    worldConcept: null,
    stats: [],
    effects: [],
    factions: [],
    biomes: [],
    skills: [],
    items: [],
    npcs: [],
    quests: [],
    dungeons: [],
    buildings: [],
    narrativeGraphs: [],
    spritePrompts: [],
    config: null,
  }
}

export function mergeContextUpdate(
  context: PipelineContextData,
  update: Partial<PipelineContextData>
): PipelineContextData {
  const merged = { ...context }
  for (const [key, value] of Object.entries(update)) {
    if (value !== undefined && value !== null) {
      (merged as Record<string, unknown>)[key] = value
    }
  }
  return merged
}

export function snapshotContext(context: PipelineContextData): string {
  return JSON.stringify(context)
}

export function restoreContext(snapshot: string): PipelineContextData {
  return JSON.parse(snapshot)
}
