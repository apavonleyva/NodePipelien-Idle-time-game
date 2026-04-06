import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { skillsPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { SkillDefinition } from '@/types/game'

const BASE_SKILLS: Omit<SkillDefinition, 'id' | 'passiveEffects' | 'milestones'>[] = [
  { name: 'Woodcutting', description: 'Chop trees for wood and rare materials', xpCurve: { baseXp: 50, exponent: 1.3 }, category: 'gathering' },
  { name: 'Mining', description: 'Extract ores and gems from the earth', xpCurve: { baseXp: 60, exponent: 1.35 }, category: 'gathering' },
  { name: 'Fishing', description: 'Catch fish and aquatic treasures', xpCurve: { baseXp: 45, exponent: 1.3 }, category: 'gathering' },
  { name: 'Combat', description: 'Fight enemies and clear dungeons', xpCurve: { baseXp: 80, exponent: 1.4 }, category: 'combat' },
  { name: 'Smithing', description: 'Forge weapons and armor from raw materials', xpCurve: { baseXp: 70, exponent: 1.35 }, category: 'crafting' },
  { name: 'Cooking', description: 'Prepare food for buffs and healing', xpCurve: { baseXp: 40, exponent: 1.25 }, category: 'crafting' },
  { name: 'Alchemy', description: 'Brew potions and elixirs', xpCurve: { baseXp: 65, exponent: 1.4 }, category: 'crafting' },
  { name: 'Trading', description: 'Barter and negotiate with NPCs', xpCurve: { baseXp: 55, exponent: 1.3 }, category: 'social' },
]

export class SkillsNode extends PipelineNode {
  constructor() {
    super({
      id: 'skills',
      name: 'Skills Generator',
      description: 'Generates skills with XP curves, milestones, and passive effects',
      inputs: [
        { name: 'stats', type: 'StatDefinition[]', required: true },
        { name: 'effects', type: 'EffectDefinition[]', required: true },
      ],
      outputs: [{ name: 'skills', type: 'SkillDefinition[]', required: true }],
      dependencies: ['effects'],
      enabled: true,
      parallelGroup: 'factions-skills-items',
      cacheKey: 'skills',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const skills = await generateWithLLM<SkillDefinition[]>({
      request: skillsPrompt(context),
      temperature: 0.5,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 5) return null
        return arr.filter(s => typeof s.id === 'string' && (s.id as string).startsWith('skill_')) as unknown as SkillDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { skills }
  }

  private templateGenerate(context: PipelineContextData): SkillDefinition[] {
    const effects = context.effects

    const skills: SkillDefinition[] = BASE_SKILLS.map(base => {
      const id = `skill_${base.name.toLowerCase().replace(/\s+/g, '_')}`
      const matchingEffects = effects.filter(e => e.source === 'skill').map(e => e.id)
      const passiveEffect = matchingEffects.find(eid => eid.includes(base.category ?? ''))

      return {
        ...base,
        id,
        passiveEffects: passiveEffect ? [passiveEffect] : [],
        milestones: [
          { level: 5, label: `${base.name} Apprentice`, rewards: { gold: 50 } },
          { level: 10, label: `${base.name} Journeyman`, rewards: { gold: 150, flags: [`${id}_journeyman`] } },
          { level: 25, label: `${base.name} Expert`, rewards: { gold: 500, flags: [`${id}_expert`] } },
          { level: 50, label: `${base.name} Master`, rewards: { gold: 2000, flags: [`${id}_master`] } },
        ],
      }
    })

    return skills
  }
}
