/**
 * Types for the wizard flow.
 * Each step collects data that feeds into subsequent steps as LLM context.
 */

/** All wizard step IDs in order. */
export const WIZARD_STEPS = [
  'prompt',
  'worldPremise',
  'factions',
  'locations',
  'npcs',
  'narrative',
  'quests',
] as const;

export type WizardStepId = (typeof WIZARD_STEPS)[number];

/** Per-step metadata for rendering the wizard chrome. */
export interface WizardStepMeta {
  id: WizardStepId;
  label: string;
  description: string;
  /** Entity type this step generates (if any). prompt step has none. */
  entityType?: string;
  /** Minimum items required before allowing "Next". */
  minItems: number;
  /** Maximum items the step can produce. */
  maxItems: number;
}

export const WIZARD_STEP_META: Record<WizardStepId, WizardStepMeta> = {
  prompt: {
    id: 'prompt',
    label: 'Initial Prompt',
    description: 'Describe your adventure concept',
    minItems: 0,
    maxItems: 0,
  },
  worldPremise: {
    id: 'worldPremise',
    label: 'World Premise',
    description: 'Choose a world bible for your adventure',
    entityType: 'worldBible',
    minItems: 1,
    maxItems: 1,
  },
  factions: {
    id: 'factions',
    label: 'Factions',
    description: 'Generate factions that inhabit your world',
    entityType: 'faction',
    minItems: 1,
    maxItems: 10,
  },
  locations: {
    id: 'locations',
    label: 'Locations',
    description: 'Create key locations and landmarks',
    entityType: 'location',
    minItems: 1,
    maxItems: 10,
  },
  npcs: {
    id: 'npcs',
    label: 'NPCs',
    description: 'Populate your world with characters',
    entityType: 'npc',
    minItems: 1,
    maxItems: 20,
  },
  narrative: {
    id: 'narrative',
    label: 'Narrative',
    description: 'Build the story arc with narrative beats',
    entityType: 'narrativeBeat',
    minItems: 1,
    maxItems: 20,
  },
  quests: {
    id: 'quests',
    label: 'Quests',
    description: 'Create quests tied to narrative and NPCs',
    entityType: 'quest',
    minItems: 1,
    maxItems: 20,
  },
};

/** Data collected at each wizard step, keyed by step ID. */
export interface WizardStepData {
  prompt: { userPrompt: string };
  worldPremise: { worldBibleId: string };
  factions: { factionIds: string[] };
  locations: { locationIds: string[] };
  npcs: { npcIds: string[] };
  narrative: { narrativeBeatIds: string[] };
  quests: { questIds: string[] };
}
