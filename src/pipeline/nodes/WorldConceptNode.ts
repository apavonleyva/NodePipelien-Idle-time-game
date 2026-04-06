import { PipelineNode } from '../PipelineNode'
import { generateWithLLM } from '../llmNodeHelper'
import { worldConceptPrompt } from '@/llm/prompts'
import type { PipelineContextData } from '@/types/pipeline'
import type { WorldConcept } from '@/types/game'

const THEMES = [
  { theme: 'dark fantasy', setting: 'A dying world where ancient magic corrupts the land', tone: 'grim', keywords: ['corruption', 'ancient', 'ruin', 'survival', 'dark magic'] },
  { theme: 'steampunk frontier', setting: 'A frontier world of clockwork inventions and sky pirates', tone: 'adventurous', keywords: ['clockwork', 'airship', 'invention', 'frontier', 'steam'] },
  { theme: 'mythic archipelago', setting: 'A vast ocean dotted with islands, each holding forgotten gods', tone: 'mythic', keywords: ['ocean', 'islands', 'gods', 'myth', 'voyage'] },
  { theme: 'post-apocalyptic nature', setting: 'Nature has reclaimed civilization, creating a beautiful but dangerous world', tone: 'hopeful', keywords: ['overgrowth', 'ruins', 'mutation', 'renewal', 'survival'] },
  { theme: 'crystal caverns', setting: 'An underground civilization built around massive living crystals', tone: 'mysterious', keywords: ['crystal', 'underground', 'resonance', 'light', 'cavern'] },
]

export class WorldConceptNode extends PipelineNode {
  constructor() {
    super({
      id: 'world-concept',
      name: 'World Concept',
      description: 'Generates the foundational world theme, setting, and tone',
      inputs: [{ name: 'prompt', type: 'string', description: 'User-provided world prompt' }],
      outputs: [{ name: 'worldConcept', type: 'WorldConcept', required: true }],
      dependencies: [],
      enabled: true,
      cacheKey: 'world-concept',
    })
  }

  async execute(context: PipelineContextData): Promise<Partial<PipelineContextData>> {
    const debugLog: string[] = []

    const worldConcept = await generateWithLLM<WorldConcept>({
      request: worldConceptPrompt(context.prompt),
      temperature: 0.8,
      debugLog,
      parseResponse: (json) => {
        const obj = json as Record<string, unknown>
        if (obj && typeof obj.name === 'string' && typeof obj.theme === 'string') {
          return {
            name: obj.name as string,
            theme: obj.theme as string,
            description: (obj.description as string) ?? '',
            setting: (obj.setting as string) ?? '',
            tone: (obj.tone as string) ?? 'mysterious',
            keywords: Array.isArray(obj.keywords) ? obj.keywords as string[] : [],
          }
        }
        return null
      },
      fallback: () => this.templateGenerate(context.prompt),
    })

    return { worldConcept }
  }

  private templateGenerate(prompt: string): WorldConcept {
    const lower = prompt.toLowerCase()
    let selected = THEMES.find(t => lower.includes(t.theme) || t.keywords.some(k => lower.includes(k)))
    if (!selected) {
      selected = THEMES[Math.floor(Math.random() * THEMES.length)]
    }

    return {
      name: this.generateName(selected.theme),
      theme: selected.theme,
      description: `A ${selected.tone} world: ${selected.setting}`,
      setting: selected.setting,
      tone: selected.tone,
      keywords: selected.keywords,
    }
  }

  private generateName(theme: string): string {
    const prefixes = ['The Realm of', 'The Lands of', 'The World of', 'The Kingdom of', 'The Dominion of']
    const suffixes: Record<string, string[]> = {
      'dark fantasy': ['Ashenmoor', 'Duskhollow', 'Grimveil', 'Shadowthorn'],
      'steampunk frontier': ['Cogsworth', 'Ironreach', 'Brasswind', 'Gearfall'],
      'mythic archipelago': ['Tidecrest', 'Wavesong', 'Deepcall', 'Stormhaven'],
      'post-apocalyptic nature': ['Greenveil', 'Wildreach', 'Bloomruin', 'Thornrise'],
      'crystal caverns': ['Prismatica', 'Resonance', 'Glimmerdeep', 'Crystalvein'],
    }
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)]
    const names = suffixes[theme] ?? ['Evertide']
    return `${prefix} ${names[Math.floor(Math.random() * names.length)]}`
  }
}
