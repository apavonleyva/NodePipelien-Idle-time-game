import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { narrativePrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { NarrativeGraphDefinition } from '@/types/game'

export class NarrativeNode extends PipelineNode {
  constructor() {
    super({
      id: 'narrative',
      name: 'Narrative Generator',
      description: 'Generates branching narrative story graphs',
      inputs: [
        { name: 'worldConcept', type: 'WorldConcept', required: true },
        { name: 'factions', type: 'FactionDefinition[]', required: true },
        { name: 'biomes', type: 'BiomeDefinition[]', required: true },
        { name: 'npcs', type: 'NpcDefinition[]', required: true },
      ],
      outputs: [{ name: 'narrativeGraphs', type: 'NarrativeGraphDefinition[]', required: true }],
      dependencies: ['npcs'],
      enabled: true,
      cacheKey: 'narrative',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const narrativeGraphs = await generateWithLLM<NarrativeGraphDefinition[]>({
      request: narrativePrompt(context),
      temperature: 0.8,
      parseResponse: (json) => {
        if (!Array.isArray(json)) return null
        const arr = json as Record<string, unknown>[]
        if (arr.length < 1) return null
        return arr.filter(s => typeof s.id === 'string' && (s.id as string).startsWith('ng_')) as unknown as NarrativeGraphDefinition[]
      },
      fallback: () => this.templateGenerate(context),
    })

    return { narrativeGraphs }
  }

  private templateGenerate(context: PipelineContextData): NarrativeGraphDefinition[] {
    const concept = context.worldConcept!
    const biomes = context.biomes
    const factions = context.factions

    const mainStory: NarrativeGraphDefinition = {
      id: 'ng_main_story',
      name: `The ${concept.name} Saga`,
      description: `The main storyline of ${concept.name}`,
      startNodeId: 'nn_arrival',
      nodes: [
        {
          id: 'nn_arrival',
          type: 'problem',
          title: 'A Stranger Arrives',
          text: `You arrive in ${biomes[0]?.name ?? 'the village'}, a weary traveler seeking purpose. The locals eye you with a mixture of hope and suspicion.`,
          rewards: { gold: 10 },
        },
        {
          id: 'nn_discovery',
          type: 'investigation',
          title: 'The Growing Threat',
          text: `Something is wrong in ${concept.name}. ${concept.description}. The people here speak of it in hushed tones.`,
        },
        {
          id: 'nn_faction_choice',
          type: 'choice',
          title: 'Choose Your Allegiance',
          text: factions.length >= 2
            ? `Both ${factions[0].name} and ${factions[1].name} seek your aid. You must decide where your loyalties lie.`
            : 'The local powers are vying for influence. Where do you stand?',
        },
        {
          id: 'nn_path_order',
          type: 'consequence',
          title: 'The Path of Order',
          text: factions.length > 0
            ? `You align with ${factions[0].name}. ${factions[0].description}.`
            : 'You choose the path of structure and discipline.',
          rewards: { flags: ['chose_order'] },
        },
        {
          id: 'nn_path_chaos',
          type: 'consequence',
          title: 'The Path of Freedom',
          text: factions.length > 1
            ? `You align with ${factions[1].name}. ${factions[1].description}.`
            : 'You choose the path of independence and disruption.',
          rewards: { flags: ['chose_freedom'] },
        },
        {
          id: 'nn_deep_exploration',
          type: 'discovery',
          title: 'The Hidden Truth',
          text: `Deep within ${biomes.length > 2 ? biomes[2].name : 'the wilderness'}, you discover the true source of the world's troubles.`,
          rewards: { gold: 500 },
        },
        {
          id: 'nn_final_confrontation',
          type: 'resolution',
          title: 'The Final Stand',
          text: `Armed with knowledge and allies, you face the ultimate challenge that threatens ${concept.name}.`,
          rewards: { gold: 2000, flags: ['main_story_complete'] },
        },
      ],
      edges: [
        { from: 'nn_arrival', to: 'nn_discovery', requirements: { quests: ['quest_first_steps'] } },
        { from: 'nn_discovery', to: 'nn_faction_choice', requirements: { skills: [{ skillId: 'skill_combat', level: 5 }] } },
        { from: 'nn_faction_choice', to: 'nn_path_order', label: 'Side with Order' },
        { from: 'nn_faction_choice', to: 'nn_path_chaos', label: 'Side with Freedom' },
        { from: 'nn_path_order', to: 'nn_deep_exploration', requirements: { skills: [{ skillId: 'skill_combat', level: 15 }] } },
        { from: 'nn_path_chaos', to: 'nn_deep_exploration', requirements: { skills: [{ skillId: 'skill_combat', level: 15 }] } },
        { from: 'nn_deep_exploration', to: 'nn_final_confrontation', requirements: { dungeons: ['dun_first_dungeon'] } },
      ],
    }

    return [mainStory]
  }
}
