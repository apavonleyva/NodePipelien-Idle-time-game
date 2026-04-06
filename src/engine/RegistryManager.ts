/**
 * RegistryManager — Central registry for all game content loaded from pipeline output.
 * Provides typed lookups by ID for all entity types.
 */

import type { PipelineContextData } from '@/types/pipeline'
import type {
  StatDefinition, EffectDefinition, FactionDefinition, BiomeDefinition,
  SkillDefinition, ItemDefinition, NpcDefinition, QuestDefinition,
  DungeonDefinition, BuildingDefinition, NarrativeGraphDefinition, GameConfig,
  ActionDefinition,
} from '@/types/game'

export class RegistryManager {
  stats: Map<string, StatDefinition> = new Map()
  effects: Map<string, EffectDefinition> = new Map()
  factions: Map<string, FactionDefinition> = new Map()
  biomes: Map<string, BiomeDefinition> = new Map()
  skills: Map<string, SkillDefinition> = new Map()
  items: Map<string, ItemDefinition> = new Map()
  npcs: Map<string, NpcDefinition> = new Map()
  quests: Map<string, QuestDefinition> = new Map()
  dungeons: Map<string, DungeonDefinition> = new Map()
  buildings: Map<string, BuildingDefinition> = new Map()
  narrativeGraphs: Map<string, NarrativeGraphDefinition> = new Map()
  actions: Map<string, ActionDefinition> = new Map()
  config: GameConfig | null = null

  /** Load all data from pipeline context output */
  loadFromContext(ctx: PipelineContextData): void {
    this.clear()
    for (const s of ctx.stats) this.stats.set(s.id, s)
    for (const e of ctx.effects) this.effects.set(e.id, e)
    for (const f of ctx.factions) this.factions.set(f.id, f)
    for (const b of ctx.biomes) this.biomes.set(b.id, b)
    for (const s of ctx.skills) this.skills.set(s.id, s)
    for (const i of ctx.items) this.items.set(i.id, i)
    for (const n of ctx.npcs) this.npcs.set(n.id, n)
    for (const q of ctx.quests) this.quests.set(q.id, q)
    for (const d of ctx.dungeons) this.dungeons.set(d.id, d)
    for (const b of ctx.buildings) this.buildings.set(b.id, b)
    for (const n of ctx.narrativeGraphs) this.narrativeGraphs.set(n.id, n)
    this.config = ctx.config

    // Generate actions from skills/biomes
    this.generateActions(ctx)
  }

  private generateActions(ctx: PipelineContextData): void {
    // Create gathering actions from skills
    const gatherSkills = ctx.skills.filter(s => s.category === 'gathering')
    const materials = ctx.items.filter(i => i.category === 'material')

    for (const skill of gatherSkills) {
      const relatedItems = materials.slice(0, 3)
      this.actions.set(`act_${skill.id.replace('skill_', '')}`, {
        id: `act_${skill.id.replace('skill_', '')}`,
        name: `${skill.name}`,
        description: `Gather resources using ${skill.name}`,
        type: 'gather',
        durationSeconds: 5,
        skillXp: [{ skillId: skill.id, amount: 10 }],
        loot: {
          guaranteed: relatedItems.length > 0 ? [{ itemId: relatedItems[0].id, amount: 1 }] : [],
          random: {
            rolls: 1,
            entries: relatedItems.map(item => ({
              itemId: item.id, weight: 30, minAmount: 1, maxAmount: 3,
            })),
          },
        },
        repeatable: true,
      })
    }

    // Combat action
    this.actions.set('act_combat', {
      id: 'act_combat',
      name: 'Fight Monsters',
      description: 'Battle creatures in the area',
      type: 'combat',
      durationSeconds: 8,
      skillXp: [{ skillId: 'skill_combat', amount: 15 }],
      loot: {
        guaranteed: [{ itemId: 'item_gold', amount: 5 }],
        random: {
          rolls: 1,
          entries: materials.slice(0, 3).map(item => ({
            itemId: item.id, weight: 20, minAmount: 1, maxAmount: 2,
          })),
        },
      },
      repeatable: true,
    })
  }

  clear(): void {
    this.stats.clear()
    this.effects.clear()
    this.factions.clear()
    this.biomes.clear()
    this.skills.clear()
    this.items.clear()
    this.npcs.clear()
    this.quests.clear()
    this.dungeons.clear()
    this.buildings.clear()
    this.narrativeGraphs.clear()
    this.actions.clear()
    this.config = null
  }

  /** Get entity counts for debugging */
  getCounts(): Record<string, number> {
    return {
      stats: this.stats.size,
      effects: this.effects.size,
      factions: this.factions.size,
      biomes: this.biomes.size,
      skills: this.skills.size,
      items: this.items.size,
      npcs: this.npcs.size,
      quests: this.quests.size,
      dungeons: this.dungeons.size,
      buildings: this.buildings.size,
      narrativeGraphs: this.narrativeGraphs.size,
      actions: this.actions.size,
    }
  }
}
