/**
 * GameEngine — Core tick loop for the idle RPG.
 *
 * Processes actions, building production, quest completion, skill leveling,
 * effect expiration, and auto-saving on each tick.
 */

import type { PlayerState, WorldState } from '@/types/state'
import type { ActionDefinition } from '@/types/game'
import { RegistryManager } from './RegistryManager'
import { xpForNextLevel } from './XPCalculator'
import { saveGame } from './SaveManager'
import type { LootTable } from '@/types/common'

export interface TickResult {
  actionCompleted: boolean
  itemsGained: { itemId: string; amount: number }[]
  xpGained: { skillId: string; amount: number }[]
  levelUps: { skillId: string; newLevel: number }[]
  buildingProduction: { buildingId: string; items: { itemId: string; amount: number }[] }[]
  questsCompleted: string[]
  effectsExpired: string[]
}

export class GameEngine {
  private intervalId: number | null = null
  private lastTick: number = Date.now()
  private lastSave: number = Date.now()

  constructor(
    private registry: RegistryManager,
    private getState: () => { player: PlayerState; world: WorldState },
    private setState: (updates: { player?: Partial<PlayerState>; world?: Partial<WorldState> }) => void,
  ) {}

  start(): void {
    const tickRate = this.registry.config?.tickRateMs ?? 1000
    this.lastTick = Date.now()
    this.lastSave = Date.now()
    this.intervalId = window.setInterval(() => this.tick(), tickRate)
  }

  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }

  tick(): TickResult {
    const now = Date.now()
    const delta = (now - this.lastTick) / 1000
    this.lastTick = now

    const { player, world } = this.getState()
    const result: TickResult = {
      actionCompleted: false,
      itemsGained: [],
      xpGained: [],
      levelUps: [],
      buildingProduction: [],
      questsCompleted: [],
      effectsExpired: [],
    }

    const playerUpdates: Partial<PlayerState> = {
      playTimeSeconds: player.playTimeSeconds + delta,
    }
    const worldUpdates: Partial<WorldState> = {}

    // Process active action
    if (player.activeAction && now >= player.activeAction.completesAt) {
      const action = this.registry.actions.get(player.activeAction.actionId)
      if (action) {
        const { items, xp, levels } = this.completeAction(action, player)
        result.actionCompleted = true
        result.itemsGained = items
        result.xpGained = xp
        result.levelUps = levels

        const newInventory = { ...player.inventory }
        for (const { itemId, amount } of items) {
          newInventory[itemId] = (newInventory[itemId] ?? 0) + amount
        }
        playerUpdates.inventory = newInventory

        const newSkills = { ...player.skills }
        for (const { skillId, amount } of xp) {
          const skill = this.registry.skills.get(skillId)
          if (!skill) continue
          const current = newSkills[skillId] ?? { level: 1, currentXp: 0 }
          const newXp = current.currentXp + amount
          const xpNeeded = xpForNextLevel(current.level, skill.xpCurve.baseXp, skill.xpCurve.exponent)
          if (newXp >= xpNeeded) {
            const newLevel = current.level + 1
            newSkills[skillId] = { level: newLevel, currentXp: newXp - xpNeeded }
            result.levelUps.push({ skillId, newLevel })
          } else {
            newSkills[skillId] = { level: current.level, currentXp: newXp }
          }
        }
        playerUpdates.skills = newSkills

        // Auto-repeat action
        if (action.repeatable) {
          playerUpdates.activeAction = {
            actionId: action.id,
            startedAt: now,
            completesAt: now + action.durationSeconds * 1000,
          }
        } else {
          playerUpdates.activeAction = null
        }
      }
    }

    // Process building production
    const newBuildings = [...world.buildings]
    let buildingsChanged = false
    for (let i = 0; i < newBuildings.length; i++) {
      const bi = newBuildings[i]
      const def = this.registry.buildings.get(bi.buildingId)
      if (!def?.production) continue

      const elapsed = (now - bi.lastProductionAt) / 1000
      if (elapsed >= def.production.cycleDurationSeconds) {
        // Check inputs
        const inv = playerUpdates.inventory ?? { ...player.inventory }
        let hasInputs = true
        if (def.production.inputs) {
          for (const input of def.production.inputs) {
            if ((inv[input.itemId] ?? 0) < input.amount) {
              hasInputs = false
              break
            }
          }
        }

        if (hasInputs) {
          // Consume inputs
          if (def.production.inputs) {
            for (const input of def.production.inputs) {
              inv[input.itemId] = (inv[input.itemId] ?? 0) - input.amount
            }
          }
          // Produce outputs
          const produced: { itemId: string; amount: number }[] = []
          for (const output of def.production.outputs) {
            inv[output.itemId] = (inv[output.itemId] ?? 0) + output.amount
            produced.push(output)
          }
          playerUpdates.inventory = inv
          result.buildingProduction.push({ buildingId: bi.buildingId, items: produced })

          newBuildings[i] = { ...bi, lastProductionAt: now }
          buildingsChanged = true
        }
      }
    }
    if (buildingsChanged) {
      worldUpdates.buildings = newBuildings
    }

    // Expire effects
    const activeEffects = player.activeEffects.filter(ae => {
      if (ae.expiresAt && ae.expiresAt <= now) {
        result.effectsExpired.push(ae.effectId)
        return false
      }
      return true
    })
    if (result.effectsExpired.length > 0) {
      playerUpdates.activeEffects = activeEffects
    }

    // Auto-save
    const saveInterval = (this.registry.config?.autoSaveIntervalSeconds ?? 30) * 1000
    if (now - this.lastSave >= saveInterval) {
      const finalPlayer = { ...player, ...playerUpdates }
      const finalWorld = { ...world, ...worldUpdates }
      saveGame(finalPlayer, finalWorld)
      this.lastSave = now
    }

    this.setState({ player: playerUpdates, world: Object.keys(worldUpdates).length > 0 ? worldUpdates : undefined })

    return result
  }

  private completeAction(
    action: ActionDefinition,
    player: PlayerState
  ): { items: { itemId: string; amount: number }[]; xp: { skillId: string; amount: number }[]; levels: { skillId: string; newLevel: number }[] } {
    const items = this.rollLoot(action.loot)
    const xp = action.skillXp ?? []
    return { items, xp, levels: [] }
  }

  private rollLoot(loot?: LootTable): { itemId: string; amount: number }[] {
    if (!loot) return []
    const result: { itemId: string; amount: number }[] = []

    if (loot.guaranteed) {
      result.push(...loot.guaranteed)
    }

    if (loot.random) {
      for (let i = 0; i < loot.random.rolls; i++) {
        const totalWeight = loot.random.entries.reduce((sum, e) => sum + e.weight, 0)
        let roll = Math.random() * totalWeight
        for (const entry of loot.random.entries) {
          roll -= entry.weight
          if (roll <= 0) {
            const amount = entry.minAmount + Math.floor(Math.random() * (entry.maxAmount - entry.minAmount + 1))
            result.push({ itemId: entry.itemId, amount })
            break
          }
        }
      }
    }

    return result
  }
}
