import { z } from 'zod';

export const npcSchema = z.object({
  id: z.string().startsWith('npc_'),
  name: z.string().min(1).max(100),
  title: z.string().max(100).optional(),
  description: z.string().min(1).max(2000),
  personality: z.string().max(1000).optional(),
  factionId: z.string().optional(),
  homeLocationId: z.string().optional(),
  spriteUrl: z.string().optional(),
  animationUrl: z.string().optional(),
  dialogTreeId: z.string().optional(),
}).strict();

export type NPC = z.infer<typeof npcSchema>;
