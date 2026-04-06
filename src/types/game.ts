/** All game entity type definitions */

import type { Requirements, Rewards, Rarity, EquipSlot, LootTable } from './common'

// ─── World Concept ───
export interface WorldConcept {
  name: string
  theme: string
  description: string
  setting: string
  tone: string
  keywords: string[]
}

// ─── Game Config ───
export interface GameConfig {
  gameName: string
  version: string
  tickRateMs: number
  autoSaveIntervalSeconds: number
  startingBiomeId: string
  startingStats: Record<string, number>
  startingInventory: { itemId: string; amount: number }[]
  primaryCurrencyId: string
  rebirth: {
    enabled: boolean
    requirements: Requirements
    soulXpFormula: { base: number; perLevel: number }
    bonuses: { stat: string; valuePerRebirth: number; type: 'flat' | 'percent' }[]
    resets: string[]
    persists: string[]
  }
}

// ─── Stats ───
export interface StatDefinition {
  id: string
  name: string
  description: string
  baseValue: number
  icon?: string
  category?: 'combat' | 'resource' | 'social' | 'exploration'
}

// ─── Effects ───
export interface EffectModifier {
  stat: string
  value: number
  type: 'flat' | 'percent' | 'multiplier'
}

export interface EffectDefinition {
  id: string
  name: string
  description: string
  source: 'skill' | 'item' | 'buff' | 'pet' | 'building' | 'rebirth' | 'friendship'
  modifiers: EffectModifier[]
  durationSeconds?: number
  displayCategory: 'passive' | 'buff' | 'debuff'
  icon?: string
}

// ─── Factions ───
export interface FactionDefinition {
  id: string
  name: string
  description: string
  alignment: string
  allies?: string[]
  enemies?: string[]
  bonuses?: { stat: string; value: number; type: 'flat' | 'percent' }[]
}

// ─── Biomes ───
export interface BiomeDefinition {
  id: string
  name: string
  description: string
  connectedBiomes: string[]
  npcs?: string[]
  dungeons?: string[]
  availableActions?: string[]
  requirements?: Requirements
  dominantFaction?: string
  tier?: number
}

// ─── Skills ───
export interface SkillMilestone {
  level: number
  label: string
  unlockedEffects?: string[]
  rewards?: Rewards
}

export interface SkillDefinition {
  id: string
  name: string
  description: string
  icon?: string
  xpCurve: { baseXp: number; exponent: number }
  passiveEffects?: string[]
  milestones: SkillMilestone[]
  requirements?: Requirements
  category?: string
}

// ─── Items ───
export interface ItemDefinition {
  id: string
  name: string
  description: string
  rarity: Rarity
  category: 'material' | 'consumable' | 'equipment' | 'currency' | 'quest' | 'key'
  stackable: boolean
  maxStack?: number
  equipSlot?: EquipSlot
  effects?: string[]
  useEffects?: string[]
  value?: number
  requirements?: Requirements
  icon?: string
}

// ─── Actions ───
export interface ActionDefinition {
  id: string
  name: string
  description: string
  type: 'gather' | 'combat' | 'craft' | 'social' | 'explore'
  durationSeconds: number
  skillXp?: { skillId: string; amount: number }[]
  loot?: LootTable
  requirements?: Requirements
  biomeId?: string
  repeatable: boolean
}

// ─── NPCs ───
export interface DialogueChoice {
  text: string
  nextNodeId?: string
  requirements?: Requirements
  rewards?: Rewards
}

export interface DialogueNode {
  nodeId: string
  text: string
  speaker?: string
  choices?: DialogueChoice[]
  nextNodeId?: string
}

export interface DialogueTree {
  treeId: string
  startNodeId: string
  nodes: DialogueNode[]
  repeatable: boolean
  requirements?: Requirements
}

export interface ShopEntry {
  itemId: string
  price: number
  stock?: number
}

export interface NpcDefinition {
  id: string
  name: string
  description: string
  biomeId: string
  factionId?: string
  friendshipXpPerInteraction: number
  friendshipMilestones: { level: number; description: string; rewards: Rewards }[]
  dialogueTrees: DialogueTree[]
  shop?: ShopEntry[]
  offersQuests?: string[]
  icon?: string
}

// ─── Quests ───
export interface QuestObjective {
  id: string
  description: string
  requirement: Requirements
}

export interface QuestDefinition {
  id: string
  name: string
  description: string
  objectives: QuestObjective[]
  rewards: Rewards
  requirements?: Requirements
  nextQuests?: string[]
  cooldownSeconds?: number
  repeatable?: boolean
}

// ─── Dungeons ───
export interface DungeonFloor {
  floor: number
  name?: string
  durationSeconds: number
  skillChecks?: { skillId: string; threshold: number }[]
  loot: LootTable
  enemyDescription?: string
}

export interface DungeonDefinition {
  id: string
  name: string
  description: string
  biomeId?: string
  floors: DungeonFloor[]
  requirements?: Requirements
  cooldownSeconds?: number
  rewards?: Rewards
}

// ─── Buildings ───
export interface BuildingProduction {
  inputs?: { itemId: string; amount: number }[]
  outputs: { itemId: string; amount: number }[]
  cycleDurationSeconds: number
}

export interface BuildingUpgrade {
  level: number
  cost: { itemId: string; amount: number }[]
  productionBonus?: number
  newEffects?: string[]
}

export interface BuildingDefinition {
  id: string
  name: string
  description: string
  cost: { itemId: string; amount: number }[]
  constructionSeconds: number
  production?: BuildingProduction
  effects?: string[]
  upgrades?: BuildingUpgrade[]
  requirements?: Requirements
  persistsOnRebirth: boolean
}

// ─── Narrative Graphs ───
export type NarrativeNodeType = 'problem' | 'investigation' | 'discovery' | 'choice' | 'consequence' | 'resolution'

export interface NarrativeNodeDef {
  id: string
  type: NarrativeNodeType
  title: string
  text: string
  rewards?: Rewards
}

export interface NarrativeEdge {
  from: string
  to: string
  requirements?: Requirements
  label?: string
}

export interface NarrativeGraphDefinition {
  id: string
  name: string
  description: string
  startNodeId: string
  nodes: NarrativeNodeDef[]
  edges: NarrativeEdge[]
}

// ─── Sprite Prompts ───
export interface SpritePrompt {
  entityId: string
  entityType: string
  prompt: string
  style?: string
  tags?: string[]
}
