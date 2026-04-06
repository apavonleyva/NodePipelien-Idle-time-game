/**
 * Prompt template for generating a Quest.
 *
 * Context keys accepted (all optional):
 *  worldPremise    — world setting summary
 *  npcs            — list of NPC names already on the canvas
 *  locations       — list of location names
 *  narrativeBeats  — list of narrative beat titles
 *  existingQuests  — list of quest titles already on the canvas
 *  npcName         — specific NPC giver name (for NPC-context generation)
 *  factionName     — faction the NPC giver belongs to
 *  narrativeBeat   — specific narrative beat title this quest should tie to
 *  userPrompt      — free-text hint from the user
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

    // NPC-context fields (populated when generating from an NPC node)
    const npcName = (context.npcName as string) ?? '';
    const factionName = (context.factionName as string) ?? '';
    const narrativeBeat = (context.narrativeBeat as string) ?? '';

    const userHint = (context.userPrompt as string) ?? '';

    return [
      'You are a quest designer for an idle RPG game.',
      '',
      worldPremise ? `World premise: "${worldPremise}"` : '',

      // NPC-specific context (highest priority — appears before generic lists)
      npcName ? `Quest giver NPC: "${npcName}"` : '',
      factionName ? `NPC faction: "${factionName}"` : '',
      narrativeBeat ? `Tie this quest to narrative beat: "${narrativeBeat}"` : '',

      // Generic canvas context
      npcs.length > 0 && !npcName ? `NPCs available as quest givers: ${npcs.join(', ')}` : '',
      locations.length > 0 ? `Locations: ${locations.join(', ')}` : '',
      narrativeBeats.length > 0 && !narrativeBeat
        ? `Narrative beats to tie quests to: ${narrativeBeats.join(', ')}`
        : '',
      existingQuests.length > 0
        ? `Existing quests (create something different): ${existingQuests.join(', ')}`
        : '',
      userHint ? `User request: "${userHint}"` : '',
      '',
      'Generate a Quest as a JSON object with EXACTLY these fields:',
      '- id: string starting with "quest_" followed by a lowercase slug (e.g., "quest_find_lighthouse_key")',
      '- title: string (1-200 chars)',
      '- description: string (1-2000 chars), what the quest is about',
      '- objectives: array of 1–4 objects, each with:',
      '  - description: string (1-500 chars)',
      '  - type: one of "kill", "collect", "deliver", "talk", "explore", "craft", "custom"',
      '  - targetId: string (optional) — ID of the NPC/item/location involved',
      '  - quantity: integer ≥ 1 (optional) — only for kill/collect/craft types',
      '- isRepeatable: boolean (optional, true only for daily/farming quests)',
      '',
      npcName
        ? `If npcGiverId is set, it should reference "${npcName}" — leave it as the NPC's ID slug.`
        : 'Do NOT include npcGiverId — that will be linked via canvas edges.',
      'Do NOT include narrativeBeatId, requirements, or rewards — those will be set later.',
      'Return ONLY the JSON object, no explanation or markdown fences.',
    ]
      .filter(Boolean)
      .join('\n');
  },
};
