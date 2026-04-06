/**
 * RequirementsChecker — Universal prerequisite validation.
 * Checks a Requirements object against current player and world state.
 */

import type { Requirements } from '@/types/common'
import type { PlayerState, WorldState } from '@/types/state'

export interface CheckResult {
  met: boolean
  unmet: string[]
}

export function checkRequirements(
  req: Requirements | undefined,
  player: PlayerState,
  world: WorldState
): CheckResult {
  if (!req) return { met: true, unmet: [] }

  const unmet: string[] = []

  if (req.level && player.level < req.level) {
    unmet.push(`Level ${req.level} required (current: ${player.level})`)
  }

  if (req.skills) {
    for (const { skillId, level } of req.skills) {
      const current = player.skills[skillId]?.level ?? 0
      if (current < level) {
        unmet.push(`${skillId} level ${level} required (current: ${current})`)
      }
    }
  }

  if (req.quests) {
    for (const questId of req.quests) {
      if (!player.completedQuestIds.includes(questId)) {
        unmet.push(`Quest "${questId}" must be completed`)
      }
    }
  }

  if (req.resources) {
    for (const { itemId, amount } of req.resources) {
      const have = player.inventory[itemId] ?? 0
      if (have < amount) {
        unmet.push(`Need ${amount} ${itemId} (have: ${have})`)
      }
    }
  }

  if (req.items) {
    for (const { itemId, amount } of req.items) {
      const have = player.inventory[itemId] ?? 0
      if (have < (amount ?? 1)) {
        unmet.push(`Need ${itemId}`)
      }
    }
  }

  if (req.stats) {
    for (const { stat, value } of req.stats) {
      if ((player.stats[stat] ?? 0) < value) {
        unmet.push(`${stat} must be at least ${value}`)
      }
    }
  }

  if (req.buildings) {
    for (const buildingId of req.buildings) {
      if (!world.buildings.some(b => b.buildingId === buildingId)) {
        unmet.push(`Building "${buildingId}" required`)
      }
    }
  }

  if (req.biomes) {
    for (const biomeId of req.biomes) {
      if (!world.unlockedBiomeIds.includes(biomeId)) {
        unmet.push(`Biome "${biomeId}" must be unlocked`)
      }
    }
  }

  if (req.dungeons) {
    for (const dungeonId of req.dungeons) {
      if (!world.clearedDungeonIds.includes(dungeonId)) {
        unmet.push(`Dungeon "${dungeonId}" must be cleared`)
      }
    }
  }

  if (req.friendship) {
    for (const { npcId, level } of req.friendship) {
      const current = world.npcFriendships[npcId]?.level ?? 0
      if (current < level) {
        unmet.push(`${npcId} friendship level ${level} required (current: ${current})`)
      }
    }
  }

  if (req.flags) {
    for (const flag of req.flags) {
      if (!player.flags[flag] && !world.persistentFlags[flag]) {
        unmet.push(`Flag "${flag}" required`)
      }
    }
  }

  if (req.rebirthCount && world.rebirthCount < req.rebirthCount) {
    unmet.push(`${req.rebirthCount} rebirths required (current: ${world.rebirthCount})`)
  }

  return { met: unmet.length === 0, unmet }
}
