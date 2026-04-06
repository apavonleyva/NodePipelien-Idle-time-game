import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { statsPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { StatDefinition } from '@/types/game'

const BASE_STATS: Omit<StatDefinition, 'id'>[] = [
  { name: 'Health', description: 'Total hit points', baseValue: 100, category: 'combat' },
  { name: 'Attack', description: 'Physical damage dealt', baseValue: 10, category: 'combat' },
  { name: 'Defense', description: 'Damage reduction', baseValue: 5, category: 'combat' },
  { name: 'Speed', description: 'Action speed multiplier', baseValue: 1, category: 'combat' },
  { name: 'Luck', description: 'Chance for bonus drops and crits', baseValue: 1, category: 'combat' },
  { name: 'Gather Rate', description: 'Resource gathering speed', baseValue: 1, category: 'resource' },
  { name: 'Craft Speed', description: 'Crafting speed multiplier', baseValue: 1, category: 'resource' },
  { name: 'Charisma', description: 'NPC interaction bonuses', baseValue: 1, category: 'social' },
  { name: 'Exploration', description: 'Discovery and travel bonuses', baseValue: 1, category: 'exploration' },
]

const THEME_STATS: Record<string, Omit<StatDefinition, 'id'>[]> = {
  'dark fantasy': [
    { name: 'Corruption Resistance', description: 'Resistance to dark magic', baseValue: 0, category: 'combat' },
    { name: 'Soul Power', description: 'Strength of magical abilities', baseValue: 0, category: 'combat' },
  ],
  'steampunk frontier': [
    { name: 'Engineering', description: 'Ability to build and repair machines', baseValue: 0, category: 'resource' },
    { name: 'Fuel Efficiency', description: 'Reduced fuel consumption', baseValue: 1, category: 'resource' },
  ],
  'mythic archipelago': [
    { name: 'Seamanship', description: 'Sailing and navigation skill', baseValue: 0, category: 'exploration' },
    { name: 'Divine Favor', description: 'Blessings from the old gods', baseValue: 0, category: 'social' },
  ],
  'post-apocalyptic nature': [
    { name: 'Mutation Resistance', description: 'Resistance to toxic mutations', baseValue: 0, category: 'combat' },
    { name: 'Nature Attunement', description: 'Bond with the wild', baseValue: 0, category: 'exploration' },
  ],
  'crystal caverns': [
    { name: 'Resonance', description: 'Crystal attunement power', baseValue: 0, category: 'resource' },
    { name: 'Light Affinity', description: 'Power in illuminated areas', baseValue: 0, category: 'combat' },
  ],
}

export class StatsNode extends PipelineNode {
  constructor() {
    super({
      id: 'stats',
      name: 'Stats Generator',
      description: 'Generates core and theme-specific character stats',
      inputs: [{ name: 'worldConcept', type: 'WorldConcept', required: true }],
      outputs: [{ name: 'stats', type: 'StatDefinition[]', required: true }],
      dependencies: ['world-concept'],
      enabled: true,
      parallelGroup: 'foundation',
      cacheKey: 'stats',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const stats = await generateWithLLM<StatDefinition[]>({
      request: statsPrompt(context),
      temperature: 0.4,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 5) return null
        return arr.filter(s => typeof s.id === 'string' && (s.id as string).startsWith('stat_')) as unknown as StatDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { stats }
  }

  private templateGenerate(context: PipelineContextData): StatDefinition[] {
    const theme = context.worldConcept?.theme ?? ''
    const toId = (name: string) => `stat_${name.toLowerCase().replace(/\s+/g, '_')}`
    const stats: StatDefinition[] = BASE_STATS.map(s => ({ ...s, id: toId(s.name) }))
    const themeExtras = THEME_STATS[theme] ?? []
    for (const s of themeExtras) stats.push({ ...s, id: toId(s.name) })
    return stats
  }
}
