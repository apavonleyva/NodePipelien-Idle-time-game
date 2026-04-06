import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { npcsPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { NpcDefinition } from '@/types/game'

const NPC_TEMPLATES: Record<string, { name: string; desc: string; role: string }[]> = {
  'dark fantasy': [
    { name: 'Elder Morath', desc: 'A scarred veteran who remembers the world before corruption', role: 'quest_giver' },
    { name: 'Whisper', desc: 'A mysterious figure who deals in forbidden knowledge', role: 'merchant' },
    { name: 'Sister Aelina', desc: 'A healer who tends to the wounded despite dwindling supplies', role: 'healer' },
    { name: 'Grimjaw', desc: 'A gruff blacksmith forging weapons from corrupted ore', role: 'smith' },
    { name: 'The Nameless One', desc: 'A wandering prophet who speaks in riddles', role: 'lore' },
  ],
  default: [
    { name: 'Mayor Thornton', desc: 'The village leader, weary but determined', role: 'quest_giver' },
    { name: 'Sera the Merchant', desc: 'A traveling trader with exotic goods', role: 'merchant' },
    { name: 'Old Willow', desc: 'A wise herbalist living at the forest edge', role: 'healer' },
    { name: 'Forge Master Kael', desc: 'The strongest smith in the region', role: 'smith' },
    { name: 'Lira the Scout', desc: 'An adventurous explorer mapping the wilds', role: 'explorer' },
  ],
}

export class NpcsNode extends PipelineNode {
  constructor() {
    super({
      id: 'npcs',
      name: 'NPCs Generator',
      description: 'Generates NPCs with dialogue trees, shops, and friendship systems',
      inputs: [
        { name: 'worldConcept', type: 'WorldConcept', required: true },
        { name: 'biomes', type: 'BiomeDefinition[]', required: true },
        { name: 'factions', type: 'FactionDefinition[]', required: true },
        { name: 'items', type: 'ItemDefinition[]', required: true },
      ],
      outputs: [{ name: 'npcs', type: 'NpcDefinition[]', required: true }],
      dependencies: ['biomes', 'items'],
      enabled: true,
      cacheKey: 'npcs',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const npcs = await generateWithLLM<NpcDefinition[]>({
      request: npcsPrompt(context),
      temperature: 0.8,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 3) return null
        return arr.filter(s => typeof s.id === 'string' && (s.id as string).startsWith('npc_')) as unknown as NpcDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { npcs }
  }

  private templateGenerate(context: PipelineContextData): NpcDefinition[] {
    const theme = context.worldConcept?.theme ?? ''
    const templates = NPC_TEMPLATES[theme] ?? NPC_TEMPLATES['default']
    const biomes = context.biomes
    const factions = context.factions
    const shopItems = context.items.filter(i => i.category === 'consumable' || i.category === 'material')

    const npcs: NpcDefinition[] = templates.map((t, i) => {
      const id = `npc_${t.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '')}`
      const biome = biomes[Math.min(i, biomes.length - 1)]

      const npc: NpcDefinition = {
        id,
        name: t.name,
        description: t.desc,
        biomeId: biome.id,
        factionId: factions.length > 0 ? factions[i % factions.length].id : undefined,
        friendshipXpPerInteraction: 10 + i * 5,
        friendshipMilestones: [
          { level: 3, description: `${t.name} considers you a friend`, rewards: { gold: 100 } },
          { level: 7, description: `${t.name} trusts you deeply`, rewards: { gold: 500, flags: [`${id}_trusted`] } },
          { level: 10, description: `${t.name} is your lifelong ally`, rewards: { gold: 1000, flags: [`${id}_ally`] } },
        ],
        dialogueTrees: [
          {
            treeId: `${id}_intro`,
            startNodeId: 'start',
            repeatable: false,
            nodes: [
              {
                nodeId: 'start',
                text: `Greetings, traveler. I am ${t.name}. ${t.desc}.`,
                choices: [
                  { text: 'Tell me about yourself.', nextNodeId: 'about' },
                  { text: 'What can you offer me?', nextNodeId: 'offer' },
                  { text: 'Farewell.', rewards: { gold: 5 } },
                ],
              },
              {
                nodeId: 'about',
                text: `I've been here since before things changed. There's much work to be done.`,
                nextNodeId: 'offer',
              },
              {
                nodeId: 'offer',
                text: t.role === 'merchant'
                  ? `I have wares if you have coin. Take a look at what I've gathered.`
                  : `Come speak with me when you're ready. I may have tasks for one with your skills.`,
              },
            ],
          },
        ],
        shop: t.role === 'merchant' ? shopItems.slice(0, 5).map(item => ({
          itemId: item.id,
          price: (item.value ?? 10) * 2,
          stock: 10,
        })) : undefined,
      }

      return npc
    })

    return npcs
  }
}
