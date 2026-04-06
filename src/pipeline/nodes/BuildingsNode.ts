import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { buildingsPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { BuildingDefinition } from '@/types/game'

export class BuildingsNode extends PipelineNode {
  constructor() {
    super({
      id: 'buildings',
      name: 'Buildings Generator',
      description: 'Generates constructible buildings with production cycles',
      inputs: [
        { name: 'worldConcept', type: 'WorldConcept', required: true },
        { name: 'items', type: 'ItemDefinition[]', required: true },
        { name: 'effects', type: 'EffectDefinition[]', required: true },
      ],
      outputs: [{ name: 'buildings', type: 'BuildingDefinition[]', required: true }],
      dependencies: ['items', 'effects'],
      enabled: true,
      cacheKey: 'buildings',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const buildings = await generateWithLLM<BuildingDefinition[]>({
      request: buildingsPrompt(context),
      temperature: 0.5,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 3) return null
        return arr.filter(s => typeof s.id === 'string' && (s.id as string).startsWith('bu_')) as unknown as BuildingDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { buildings }
  }

  private templateGenerate(context: PipelineContextData): BuildingDefinition[] {
    const buildingEffects = context.effects.filter(e => e.source === 'building')

    const buildings: BuildingDefinition[] = [
      {
        id: 'bu_lumber_mill',
        name: 'Lumber Mill',
        description: 'Automatically produces wood over time',
        cost: [{ itemId: 'item_wood', amount: 50 }, { itemId: 'item_stone', amount: 20 }],
        constructionSeconds: 120,
        production: {
          outputs: [{ itemId: 'item_wood', amount: 5 }],
          cycleDurationSeconds: 60,
        },
        effects: buildingEffects.length > 0 ? [buildingEffects[0].id] : [],
        upgrades: [
          { level: 2, cost: [{ itemId: 'item_wood', amount: 100 }, { itemId: 'item_iron_ore', amount: 20 }], productionBonus: 50 },
          { level: 3, cost: [{ itemId: 'item_wood', amount: 200 }, { itemId: 'item_iron_ore', amount: 50 }], productionBonus: 100 },
        ],
        persistsOnRebirth: false,
      },
      {
        id: 'bu_mine_shaft',
        name: 'Mine Shaft',
        description: 'Automatically produces stone and ore',
        cost: [{ itemId: 'item_wood', amount: 30 }, { itemId: 'item_stone', amount: 50 }],
        constructionSeconds: 180,
        production: {
          outputs: [{ itemId: 'item_stone', amount: 3 }, { itemId: 'item_iron_ore', amount: 1 }],
          cycleDurationSeconds: 90,
        },
        upgrades: [
          { level: 2, cost: [{ itemId: 'item_stone', amount: 100 }, { itemId: 'item_iron_ore', amount: 30 }], productionBonus: 50 },
        ],
        persistsOnRebirth: false,
      },
      {
        id: 'bu_smithy',
        name: 'Smithy',
        description: 'Crafts iron bars from ore automatically',
        cost: [{ itemId: 'item_stone', amount: 80 }, { itemId: 'item_iron_ore', amount: 40 }],
        constructionSeconds: 300,
        production: {
          inputs: [{ itemId: 'item_iron_ore', amount: 3 }],
          outputs: [{ itemId: 'item_gold', amount: 25 }],
          cycleDurationSeconds: 120,
        },
        requirements: { skills: [{ skillId: 'skill_smithing', level: 5 }] },
        persistsOnRebirth: false,
      },
      {
        id: 'bu_market',
        name: 'Market Stall',
        description: 'Generates gold passively from trading',
        cost: [{ itemId: 'item_wood', amount: 100 }, { itemId: 'item_gold', amount: 200 }],
        constructionSeconds: 240,
        production: {
          outputs: [{ itemId: 'item_gold', amount: 10 }],
          cycleDurationSeconds: 60,
        },
        requirements: { skills: [{ skillId: 'skill_trading', level: 3 }] },
        persistsOnRebirth: false,
      },
      {
        id: 'bu_fishing_dock',
        name: 'Fishing Dock',
        description: 'Automatically catches fish',
        cost: [{ itemId: 'item_wood', amount: 60 }, { itemId: 'item_stone', amount: 15 }],
        constructionSeconds: 150,
        production: {
          outputs: [{ itemId: 'item_raw_fish', amount: 2 }],
          cycleDurationSeconds: 45,
        },
        persistsOnRebirth: false,
      },
      {
        id: 'bu_alchemy_lab',
        name: 'Alchemy Lab',
        description: 'Brews potions automatically from herbs',
        cost: [{ itemId: 'item_stone', amount: 60 }, { itemId: 'item_herb', amount: 30 }],
        constructionSeconds: 360,
        production: {
          inputs: [{ itemId: 'item_herb', amount: 3 }],
          outputs: [{ itemId: 'item_health_potion', amount: 1 }],
          cycleDurationSeconds: 180,
        },
        requirements: { skills: [{ skillId: 'skill_alchemy', level: 5 }] },
        persistsOnRebirth: false,
      },
    ]

    return buildings
  }
}
