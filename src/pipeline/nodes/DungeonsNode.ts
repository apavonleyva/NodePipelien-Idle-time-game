import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { dungeonsPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { DungeonDefinition } from '@/types/game'

const DUNGEON_TEMPLATES: Record<string, { name: string; desc: string; floors: number }[]> = {
  'dark fantasy': [
    { name: 'The Rotting Crypt', desc: 'An ancient burial ground tainted by corruption', floors: 5 },
    { name: 'Veilshadow Depths', desc: 'A network of tunnels beneath the blighted moor', floors: 8 },
    { name: 'The Shattered Sanctum', desc: 'The inner chambers of the Sunken Cathedral', floors: 12 },
  ],
  default: [
    { name: 'The First Dungeon', desc: 'A cave system hiding bandits and treasure', floors: 5 },
    { name: 'The Deep Mines', desc: 'Abandoned mines now home to dangerous creatures', floors: 8 },
    { name: 'The Ancient Vault', desc: 'A sealed chamber from a lost civilization', floors: 12 },
  ],
}

export class DungeonsNode extends PipelineNode {
  constructor() {
    super({
      id: 'dungeons',
      name: 'Dungeons Generator',
      description: 'Generates multi-floor dungeons with loot tables and skill checks',
      inputs: [
        { name: 'worldConcept', type: 'WorldConcept', required: true },
        { name: 'biomes', type: 'BiomeDefinition[]', required: true },
        { name: 'items', type: 'ItemDefinition[]', required: true },
        { name: 'skills', type: 'SkillDefinition[]', required: true },
      ],
      outputs: [{ name: 'dungeons', type: 'DungeonDefinition[]', required: true }],
      dependencies: ['biomes', 'items'],
      enabled: true,
      cacheKey: 'dungeons',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const dungeons = await generateWithLLM<DungeonDefinition[]>({
      request: dungeonsPrompt(context),
      temperature: 0.6,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 2) return null
        return arr.filter(s => typeof s.id === 'string' && (s.id as string).startsWith('dun_')) as unknown as DungeonDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { dungeons }
  }

  private templateGenerate(context: PipelineContextData): DungeonDefinition[] {
    const theme = context.worldConcept?.theme ?? ''
    const templates = DUNGEON_TEMPLATES[theme] ?? DUNGEON_TEMPLATES['default']
    const biomes = context.biomes
    const lootItems = context.items.filter(i => i.category === 'material' || i.category === 'equipment')

    const dungeons: DungeonDefinition[] = templates.map((t, di) => {
      const id = di === 0 ? 'dun_first_dungeon' : `dun_${t.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '')}`

      const floors = Array.from({ length: t.floors }, (_, fi) => {
        const tier = Math.floor(fi / 3)
        const rarityMap: Record<string, number> = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }
        const tierItems = lootItems.filter(item => {
          const rarityTier = rarityMap[item.rarity] ?? 0
          return rarityTier <= tier + 1
        })

        return {
          floor: fi + 1,
          name: `Floor ${fi + 1}`,
          durationSeconds: 30 + fi * 15,
          skillChecks: fi > 0 ? [{ skillId: 'skill_combat', threshold: 3 + fi * 2 }] : undefined,
          loot: {
            guaranteed: fi === t.floors - 1 ? [{ itemId: 'item_gold', amount: 200 * (di + 1) }] : [{ itemId: 'item_gold', amount: 20 * (fi + 1) }],
            random: {
              rolls: 1 + Math.floor(fi / 2),
              entries: tierItems.slice(0, 5).map(item => ({
                itemId: item.id,
                weight: item.rarity === 'common' ? 50 : item.rarity === 'uncommon' ? 30 : 15,
                minAmount: 1,
                maxAmount: item.stackable ? 3 + fi : 1,
              })),
            },
          },
          enemyDescription: `Level ${fi + 1} creatures`,
        }
      })

      return {
        id,
        name: t.name,
        description: t.desc,
        biomeId: biomes[Math.min(di + 1, biomes.length - 1)]?.id,
        floors,
        requirements: di > 0 ? { skills: [{ skillId: 'skill_combat', level: 5 + di * 5 }] } : undefined,
        cooldownSeconds: 1800 * (di + 1),
        rewards: { gold: 500 * (di + 1) },
      }
    })

    return dungeons
  }
}
