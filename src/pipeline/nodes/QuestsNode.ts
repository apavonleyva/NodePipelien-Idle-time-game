import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { questsPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { QuestDefinition } from '@/types/game'

export class QuestsNode extends PipelineNode {
  constructor() {
    super({
      id: 'quests',
      name: 'Quests Generator',
      description: 'Generates quests with objectives, chains, and rewards',
      inputs: [
        { name: 'worldConcept', type: 'WorldConcept', required: true },
        { name: 'npcs', type: 'NpcDefinition[]', required: true },
        { name: 'biomes', type: 'BiomeDefinition[]', required: true },
        { name: 'items', type: 'ItemDefinition[]', required: true },
        { name: 'skills', type: 'SkillDefinition[]', required: true },
      ],
      outputs: [{ name: 'quests', type: 'QuestDefinition[]', required: true }],
      dependencies: ['npcs'],
      enabled: true,
      cacheKey: 'quests',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const quests = await generateWithLLM<QuestDefinition[]>({
      request: questsPrompt(context),
      temperature: 0.5,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 5) return null
        return arr.filter(s => typeof s.id === 'string' && (s.id as string).startsWith('quest_')) as unknown as QuestDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { quests }
  }

  private templateGenerate(context: PipelineContextData): QuestDefinition[] {
    const biomes = context.biomes
    const skills = context.skills
    const items = context.items.filter(i => i.category === 'material')
    const quests: QuestDefinition[] = []

    // Tutorial quest chain
    quests.push({
      id: 'quest_first_steps',
      name: 'First Steps',
      description: 'Learn the basics of survival in this world.',
      objectives: [
        { id: 'obj_gather_wood', description: 'Gather 5 Wood', requirement: { resources: [{ itemId: 'item_wood', amount: 5 }] } },
        { id: 'obj_gather_stone', description: 'Gather 3 Stone', requirement: { resources: [{ itemId: 'item_stone', amount: 3 }] } },
      ],
      rewards: { gold: 50, skillXp: [{ skillId: 'skill_woodcutting', amount: 25 }] },
      nextQuests: ['quest_armed_and_ready'],
    })

    quests.push({
      id: 'quest_armed_and_ready',
      name: 'Armed and Ready',
      description: 'Equip yourself for the dangers ahead.',
      requirements: { quests: ['quest_first_steps'] },
      objectives: [
        { id: 'obj_mine_iron', description: 'Mine 10 Iron Ore', requirement: { resources: [{ itemId: 'item_iron_ore', amount: 10 }] } },
        { id: 'obj_combat_5', description: 'Reach Combat level 5', requirement: { skills: [{ skillId: 'skill_combat', level: 5 }] } },
      ],
      rewards: { gold: 150, items: [{ itemId: 'item_iron_sword', amount: 1 }], unlockBiomes: [biomes.length > 1 ? biomes[1].id : biomes[0].id] },
      nextQuests: ['quest_explore_beyond'],
    })

    quests.push({
      id: 'quest_explore_beyond',
      name: 'Explore Beyond',
      description: 'Venture into new territory and discover what awaits.',
      requirements: { quests: ['quest_armed_and_ready'] },
      objectives: [
        { id: 'obj_visit_biome2', description: `Visit ${biomes.length > 1 ? biomes[1].name : 'the next area'}`, requirement: { biomes: [biomes.length > 1 ? biomes[1].id : biomes[0].id] } },
        { id: 'obj_combat_10', description: 'Reach Combat level 10', requirement: { skills: [{ skillId: 'skill_combat', level: 10 }] } },
      ],
      rewards: { gold: 300, unlockDungeons: ['dun_first_dungeon'] },
    })

    // Per-biome exploration quests
    for (let i = 1; i < biomes.length; i++) {
      const biome = biomes[i]
      quests.push({
        id: `quest_explore_${biome.id.replace('bi_', '')}`,
        name: `Secrets of ${biome.name}`,
        description: `Uncover the mysteries hidden within ${biome.name}.`,
        requirements: { biomes: [biome.id] },
        objectives: [
          { id: `obj_gather_${i}`, description: `Gather resources in ${biome.name}`, requirement: { resources: items.length > i ? [{ itemId: items[i].id, amount: 10 }] : [{ itemId: 'item_wood', amount: 20 }] } },
        ],
        rewards: { gold: 100 * (i + 1), skillXp: skills.length > 0 ? [{ skillId: skills[0].id, amount: 50 * i }] : [] },
      })
    }

    // Repeatable daily quests
    quests.push({
      id: 'quest_daily_gather',
      name: 'Daily Gathering',
      description: 'Gather materials to support the settlement.',
      repeatable: true,
      cooldownSeconds: 3600,
      objectives: [
        { id: 'obj_daily_wood', description: 'Gather 20 Wood', requirement: { resources: [{ itemId: 'item_wood', amount: 20 }] } },
      ],
      rewards: { gold: 75, skillXp: [{ skillId: 'skill_woodcutting', amount: 30 }] },
    })

    quests.push({
      id: 'quest_daily_combat',
      name: 'Daily Training',
      description: 'Keep your combat skills sharp.',
      repeatable: true,
      cooldownSeconds: 3600,
      objectives: [
        { id: 'obj_daily_fight', description: 'Defeat enemies', requirement: { skills: [{ skillId: 'skill_combat', level: 3 }] } },
      ],
      rewards: { gold: 100, skillXp: [{ skillId: 'skill_combat', amount: 40 }] },
    })

    return quests
  }
}
