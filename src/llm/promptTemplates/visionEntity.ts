/**
 * Prompt template for vision model to describe an entity image (NPC, faction, creature).
 */

import type { PromptTemplate } from '@/registries';

export const visionEntityPrompt: PromptTemplate = {
  id: 'visionEntity',
  name: 'Vision Entity Describer',
  buildPrompt(context: Record<string, unknown>): string {
    const entityType = (context.entityType as string) ?? 'character';
    const existingName = (context.existingName as string) ?? '';

    return [
      `You are analyzing an image of a game ${entityType} for an idle RPG.`,
      '',
      existingName ? `This ${entityType} is named "${existingName}".` : '',
      '',
      'Describe the image in detail. Return a JSON object with:',
      '- caption: string (2-3 sentences describing appearance, mood, notable features)',
      '- tags: string[] (5-10 descriptive tags: species, mood, color palette, equipment, style)',
      '',
      'Focus on visual details useful for game content: attire, weapons, expression, colors, posture.',
      'Return ONLY the JSON object.',
    ].filter(Boolean).join('\n');
  },
};
