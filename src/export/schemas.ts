/**
 * Zod schemas for all game entity types.
 * Single source of truth for runtime validation — TypeScript types are inferred
 * from these schemas, keeping them in sync automatically.
 */

import { z } from 'zod'

// ─── Shared primitives ───────────────────────────────────────────────────────

export const RequirementsSchema = z.object({
  skills: z.array(z.object({ skillId: z.string(), level: z.number() })).optional(),
  quests: z.array(z.string()).optional(),
  friendship: z.array(z.object({ npcId: z.string(), level: z.number() })).optional(),
  buildings: z.array(z.string()).optional(),
  resources: z.array(z.object({ itemId: z.string(), amount: z.number() })).optional(),
  items: z.array(z.object({ itemId: z.string(), amount: z.number().optional() })).optional(),
  stats: z.array(z.object({ stat: z.string(), value: z.number() })).optional(),
  rebirthCount: z.number().optional(),
  pets: z.array(z.string()).optional(),
  dungeons: z.array(z.string()).optional(),
  biomes: z.array(z.string()).optional(),
  allowedBiomes: z.array(z.string()).optional(),
  flags: z.array(z.string()).optional(),
  level: z.number().optional(),
}).optional()

export const RewardsSchema = z.object({
  skillXp: z.array(z.object({ skillId: z.string(), amount: z.number() })).optional(),
  items: z.array(z.object({ itemId: z.string(), amount: z.number() })).optional(),
  effects: z.array(z.string()).optional(),
  unlockQuests: z.array(z.string()).optional(),
  unlockBuildings: z.array(z.string()).optional(),
  unlockNpcs: z.array(z.string()).optional(),
  unlockBiomes: z.array(z.string()).optional(),
  unlockDungeons: z.array(z.string()).optional(),
  pets: z.array(z.string()).optional(),
  flags: z.array(z.string()).optional(),
  statBonuses: z.array(z.object({
    stat: z.string(),
    value: z.number(),
    type: z.enum(['flat', 'percent']),
  })).optional(),
  soulXp: z.number().optional(),
  gold: z.number().optional(),
})

export const LootTableSchema = z.object({
  guaranteed: z.array(z.object({ itemId: z.string(), amount: z.number() })).optional(),
  random: z.object({
    rolls: z.number(),
    entries: z.array(z.object({
      itemId: z.string(),
      weight: z.number(),
      minAmount: z.number(),
      maxAmount: z.number(),
    })),
  }).optional(),
})

// ─── World Concept ───────────────────────────────────────────────────────────

export const WorldConceptSchema = z.object({
  name: z.string().min(1, 'World name is required'),
  theme: z.string().min(1, 'Theme is required'),
  description: z.string(),
  setting: z.string(),
  tone: z.string(),
  keywords: z.array(z.string()),
})

// ─── Game Config ─────────────────────────────────────────────────────────────

export const GameConfigSchema = z.object({
  gameName: z.string().min(1),
  version: z.string(),
  tickRateMs: z.number().positive(),
  autoSaveIntervalSeconds: z.number().positive(),
  startingBiomeId: z.string().min(1),
  startingStats: z.record(z.string(), z.number()),
  startingInventory: z.array(z.object({ itemId: z.string(), amount: z.number() })),
  primaryCurrencyId: z.string(),
  rebirth: z.object({
    enabled: z.boolean(),
    requirements: RequirementsSchema,
    soulXpFormula: z.object({ base: z.number(), perLevel: z.number() }),
    bonuses: z.array(z.object({
      stat: z.string(),
      valuePerRebirth: z.number(),
      type: z.enum(['flat', 'percent']),
    })),
    resets: z.array(z.string()),
    persists: z.array(z.string()),
  }),
})

// ─── Faction ─────────────────────────────────────────────────────────────────

export const FactionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  alignment: z.string(),
  allies: z.array(z.string()).optional(),
  enemies: z.array(z.string()).optional(),
  bonuses: z.array(z.object({
    stat: z.string(),
    value: z.number(),
    type: z.enum(['flat', 'percent']),
  })).optional(),
})

// ─── Location (Biome) ─────────────────────────────────────────────────────────

export const LocationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  connectedBiomes: z.array(z.string()),
  npcs: z.array(z.string()).optional(),
  dungeons: z.array(z.string()).optional(),
  availableActions: z.array(z.string()).optional(),
  requirements: RequirementsSchema,
  dominantFaction: z.string().optional(),
  tier: z.number().optional(),
})

// ─── NPC ─────────────────────────────────────────────────────────────────────

const DialogueChoiceSchema: z.ZodType<{
  text: string
  nextNodeId?: string
  requirements?: z.infer<typeof RequirementsSchema>
  rewards?: z.infer<typeof RewardsSchema>
}> = z.object({
  text: z.string(),
  nextNodeId: z.string().optional(),
  requirements: RequirementsSchema,
  rewards: RewardsSchema.optional(),
})

const DialogueNodeSchema = z.object({
  nodeId: z.string(),
  text: z.string(),
  speaker: z.string().optional(),
  choices: z.array(DialogueChoiceSchema).optional(),
  nextNodeId: z.string().optional(),
})

const DialogueTreeSchema = z.object({
  treeId: z.string(),
  startNodeId: z.string(),
  nodes: z.array(DialogueNodeSchema),
  repeatable: z.boolean(),
  requirements: RequirementsSchema,
})

export const NpcSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  biomeId: z.string().min(1),
  factionId: z.string().optional(),
  friendshipXpPerInteraction: z.number().nonnegative(),
  friendshipMilestones: z.array(z.object({
    level: z.number(),
    description: z.string(),
    rewards: RewardsSchema,
  })),
  dialogueTrees: z.array(DialogueTreeSchema),
  shop: z.array(z.object({
    itemId: z.string(),
    price: z.number(),
    stock: z.number().optional(),
  })).optional(),
  offersQuests: z.array(z.string()).optional(),
  icon: z.string().optional(),
})

// ─── Narrative Beat (NarrativeGraphDefinition) ───────────────────────────────

const NarrativeNodeDefSchema = z.object({
  id: z.string(),
  type: z.enum(['problem', 'investigation', 'discovery', 'choice', 'consequence', 'resolution']),
  title: z.string(),
  text: z.string(),
  rewards: RewardsSchema.optional(),
})

const NarrativeEdgeSchema = z.object({
  from: z.string(),
  to: z.string(),
  requirements: RequirementsSchema,
  label: z.string().optional(),
})

export const NarrativeBeatSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  startNodeId: z.string().min(1),
  nodes: z.array(NarrativeNodeDefSchema).min(1, 'Narrative graph must have at least one node'),
  edges: z.array(NarrativeEdgeSchema),
})

// ─── Quest ───────────────────────────────────────────────────────────────────

const QuestObjectiveSchema = z.object({
  id: z.string(),
  description: z.string(),
  requirement: RequirementsSchema,
})

export const QuestSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  objectives: z.array(QuestObjectiveSchema).min(1, 'Quest must have at least one objective'),
  rewards: RewardsSchema,
  requirements: RequirementsSchema,
  nextQuests: z.array(z.string()).optional(),
  cooldownSeconds: z.number().optional(),
  repeatable: z.boolean().optional(),
})

// ─── World Bible file wrapper ─────────────────────────────────────────────────

export const WorldBibleFileSchema = z.object({
  schemaVersion: z.string(),
  createdAt: z.number(),
  prompt: z.string(),
  worldConcept: WorldConceptSchema,
  config: GameConfigSchema.nullable(),
})
