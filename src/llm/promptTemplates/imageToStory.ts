/**
 * Prompt template for generating 3 story seed options from an image caption.
 * Each seed proposes using the image as an NPC, Location, or Narrative element.
 */

import type { PromptTemplate } from '@/registries';

export const imageToStoryPrompt: PromptTemplate = {
  id: 'imageToStory',
  name: 'Image to Story Seed',
  buildPrompt(context: Record<string, unknown>): string {
    const caption = (context.caption as string) ?? 'A fantasy image';
    const tags = (context.tags as string[]) ?? [];
    const adventureTheme = (context.adventureTheme as string) ?? '';

    return [
      'You are a creative game designer for an idle RPG.',
      '',
      `An image was uploaded with this description: "${caption}"`,
      tags.length > 0 ? `Tags: ${tags.join(', ')}` : '',
      adventureTheme ? `Adventure theme: "${adventureTheme}"` : '',
      '',
      'Propose 3 different ways this image could be used in the game.',
      'Return a JSON object with an "options" array of exactly 3 objects, each with:',
      '- seedType: one of "npc", "location", "narrativeBeat" (each option MUST use a different seedType)',
      '- title: string (a name for the entity this would become)',
      '- description: string (2-3 sentences explaining how this image inspires this entity)',
      '- suggestedFields: object with pre-filled fields appropriate for the entity type:',
      '  - For "npc": { name, role, personality, description }',
      '  - For "location": { name, description, biome, atmosphere }',
      '  - For "narrativeBeat": { title, description, type (one of: problem, investigation, discovery, choice, consequence, climax, resolution) }',
      '',
      'Make each option creative and distinct. Return ONLY the JSON object.',
    ].filter(Boolean).join('\n');
  },
};
