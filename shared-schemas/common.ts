import { z } from 'zod';

// ─── Branded ID Types ────────────────────────────────────────────────────────
// Branded types prevent accidentally passing a QuestId where an NpcId is expected.

declare const __brand: unique symbol;
type Brand<T, B extends string> = T & { readonly [__brand]: B };

export type NpcId = Brand<string, 'NpcId'>;
export type QuestId = Brand<string, 'QuestId'>;
export type FactionId = Brand<string, 'FactionId'>;
export type LocationId = Brand<string, 'LocationId'>;
export type NarrativeBeatId = Brand<string, 'NarrativeBeatId'>;
export type NarrativeGraphId = Brand<string, 'NarrativeGraphId'>;
export type EffectId = Brand<string, 'EffectId'>;
export type ItemId = Brand<string, 'ItemId'>;
export type SkillId = Brand<string, 'SkillId'>;
export type ImageId = Brand<string, 'ImageId'>;
export type DialogId = Brand<string, 'DialogId'>;

// ─── Entity ID Prefixes ─────────────────────────────────────────────────────

export const ENTITY_ID_PREFIXES = {
  effect: 'ef_',
  skill: 'skill_',
  item: 'item_',
  action: 'act_',
  building: 'bu_',
  biome: 'bi_',
  npc: 'npc_',
  quest: 'quest_',
  pet: 'pet_',
  enemy: 'enemy_',
  dungeon: 'dun_',
  recipe: 'recipe_',
  stat: 'stat_',
  milestone: 'mile_',
  playerCharacter: 'pc_',
  faction: 'fac_',
  location: 'loc_',
  narrativeGraph: 'ng_',
  narrativeBeat: 'node_',
  dialogLine: 'dl_',
  image: 'img_',
  worldBible: 'wb_',
} as const;

export type EntityType = keyof typeof ENTITY_ID_PREFIXES;
export type EntityPrefix = (typeof ENTITY_ID_PREFIXES)[EntityType];

// ─── ID Slug Validation ─────────────────────────────────────────────────────

/** Regex for the slug portion of an entity ID: lowercase alphanumeric + underscores, 1-64 chars. */
const SLUG_REGEX = /^[a-z0-9][a-z0-9_]{0,63}$/;

/** Zod schema for a valid entity ID (prefix_slug format). */
export const entityIdSchema = z.string().min(3).max(70).refine(
  (val) => {
    const prefixes = Object.values(ENTITY_ID_PREFIXES);
    const matchedPrefix = prefixes.find((p) => val.startsWith(p));
    if (!matchedPrefix) return false;
    const slug = val.slice(matchedPrefix.length);
    return SLUG_REGEX.test(slug) && !slug.includes('__');
  },
  { message: 'ID must be prefix_slug format: valid prefix, lowercase alphanumeric slug, no double underscores' },
);

// ─── Requirements (Universal Pattern) ────────────────────────────────────────

export const requirementsSchema = z.object({
  level: z.number().int().min(1).optional(),
  questsCompleted: z.array(z.string()).optional(),
  itemsOwned: z.record(z.string(), z.number().int().min(1)).optional(),
  statsMin: z.record(z.string(), z.number()).optional(),
  flagsSet: z.array(z.string()).optional(),
  flagsNotSet: z.array(z.string()).optional(),
  factionRepMin: z.record(z.string(), z.number()).optional(),
}).strict().optional();

export type Requirements = z.infer<typeof requirementsSchema>;

// ─── Rewards (Universal Pattern) ─────────────────────────────────────────────

export const rewardsSchema = z.object({
  xp: z.number().int().min(0).optional(),
  gold: z.number().int().min(0).optional(),
  items: z.record(z.string(), z.number().int().min(1)).optional(),
  effects: z.array(z.string()).optional(),
  setFlags: z.array(z.string()).optional(),
  clearFlags: z.array(z.string()).optional(),
  factionRep: z.record(z.string(), z.number()).optional(),
  unlockQuests: z.array(z.string()).optional(),
}).strict().optional();

export type Rewards = z.infer<typeof rewardsSchema>;
