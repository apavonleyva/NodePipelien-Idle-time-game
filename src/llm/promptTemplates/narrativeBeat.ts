/**
 * Prompt template for generating a Narrative Beat.
 */

import type { PromptTemplate } from '@/registries';

export const narrativeBeatPrompt: PromptTemplate = {
  id: 'narrativeBeat',
  name: 'Narrative Beat Generator',
  entityType: 'narrativeBeat',
  buildPrompt(context: Record<string, unknown>): string {
    const worldPremise = (context.worldPremise as string) ?? '';
    const factions = (context.factions as string[]) ?? [];
    const npcs = (context.npcs as string[]) ?? [];
    const locations = (context.locations as string[]) ?? [];
    const existingBeats = (context.existingBeats as string[]) ?? [];
    const archetype = (context.archetype as string) ?? '';
    const userHint = (context.userPrompt as string) ?? '';

    return [
      'You are a narrative designer for an idle RPG game. You create story beats that form the backbone of the narrative arc.',
      '',
      worldPremise ? `World premise: "${worldPremise}"` : '',
      archetype ? `Narrative archetype: ${archetype}` : '',
      factions.length > 0 ? `Factions: ${factions.join(', ')}` : '',
      npcs.length > 0 ? `Key NPCs: ${npcs.join(', ')}` : '',
      locations.length > 0 ? `Locations: ${locations.join(', ')}` : '',
      existingBeats.length > 0
        ? `Existing narrative beats: ${existingBeats.join(', ')}. Create something that advances the story.`
        : 'This is the first narrative beat — start the story.',
      userHint ? `User request: "${userHint}"` : '',
      '',
      'Generate a Narrative Beat as a JSON object with EXACTLY these fields:',
      '- id: string starting with "node_" followed by a lowercase slug (e.g., "node_lighthouse_mystery")',
      '- type: one of "problem", "investigation", "discovery", "choice", "consequence", "climax", "resolution"',
      '- title: string (1-200 chars)',
      '- description: string (1-2000 chars), what happens at this story point',
      '- objective: string (optional, 1-500 chars), what the player should do here',
      '- reveals: array of strings (optional), lore flags revealed at this beat',
      '',
      'Do NOT include npcId, locationId, factionId, questId, or entryRewards — those will be set later.',
      'Return ONLY the JSON object, no explanation or markdown fences.',
    ].filter(Boolean).join('\n');
  },
};
