import { z } from 'zod';
import { requirementsSchema, rewardsSchema } from './common';

export const narrativeNodeTypeSchema = z.enum([
  'problem',
  'investigation',
  'discovery',
  'choice',
  'consequence',
  'climax',
  'resolution',
]);

export type NarrativeNodeType = z.infer<typeof narrativeNodeTypeSchema>;

export const narrativeNodeSchema = z.object({
  id: z.string().startsWith('node_'),
  type: narrativeNodeTypeSchema,
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(2000),
  npcId: z.string().optional(),
  locationId: z.string().optional(),
  factionId: z.string().optional(),
  objective: z.string().max(500).optional(),
  reveals: z.array(z.string()).optional(),
  questId: z.string().optional(),
  entryRewards: rewardsSchema,
}).strict();

export type NarrativeNode = z.infer<typeof narrativeNodeSchema>;

export const narrativeEdgeSchema = z.object({
  from: z.string(),
  to: z.string(),
  condition: requirementsSchema,
  label: z.string().max(200).optional(),
}).strict();

export type NarrativeEdge = z.infer<typeof narrativeEdgeSchema>;

export const narrativeGraphSchema = z.object({
  id: z.string().startsWith('ng_'),
  archetype: z.enum(['mystery', 'war', 'exploration', 'political', 'custom']),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  startNodeId: z.string(),
  nodes: z.array(narrativeNodeSchema),
  edges: z.array(narrativeEdgeSchema),
}).strict();

export type NarrativeGraph = z.infer<typeof narrativeGraphSchema>;
