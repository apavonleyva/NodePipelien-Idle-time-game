/**
 * Prompt template for generating a World Bible.
 */

import type { PromptTemplate } from '@/registries';

export const worldBiblePrompt: PromptTemplate = {
  id: 'worldBible',
  name: 'World Bible Generator',
  entityType: 'worldBible',
  buildPrompt(context: Record<string, unknown>): string {
    const userPrompt = (context.userPrompt as string) ?? 'A mysterious fantasy world';
    const existingThemes = (context.existingThemes as string[]) ?? [];

    return [
      'You are a creative world-builder for an idle RPG game.',
      '',
      `The user wants: "${userPrompt}"`,
      '',
      existingThemes.length > 0
        ? `Existing themes to build upon or contrast with: ${existingThemes.join(', ')}`
        : '',
      '',
      'Generate a World Bible as a JSON object with EXACTLY these fields:',
      '- id: string starting with "wb_" followed by a lowercase slug (e.g., "wb_sunken_isles")',
      '- title: string (1-200 chars), the world\'s name',
      '- premise: string (10-5000 chars), the core concept and setting description',
      '- themes: array of 1-20 strings, the narrative themes',
      '- tone: string (1-500 chars), the emotional feel',
      '- setting: object with:',
      '  - timePeriod: string (1-200 chars)',
      '  - geography: string (1-1000 chars)',
      '  - technology: string (optional, 1-500 chars)',
      '  - magic: string (optional, 1-500 chars)',
      '- narrativeArchetype: one of "mystery", "war", "exploration", "political", "custom" (optional)',
      '',
      'Return ONLY the JSON object, no explanation or markdown fences.',
    ].filter(Boolean).join('\n');
  },
};
