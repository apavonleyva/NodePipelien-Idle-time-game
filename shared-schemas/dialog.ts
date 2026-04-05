import { z } from 'zod';
import { requirementsSchema, rewardsSchema } from './common';

export const dialogLineSchema = z.object({
  id: z.string().startsWith('dl_'),
  npcId: z.string(),
  text: z.string().min(1).max(2000),
  reveals: z.array(z.string()).optional(),
  setsFlag: z.string().optional(),
  triggersQuest: z.string().optional(),
}).strict();

export type DialogLine = z.infer<typeof dialogLineSchema>;

export const playerResponseSchema = z.object({
  text: z.string().min(1).max(500),
  fromLineId: z.string(),
  toLineId: z.string(),
  condition: requirementsSchema,
  rewards: rewardsSchema,
}).strict();

export type PlayerResponse = z.infer<typeof playerResponseSchema>;

export const dialogTreeSchema = z.object({
  npcId: z.string(),
  entryLineId: z.string(),
  lines: z.array(dialogLineSchema),
  responses: z.array(playerResponseSchema),
}).strict();

export type DialogTree = z.infer<typeof dialogTreeSchema>;
