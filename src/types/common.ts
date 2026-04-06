/** Universal Requirements and Rewards — shared across all game entities */

export interface Requirements {
  skills?: { skillId: string; level: number }[]
  quests?: string[]
  friendship?: { npcId: string; level: number }[]
  buildings?: string[]
  resources?: { itemId: string; amount: number }[]
  items?: { itemId: string; amount?: number }[]
  stats?: { stat: string; value: number }[]
  rebirthCount?: number
  pets?: string[]
  dungeons?: string[]
  biomes?: string[]
  allowedBiomes?: string[]
  flags?: string[]
  level?: number
}

export interface Rewards {
  skillXp?: { skillId: string; amount: number }[]
  items?: { itemId: string; amount: number }[]
  effects?: string[]
  unlockQuests?: string[]
  unlockBuildings?: string[]
  unlockNpcs?: string[]
  unlockBiomes?: string[]
  unlockDungeons?: string[]
  pets?: string[]
  flags?: string[]
  statBonuses?: { stat: string; value: number; type: 'flat' | 'percent' }[]
  soulXp?: number
  gold?: number
}

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'

export type EquipSlot = 'head' | 'chest' | 'legs' | 'feet' | 'mainHand' | 'offHand' | 'ring' | 'amulet'

export interface LootTable {
  guaranteed?: { itemId: string; amount: number }[]
  random?: {
    rolls: number
    entries: { itemId: string; weight: number; minAmount: number; maxAmount: number }[]
  }
}
