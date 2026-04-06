/**
 * Prompt template for generating a Quest.
 */

import type { PromptTemplate } from '@/registries';

export const questPrompt: PromptTemplate = {
  id: 'quest',
  name: 'Quest Generator',
  entityType: 'quest',
  buildPrompt(context: Record<string, unknown>): string {
    const worldPremise = (context.worldPremise as string) ?? '';
    const npcs = (context.npcs as string[]) ?? [];
    const locations = (context.locations as string[]) ?? [];
    const narrativeBeats = (context.narrativeBeats as string[]) ?? [];
    const existingQuests = (context.existingQuests as string[]) ?? [];
    const userHint = (context.userPrompt as string) ?? '';

    return [
      'You are a quest designer for an idle RPG game.',
      '',
      worldPremise ? `World premise: "${worldPremise}"` : '',
      npcs.length > 0 ? `NPCs available as quest givers: ${npcs.join(', ')}` : '',
      locations.length > 0 ? `Locations: ${locations.join(', ')}` : '',
      narrativeBeats.length > 0 ? `Narrative beats to tie quests to: ${narrativeBeats.join(', ')}` : '',
      existingQuests.length > 0
        ? `Existing quests: ${existingQuests.join(', ')}. Create something different.`
        : '',
      userHint ? `User request: "${userHint}"` : '',
      '',
      'Generate a Quest as a JSON object with EXACTLY these fields:',
      '- id: string starting with "quest_" followed by a lowercase slug (e.g., "quest_find_lighthouse_key")',
      '- title: string (1-200 chars)',
      '- description: string (1-2000 chars), what the quest is about',
      '- objectives: array of 1+ objects, each with:',
      '  - description: string (1-500 chars)',
      '  - type: one of "kill", "collect", "deliver", "talk", "explore", "craft", "custom"',
      '- isRepeatable: boolean (optional)',
      '',
      'Do NOT include npcGiverId, narrativeBeatId, requirements, or rewards — those will be set later.',
      'Return ONLY the JSON object, no explanation or markdown fences.',
    ].filter(Boolean).join('\n');
  },
};
