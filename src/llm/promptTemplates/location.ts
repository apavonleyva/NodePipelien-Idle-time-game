/**
 * Prompt template for generating a Location.
 */

import type { PromptTemplate } from '@/registries';

export const locationPrompt: PromptTemplate = {
  id: 'location',
  name: 'Location Generator',
  entityType: 'location',
  buildPrompt(context: Record<string, unknown>): string {
    const worldPremise = (context.worldPremise as string) ?? '';
    const existingLocations = (context.existingLocations as string[]) ?? [];
    const userHint = (context.userPrompt as string) ?? '';

    return [
      'You are a creative world-builder for an idle RPG game.',
      '',
      worldPremise ? `World premise: "${worldPremise}"` : '',
      existingLocations.length > 0
        ? `Existing locations: ${existingLocations.join(', ')}. Create something distinct.`
        : '',
      userHint ? `User request: "${userHint}"` : '',
      '',
      'Generate a Location as a JSON object with EXACTLY these fields:',
      '- id: string starting with "loc_" followed by a lowercase slug (e.g., "loc_iron_mines")',
      '- name: string (1-100 chars)',
      '- description: string (1-2000 chars), what this place looks like and feels like',
      '- biomeType: string (optional, 1-100 chars), e.g., "forest", "mountain", "coastal"',
      '',
      'Do NOT include "controlledBy" or "parentLocationId" — those will be set later.',
      'Return ONLY the JSON object, no explanation or markdown fences.',
    ].filter(Boolean).join('\n');
  },
};
