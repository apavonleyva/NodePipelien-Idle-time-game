import { z } from 'zod';

export const factionSchema = z.object({
  id: z.string().startsWith('fac_'),
  name: z.string().min(1).max(100),
  description: z.string().min(1).max(2000),
  motivation: z.string().min(1).max(500).optional(),
  relations: z.record(z.string(), z.enum(['allied', 'neutral', 'hostile', 'rival'])).optional(),
  spriteUrl: z.string().optional(),
}).strict();

export type Faction = z.infer<typeof factionSchema>;
