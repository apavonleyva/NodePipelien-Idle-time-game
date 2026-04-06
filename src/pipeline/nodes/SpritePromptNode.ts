import { PipelineNode } from '../PipelineNode'
import type { PipelineContextData } from '@/types/pipeline'
import type { SpritePrompt } from '@/types/game'

export class SpritePromptNode extends PipelineNode {
  constructor() {
    super({
      id: 'sprite-prompts',
      name: 'Sprite Prompt Generator',
      description: 'Generates image generation prompts for all visual entities',
      inputs: [
        { name: 'worldConcept', type: 'WorldConcept', required: true },
        { name: 'npcs', type: 'NpcDefinition[]', required: true },
        { name: 'items', type: 'ItemDefinition[]', required: true },
        { name: 'biomes', type: 'BiomeDefinition[]', required: true },
      ],
      outputs: [{ name: 'spritePrompts', type: 'SpritePrompt[]', required: true }],
      dependencies: ['npcs', 'items', 'biomes'],
      enabled: true,
      cacheKey: 'sprite-prompts',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const concept = context.worldConcept!
    const style = `${concept.tone} ${concept.theme} style, pixel art, game sprite`
    const prompts: SpritePrompt[] = []

    // NPC sprites
    for (const npc of context.npcs) {
      prompts.push({
        entityId: npc.id,
        entityType: 'npc',
        prompt: `${style}, character portrait, ${npc.name}, ${npc.description}`,
        style: concept.theme,
        tags: ['character', 'portrait'],
      })
    }

    // Item icons
    for (const item of context.items.filter(i => i.category === 'equipment')) {
      prompts.push({
        entityId: item.id,
        entityType: 'item',
        prompt: `${style}, item icon, ${item.name}, ${item.description}, ${item.rarity} quality`,
        style: concept.theme,
        tags: ['item', 'icon', item.rarity],
      })
    }

    // Biome backgrounds
    for (const biome of context.biomes) {
      prompts.push({
        entityId: biome.id,
        entityType: 'biome',
        prompt: `${style}, landscape background, ${biome.name}, ${biome.description}`,
        style: concept.theme,
        tags: ['landscape', 'background'],
      })
    }

    return { spritePrompts: prompts }
  }
}
