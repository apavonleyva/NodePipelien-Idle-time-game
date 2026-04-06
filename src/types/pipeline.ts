/** Core pipeline type definitions */

import type {
  WorldConcept, StatDefinition, EffectDefinition, FactionDefinition,
  BiomeDefinition, SkillDefinition, ItemDefinition, NpcDefinition,
  QuestDefinition, DungeonDefinition, BuildingDefinition,
  NarrativeGraphDefinition, SpritePrompt, GameConfig,
} from './game'

export type NodeStatus = 'idle' | 'running' | 'completed' | 'failed' | 'skipped' | 'cached'

export interface NodePort {
  name: string
  type: string
  description?: string
  required?: boolean
}

export interface NodeDefinition {
  id: string
  name: string
  description: string
  inputs: NodePort[]
  outputs: NodePort[]
  dependencies: string[]
  enabled: boolean
  /** Nodes in the same group can run in parallel */
  parallelGroup?: string
  /** Cache key — if set, results are cached and reused */
  cacheKey?: string
}

export interface NodeResult {
  nodeId: string
  status: NodeStatus
  outputs: Record<string, unknown>
  duration: number
  error?: string
  debugLog: string[]
  validationErrors: string[]
  timestamp: number
}

export interface PipelineState {
  nodes: NodeDefinition[]
  results: Record<string, NodeResult>
  context: PipelineContextData
  status: 'idle' | 'running' | 'completed' | 'failed'
  currentNodeId?: string
  startTime?: number
  endTime?: number
}

export interface PipelineContextData {
  /** User-provided generation prompt/theme */
  prompt: string
  worldConcept: WorldConcept | null
  stats: StatDefinition[]
  effects: EffectDefinition[]
  factions: FactionDefinition[]
  biomes: BiomeDefinition[]
  skills: SkillDefinition[]
  items: ItemDefinition[]
  npcs: NpcDefinition[]
  quests: QuestDefinition[]
  dungeons: DungeonDefinition[]
  buildings: BuildingDefinition[]
  narrativeGraphs: NarrativeGraphDefinition[]
  spritePrompts: SpritePrompt[]
  config: GameConfig | null
}

// Re-export game types for convenience
export type {
  WorldConcept, StatDefinition, EffectDefinition, FactionDefinition,
  BiomeDefinition, SkillDefinition, ItemDefinition, NpcDefinition,
  QuestDefinition, DungeonDefinition, BuildingDefinition,
  NarrativeGraphDefinition, SpritePrompt, GameConfig,
} from './game'

export interface PipelineRunOptions {
  /** Only run these specific nodes (and their dependencies) */
  targetNodes?: string[]
  /** Skip cache and regenerate */
  bustCache?: boolean
  /** Called when a node starts */
  onNodeStart?: (nodeId: string) => void
  /** Called when a node completes */
  onNodeComplete?: (result: NodeResult) => void
  /** Called when a node fails */
  onNodeError?: (nodeId: string, error: Error) => void
}

export interface CacheEntry {
  nodeId: string
  cacheKey: string
  result: NodeResult
  contextSnapshot: string
  createdAt: number
}
