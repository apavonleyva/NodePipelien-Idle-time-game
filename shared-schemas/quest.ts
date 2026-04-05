import { z } from 'zod';
import { requirementsSchema, rewardsSchema } from './common';

export const questObjectiveTypeSchema = z.enum([
  'kill', 'collect', 'deliver', 'talk', 'explore', 'craft', 'custom',
]);

export const questObjectiveSchema = z.object({
  description: z.string().min(1).max(500),
  type: questObjectiveTypeSchema,
  targetId: z.string().optional(),
  quantity: z.number().int().min(1).optional(),
}).strict();

export const questSchema = z.object({
  id: z.string().startsWith('quest_'),
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(2000),
  npcGiverId: z.string().optional(),
  narrativeBeatId: z.string().optional(),
  requirements: requirementsSchema,
  objectives: z.array(questObjectiveSchema).min(1),
  rewards: rewardsSchema,
  isRepeatable: z.boolean().optional(),
}).strict();

export type Quest = z.infer<typeof questSchema>;
