export { SCHEMA_VERSION } from './VERSION';
export { runMigrations } from './migrations/index';

export {
  entityIdSchema,
  requirementsSchema,
  rewardsSchema,
  ENTITY_ID_PREFIXES,
  type EntityType,
  type EntityPrefix,
  type Requirements,
  type Rewards,
  type NpcId,
  type QuestId,
  type FactionId,
  type LocationId,
  type NarrativeBeatId,
  type NarrativeGraphId,
  type EffectId,
  type ItemId,
  type SkillId,
  type ImageId,
  type DialogId,
} from './common';

export { worldBibleSchema, type WorldBible } from './worldBible';
export {
  narrativeGraphSchema,
  narrativeNodeSchema,
  narrativeEdgeSchema,
  narrativeNodeTypeSchema,
  type NarrativeGraph,
  type NarrativeNode,
  type NarrativeEdge,
  type NarrativeNodeType,
} from './narrativeGraph';
export { npcSchema, type NPC } from './npc';
export { questSchema, questObjectiveSchema, type Quest } from './quest';
export { dialogTreeSchema, dialogLineSchema, playerResponseSchema, type DialogTree, type DialogLine, type PlayerResponse } from './dialog';
export { factionSchema, type Faction } from './faction';
export { locationSchema, type Location } from './location';
