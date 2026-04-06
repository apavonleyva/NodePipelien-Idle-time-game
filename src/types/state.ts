/** Player and World runtime state */

import type { EquipSlot } from './common'

export interface ActiveEffect {
  effectId: string
  source: string
  appliedAt: number
  expiresAt?: number
}

export interface ActiveAction {
  actionId: string
  startedAt: number
  completesAt: number
}

export interface SkillProgress {
  level: number
  currentXp: number
}

export interface DungeonProgress {
  dungeonId: string
  currentFloor: number
  startedAt: number
  floorStartedAt: number
}

export interface QuestProgress {
  questId: string
  objectiveStatus: Record<string, boolean>
  startedAt: number
}

export interface NpcFriendship {
  npcId: string
  level: number
  currentXp: number
  completedTreeIds: string[]
}

export interface BuildingInstance {
  buildingId: string
  level: number
  constructedAt: number
  lastProductionAt: number
}

export interface PlayerState {
  name: string
  level: number
  stats: Record<string, number>
  skills: Record<string, SkillProgress>
  inventory: Record<string, number>
  equipment: Partial<Record<EquipSlot, string>>
  activeEffects: ActiveEffect[]
  activeAction: ActiveAction | null
  dungeonProgress: DungeonProgress | null
  activeQuestIds: string[]
  completedQuestIds: string[]
  questProgress: Record<string, QuestProgress>
  questCooldowns: Record<string, number>
  flags: Record<string, boolean>
  playTimeSeconds: number
  lastSavedAt: number
}

export interface WorldState {
  currentBiomeId: string
  rebirthCount: number
  soulXp: number
  buildings: BuildingInstance[]
  npcFriendships: Record<string, NpcFriendship>
  unlockedBiomeIds: string[]
  ownedPetIds: string[]
  clearedDungeonIds: string[]
  dungeonCooldowns: Record<string, number>
  persistentFlags: Record<string, boolean>
  factionReputation: Record<string, number>
}

export interface SaveData {
  version: string
  savedAt: number
  player: PlayerState
  world: WorldState
}
