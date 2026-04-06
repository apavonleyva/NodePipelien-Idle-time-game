import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { itemsPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { ItemDefinition, WorldConcept } from '@/types/game'
import type { Rarity } from '@/types/common'

export class ItemsNode extends PipelineNode {
  constructor() {
    super({
      id: 'items',
      name: 'Items Generator',
      description: 'Generates materials, equipment, consumables, and currency',
      inputs: [
        { name: 'worldConcept', type: 'WorldConcept', required: true },
        { name: 'effects', type: 'EffectDefinition[]', required: true },
        { name: 'skills', type: 'SkillDefinition[]', required: true },
      ],
      outputs: [{ name: 'items', type: 'ItemDefinition[]', required: true }],
      dependencies: ['skills'],
      enabled: true,
      parallelGroup: 'factions-skills-items',
      cacheKey: 'items',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const items = await generateWithLLM<ItemDefinition[]>({
      request: itemsPrompt(context),
      temperature: 0.5,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 10) return null
        return arr.filter(s => typeof s.id === 'string' && (s.id as string).startsWith('item_')) as unknown as ItemDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { items }
  }

  private templateGenerate(context: PipelineContextData): ItemDefinition[] {
    const concept = context.worldConcept!
    const items: ItemDefinition[] = []

    // Currency
    items.push({
      id: 'item_gold', name: 'Gold', description: 'Standard currency',
      rarity: 'common', category: 'currency', stackable: true, value: 1,
    })

    // Gathering materials
    items.push(...this.generateMaterials(concept))

    // Equipment
    items.push(...this.generateEquipment(concept, context.effects))

    // Consumables
    items.push(...this.generateConsumables())

    return items
  }

  private generateMaterials(concept: WorldConcept): ItemDefinition[] {
    const materials: [string, string, Rarity][] = [
      ['Wood', 'Common lumber for building and crafting', 'common'],
      ['Stone', 'Raw stone for construction', 'common'],
      ['Iron Ore', 'Unrefined iron from the mines', 'common'],
      ['Copper Ore', 'Soft metal used in basic crafting', 'common'],
      ['Herb', 'Medicinal plant for potions', 'common'],
      ['Raw Fish', 'Freshly caught fish', 'common'],
      ['Leather', 'Tanned animal hide', 'uncommon'],
      ['Silver Ore', 'Precious metal with magical properties', 'uncommon'],
      ['Mithril Shard', 'A fragment of legendary metal', 'rare'],
      ['Dragon Scale', 'An impossibly tough scale', 'epic'],
    ]

    return materials.map(([name, desc, rarity]) => ({
      id: `item_${name.toLowerCase().replace(/\s+/g, '_')}`,
      name, description: desc, rarity,
      category: 'material' as const, stackable: true, maxStack: 999,
      value: rarity === 'common' ? 5 : rarity === 'uncommon' ? 25 : rarity === 'rare' ? 100 : 500,
    }))
  }

  private generateEquipment(concept: WorldConcept, effects: PipelineContextData['effects']): ItemDefinition[] {
    const equipEffects = effects.filter(e => e.source === 'item')
    const tiers: [string, Rarity, number][] = [
      ['Rusty', 'common', 1], ['Iron', 'uncommon', 2], ['Steel', 'rare', 3], ['Enchanted', 'epic', 5],
    ]

    const slots: [string, string][] = [
      ['Sword', 'mainHand'], ['Shield', 'offHand'], ['Helmet', 'head'],
      ['Chestplate', 'chest'], ['Greaves', 'legs'], ['Boots', 'feet'],
    ]

    const equipment: ItemDefinition[] = []
    for (const [tierName, rarity, _mult] of tiers) {
      for (const [slotName, slot] of slots) {
        const name = `${tierName} ${slotName}`
        equipment.push({
          id: `item_${name.toLowerCase().replace(/\s+/g, '_')}`,
          name, description: `A ${tierName.toLowerCase()} ${slotName.toLowerCase()}`,
          rarity, category: 'equipment', stackable: false,
          equipSlot: slot as ItemDefinition['equipSlot'],
          effects: equipEffects.length > 0 ? [equipEffects[0].id] : [],
          value: rarity === 'common' ? 20 : rarity === 'uncommon' ? 80 : rarity === 'rare' ? 300 : 1000,
        })
      }
    }
    return equipment
  }

  private generateConsumables(): ItemDefinition[] {
    return [
      { id: 'item_health_potion', name: 'Health Potion', description: 'Restores health', rarity: 'common', category: 'consumable', stackable: true, maxStack: 50, useEffects: ['ef_buff_shield'], value: 15 },
      { id: 'item_strength_potion', name: 'Strength Potion', description: 'Temporarily boosts attack', rarity: 'uncommon', category: 'consumable', stackable: true, maxStack: 20, useEffects: ['ef_buff_strength'], value: 50 },
      { id: 'item_haste_potion', name: 'Haste Potion', description: 'Temporarily boosts speed', rarity: 'uncommon', category: 'consumable', stackable: true, maxStack: 20, useEffects: ['ef_buff_haste'], value: 50 },
      { id: 'item_cooked_fish', name: 'Cooked Fish', description: 'A nourishing meal', rarity: 'common', category: 'consumable', stackable: true, maxStack: 50, value: 10 },
    ]
  }
}
