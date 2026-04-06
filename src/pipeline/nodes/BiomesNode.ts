import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { biomesPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { BiomeDefinition } from '@/types/game'

const BIOME_TEMPLATES: Record<string, Omit<BiomeDefinition, 'id' | 'connectedBiomes' | 'dominantFaction'>[]> = {
  'dark fantasy': [
    { name: 'Ashwood Village', description: 'A crumbling village at the edge of the corruption', tier: 1 },
    { name: 'The Blighted Moor', description: 'A once-green marshland now twisted by dark energy', tier: 2 },
    { name: 'Shadowthorn Forest', description: 'Ancient trees warped into menacing shapes', tier: 2 },
    { name: 'The Sunken Cathedral', description: 'A ruined holy site half-swallowed by the earth', tier: 3 },
    { name: 'The Abyssal Rift', description: 'The source of the corruption, a tear in reality', tier: 4 },
  ],
  'steampunk frontier': [
    { name: 'Geartown Station', description: 'A bustling frontier town built around a rail depot', tier: 1 },
    { name: 'The Scraplands', description: 'Miles of discarded machines and salvageable parts', tier: 2 },
    { name: 'Cloudreach Peaks', description: 'Mountain tops where airships dock and trade', tier: 2 },
    { name: 'The Foundry District', description: 'Industrial heart of the frontier', tier: 3 },
    { name: 'The Skyforge', description: 'A legendary floating workshop above the clouds', tier: 4 },
  ],
  'mythic archipelago': [
    { name: 'Haven Harbor', description: 'A sheltered port town on the central island', tier: 1 },
    { name: 'Coral Shallows', description: 'Crystal-clear waters hiding ancient ruins below', tier: 2 },
    { name: 'Stormbreak Isle', description: 'A windswept island of hardy warriors', tier: 2 },
    { name: 'The Sunken Temple', description: 'A partially submerged temple to forgotten gods', tier: 3 },
    { name: 'The Maelstrom', description: 'The center of the ocean where all currents converge', tier: 4 },
  ],
  default: [
    { name: 'Starting Village', description: 'A peaceful village where your journey begins', tier: 1 },
    { name: 'Verdant Plains', description: 'Open grasslands with scattered resources', tier: 1 },
    { name: 'Deep Woods', description: 'A dense forest full of creatures and materials', tier: 2 },
    { name: 'Mountain Pass', description: 'Rocky terrain leading to the peaks', tier: 3 },
    { name: 'The Ancient Ruins', description: 'Crumbling remains of a lost civilization', tier: 4 },
  ],
}

export class BiomesNode extends PipelineNode {
  constructor() {
    super({
      id: 'biomes',
      name: 'Biomes Generator',
      description: 'Generates world locations with connections and faction control',
      inputs: [
        { name: 'worldConcept', type: 'WorldConcept', required: true },
        { name: 'factions', type: 'FactionDefinition[]', required: true },
      ],
      outputs: [{ name: 'biomes', type: 'BiomeDefinition[]', required: true }],
      dependencies: ['factions'],
      enabled: true,
      cacheKey: 'biomes',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const biomes = await generateWithLLM<BiomeDefinition[]>({
      request: biomesPrompt(context),
      temperature: 0.8,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 3) return null
        return arr.filter(s => typeof s.id === 'string' && (s.id as string).startsWith('bi_')) as unknown as BiomeDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { biomes }
  }

  private templateGenerate(context: PipelineContextData): BiomeDefinition[] {
    const theme = context.worldConcept?.theme ?? ''
    const templates = BIOME_TEMPLATES[theme] ?? BIOME_TEMPLATES['default']
    const factions = context.factions

    const biomes: BiomeDefinition[] = templates.map((t, i) => {
      const id = `bi_${t.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '')}`
      const connected: string[] = []

      // Connect to adjacent biomes (linear chain with some shortcuts)
      if (i > 0) connected.push(`bi_${templates[i - 1].name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '')}`)
      if (i < templates.length - 1) connected.push(`bi_${templates[i + 1].name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '')}`)

      const dominantFaction = factions.length > 0 ? factions[i % factions.length].id : undefined

      const requirements = (t.tier ?? 1) > 1 ? {
        skills: [{ skillId: 'skill_combat', level: (t.tier! - 1) * 5 }],
      } : undefined

      return { ...t, id, connectedBiomes: connected, dominantFaction, requirements }
    })

    return biomes
  }
}
