import { PipelineNode } from '../PipelineNode'
import type { PipelineContextData } from '@/types/pipeline'
import type { GameConfig } from '@/types/game'

export class ConfigNode extends PipelineNode {
  constructor() {
    super({
      id: 'config',
      name: 'Config Generator',
      description: 'Generates the game configuration from all pipeline outputs',
      inputs: [
        { name: 'worldConcept', type: 'WorldConcept', required: true },
        { name: 'stats', type: 'StatDefinition[]', required: true },
        { name: 'biomes', type: 'BiomeDefinition[]', required: true },
        { name: 'items', type: 'ItemDefinition[]', required: true },
      ],
      outputs: [{ name: 'config', type: 'GameConfig', required: true }],
      dependencies: ['biomes', 'items', 'stats'],
      enabled: true,
      cacheKey: 'config',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const concept = context.worldConcept!
    const stats = context.stats
    const biomes = context.biomes

    const startingStats: Record<string, number> = {}
    for (const stat of stats) {
      startingStats[stat.id] = stat.baseValue
    }

    const config: GameConfig = {
      gameName: concept.name,
      version: '0.1.0',
      tickRateMs: 1000,
      autoSaveIntervalSeconds: 30,
      startingBiomeId: biomes[0]?.id ?? 'bi_start',
      startingStats,
      startingInventory: [
        { itemId: 'item_gold', amount: 50 },
        { itemId: 'item_wood', amount: 10 },
      ],
      primaryCurrencyId: 'item_gold',
      rebirth: {
        enabled: true,
        requirements: { level: 50 },
        soulXpFormula: { base: 100, perLevel: 10 },
        bonuses: [
          { stat: 'stat_speed', valuePerRebirth: 5, type: 'percent' },
          { stat: 'stat_luck', valuePerRebirth: 2, type: 'flat' },
        ],
        resets: ['skills', 'inventory', 'quests', 'dungeons'],
        persists: ['buildings', 'npcs', 'pets', 'flags'],
      },
    }

    return { config }
  }
}
