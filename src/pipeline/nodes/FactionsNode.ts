import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { factionsPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { FactionDefinition } from '@/types/game'

const FACTION_TEMPLATES: Record<string, Omit<FactionDefinition, 'id'>[]> = {
  'dark fantasy': [
    { name: 'The Ashen Order', description: 'Paladins who fight the corruption at great cost to themselves', alignment: 'lawful', bonuses: [{ stat: 'stat_defense', value: 10, type: 'percent' }] },
    { name: 'The Veilwalkers', description: 'Dark mages who study and exploit the corruption', alignment: 'chaotic', bonuses: [{ stat: 'stat_attack', value: 15, type: 'percent' }] },
    { name: 'The Free Folk', description: 'Survivors who trust neither order and live by their wits', alignment: 'neutral', bonuses: [{ stat: 'stat_luck', value: 10, type: 'percent' }] },
  ],
  'steampunk frontier': [
    { name: 'The Cogwright Guild', description: 'Master engineers who control the means of production', alignment: 'lawful', bonuses: [{ stat: 'stat_craft_speed', value: 15, type: 'percent' }] },
    { name: 'The Sky Corsairs', description: 'Airship pirates who raid the trade routes', alignment: 'chaotic', bonuses: [{ stat: 'stat_speed', value: 10, type: 'percent' }] },
    { name: 'The Frontier Settlers', description: 'Hardy folk building new lives on the edge of civilization', alignment: 'neutral', bonuses: [{ stat: 'stat_gather_rate', value: 10, type: 'percent' }] },
  ],
  'mythic archipelago': [
    { name: 'The Tidekeepers', description: 'Priests who maintain the balance of the ocean gods', alignment: 'lawful', bonuses: [{ stat: 'stat_defense', value: 10, type: 'percent' }] },
    { name: 'The Storm Raiders', description: 'Warriors who worship the storm god through conquest', alignment: 'chaotic', bonuses: [{ stat: 'stat_attack', value: 15, type: 'percent' }] },
    { name: 'The Drift Traders', description: 'Merchant sailors who navigate between all factions', alignment: 'neutral', bonuses: [{ stat: 'stat_charisma', value: 10, type: 'percent' }] },
  ],
  default: [
    { name: 'The Guardians', description: 'Protectors of the realm who value order and duty', alignment: 'lawful', bonuses: [{ stat: 'stat_defense', value: 10, type: 'percent' }] },
    { name: 'The Seekers', description: 'Scholars and explorers pursuing forbidden knowledge', alignment: 'chaotic', bonuses: [{ stat: 'stat_exploration', value: 15, type: 'percent' }] },
    { name: 'The Merchants', description: 'Pragmatic traders who value gold above ideology', alignment: 'neutral', bonuses: [{ stat: 'stat_luck', value: 10, type: 'percent' }] },
  ],
}

export class FactionsNode extends PipelineNode {
  constructor() {
    super({
      id: 'factions',
      name: 'Factions Generator',
      description: 'Generates world factions with alignments and bonuses',
      inputs: [{ name: 'worldConcept', type: 'WorldConcept', required: true }],
      outputs: [{ name: 'factions', type: 'FactionDefinition[]', required: true }],
      dependencies: ['world-concept'],
      enabled: true,
      parallelGroup: 'factions-skills-items',
      cacheKey: 'factions',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const factions = await generateWithLLM<FactionDefinition[]>({
      request: factionsPrompt(context),
      temperature: 0.8,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 2) return null
        return arr.filter(s => typeof s.id === 'string' && (s.id as string).startsWith('fac_')) as unknown as FactionDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { factions }
  }

  private templateGenerate(context: PipelineContextData): FactionDefinition[] {
    const theme = context.worldConcept?.theme ?? ''
    const templates = FACTION_TEMPLATES[theme] ?? FACTION_TEMPLATES['default']

    const factions: FactionDefinition[] = templates.map((t, i) => {
      const id = `fac_${t.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '')}`
      const allies = templates.filter((_, j) => j !== i && templates[j].alignment === t.alignment).map(a => `fac_${a.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '')}`)
      const enemies = templates.filter((_, j) => j !== i && templates[j].alignment !== t.alignment && templates[j].alignment !== 'neutral' && t.alignment !== 'neutral').map(a => `fac_${a.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '')}`)

      return { ...t, id, allies, enemies }
    })

    return factions
  }
}
