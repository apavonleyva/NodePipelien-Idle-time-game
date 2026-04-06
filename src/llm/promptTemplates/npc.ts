/**
 * Prompt template for generating an NPC.
 */

import type { PromptTemplate } from '@/registries';

export const npcPrompt: PromptTemplate = {
  id: 'npc',
  name: 'NPC Generator',
  entityType: 'npc',
  buildPrompt(context: Record<string, unknown>): string {
    const worldPremise = (context.worldPremise as string) ?? '';
    const factions = (context.factions as string[]) ?? [];
    const locations = (context.locations as string[]) ?? [];
    const existingNpcs = (context.existingNpcs as string[]) ?? [];
    const userHint = (context.userPrompt as string) ?? '';

    return [
      'You are a creative character designer for an idle RPG game.',
      '',
      worldPremise ? `World premise: "${worldPremise}"` : '',
      factions.length > 0 ? `Factions in this world: ${factions.join(', ')}` : '',
      locations.length > 0 ? `Locations in this world: ${locations.join(', ')}` : '',
      existingNpcs.length > 0
        ? `Existing NPCs: ${existingNpcs.join(', ')}. Create someone distinct.`
        : '',
      userHint ? `User request: "${userHint}"` : '',
      '',
      'Generate an NPC as a JSON object with EXACTLY these fields:',
      '- id: string starting with "npc_" followed by a lowercase slug (e.g., "npc_elder_mira")',
      '- name: string (1-100 chars)',
      '- description: string (1-2000 chars), physical appearance and background',
      '- personality: string (optional, 1-1000 chars), personality traits and behavior',
      '- title: string (optional, 1-100 chars), e.g., "Village Elder", "Blacksmith"',
      '',
      'Do NOT include factionId, homeLocationId, spriteUrl, animationUrl, or dialogTreeId — those will be set later.',
      'Return ONLY the JSON object, no explanation or markdown fences.',
    ].filter(Boolean).join('\n');
  },
};
