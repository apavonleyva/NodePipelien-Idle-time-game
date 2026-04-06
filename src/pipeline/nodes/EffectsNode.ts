import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { effectsPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { EffectDefinition } from '@/types/game'

export class EffectsNode extends PipelineNode {
  constructor() {
    super({
      id: 'effects',
      name: 'Effects Generator',
      description: 'Generates status effects and stat modifiers',
      inputs: [
        { name: 'stats', type: 'StatDefinition[]', required: true },
        { name: 'worldConcept', type: 'WorldConcept', required: true },
      ],
      outputs: [{ name: 'effects', type: 'EffectDefinition[]', required: true }],
      dependencies: ['stats'],
      enabled: true,
      parallelGroup: 'foundation',
      cacheKey: 'effects',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const effects = await generateWithLLM<EffectDefinition[]>({
      request: effectsPrompt(context),
      temperature: 0.5,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 5) return null
        return arr.filter(e => typeof e.id === 'string' && (e.id as string).startsWith('ef_')) as unknown as EffectDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { effects }
  }

  private templateGenerate(context: PipelineContextData): EffectDefinition[] {
    const stats = context.stats
    const combatStats = stats.filter(s => s.category === 'combat')
    const resourceStats = stats.filter(s => s.category === 'resource')
    const effects: EffectDefinition[] = []

    for (const stat of combatStats) {
      effects.push({
        id: `ef_skill_${stat.id.replace('stat_', '')}_boost`, name: `${stat.name} Training`,
        description: `Passive bonus to ${stat.name} from skill training`, source: 'skill',
        modifiers: [{ stat: stat.id, value: 2, type: 'flat' }], displayCategory: 'passive',
      })
    }
    for (const stat of combatStats.slice(0, 3)) {
      effects.push({
        id: `ef_equip_${stat.id.replace('stat_', '')}`, name: `${stat.name} Gear`,
        description: `Equipment bonus to ${stat.name}`, source: 'item',
        modifiers: [{ stat: stat.id, value: 5, type: 'flat' }], displayCategory: 'passive',
      })
    }
    effects.push({ id: 'ef_buff_strength', name: 'Strength Potion', description: 'Temporarily increases Attack', source: 'buff', modifiers: [{ stat: 'stat_attack', value: 50, type: 'percent' }], durationSeconds: 300, displayCategory: 'buff' })
    effects.push({ id: 'ef_buff_shield', name: 'Shield Potion', description: 'Temporarily increases Defense', source: 'buff', modifiers: [{ stat: 'stat_defense', value: 50, type: 'percent' }], durationSeconds: 300, displayCategory: 'buff' })
    effects.push({ id: 'ef_buff_haste', name: 'Haste Potion', description: 'Temporarily increases Speed', source: 'buff', modifiers: [{ stat: 'stat_speed', value: 30, type: 'percent' }], durationSeconds: 180, displayCategory: 'buff' })
    for (const stat of resourceStats) {
      effects.push({
        id: `ef_building_${stat.id.replace('stat_', '')}`, name: `${stat.name} Workshop`,
        description: `Building bonus to ${stat.name}`, source: 'building',
        modifiers: [{ stat: stat.id, value: 25, type: 'percent' }], displayCategory: 'passive',
      })
    }
    effects.push({ id: 'ef_rebirth_xp', name: 'Soul Experience', description: 'Permanent XP bonus from rebirth', source: 'rebirth', modifiers: [{ stat: 'stat_speed', value: 10, type: 'percent' }], displayCategory: 'passive' })

    return effects
  }
}
