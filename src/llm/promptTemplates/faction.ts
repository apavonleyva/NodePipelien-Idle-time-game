/**
 * Prompt template for generating a Faction.
 */

import type { PromptTemplate } from '@/registries';

export const factionPrompt: PromptTemplate = {
  id: 'faction',
  name: 'Faction Generator',
  entityType: 'faction',
  buildPrompt(context: Record<string, unknown>): string {
    const worldPremise = (context.worldPremise as string) ?? '';
    const existingFactions = (context.existingFactions as string[]) ?? [];
    const userHint = (context.userPrompt as string) ?? '';

    return [
      'You are a creative world-builder for an idle RPG game.',
      '',
      worldPremise ? `World premise: "${worldPremise}"` : '',
      existingFactions.length > 0
        ? `Existing factions: ${existingFactions.join(', ')}. Create something distinct.`
        : '',
      userHint ? `User request: "${userHint}"` : '',
      '',
      'Generate a Faction as a JSON object with EXACTLY these fields:',
      '- id: string starting with "fac_" followed by a lowercase slug (e.g., "fac_iron_guild")',
      '- name: string (1-100 chars)',
      '- description: string (1-2000 chars), the faction\'s history and identity',
      '- motivation: string (optional, 1-500 chars), what drives them',
      '',
      'Do NOT include a "relations" field — that will be set later.',
      'Return ONLY the JSON object, no explanation or markdown fences.',
    ].filter(Boolean).join('\n');
  },
};
