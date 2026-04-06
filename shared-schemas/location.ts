import { z } from 'zod';

export const locationSchema = z.object({
  id: z.string().startsWith('loc_'),
  name: z.string().min(1).max(100),
  description: z.string().min(1).max(2000),
  biomeType: z.string().min(1).max(100).optional(),
  controlledBy: z.string().optional(),
  parentLocationId: z.string().optional(),
  spriteUrl: z.string().optional(),
}).strict();

export type Location = z.infer<typeof locationSchema>;
