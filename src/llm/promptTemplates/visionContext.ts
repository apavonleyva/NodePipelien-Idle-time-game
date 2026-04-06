/**
 * Prompt template for vision model to describe an overall scene/environment image.
 */

import type { PromptTemplate } from '@/registries';

export const visionContextPrompt: PromptTemplate = {
  id: 'visionContext',
  name: 'Vision Context Describer',
  buildPrompt(context: Record<string, unknown>): string {
    const adventureTheme = (context.adventureTheme as string) ?? '';

    return [
      'You are analyzing a scene/environment image for an idle RPG game.',
      '',
      adventureTheme ? `The adventure theme is: "${adventureTheme}"` : '',
      '',
      'Describe the scene in detail. Return a JSON object with:',
      '- caption: string (2-3 sentences describing the environment, atmosphere, time of day, notable landmarks)',
      '- tags: string[] (5-10 descriptive tags: biome, weather, mood, architectural style, color palette)',
      '',
      'Focus on details useful for game world-building: terrain, structures, atmosphere, potential dangers.',
      'Return ONLY the JSON object.',
    ].filter(Boolean).join('\n');
  },
};
