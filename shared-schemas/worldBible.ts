import { z } from 'zod';

export const worldBibleSchema = z.object({
  id: z.string().startsWith('wb_'),
  title: z.string().min(1).max(200),
  premise: z.string().min(10).max(5000),
  themes: z.array(z.string().min(1).max(100)).min(1).max(20),
  tone: z.string().min(1).max(500),
  setting: z.object({
    timePeriod: z.string().min(1).max(200),
    geography: z.string().min(1).max(1000),
    technology: z.string().min(1).max(500).optional(),
    magic: z.string().min(1).max(500).optional(),
  }).strict(),
  factions: z.array(z.object({
    id: z.string().startsWith('fac_'),
    name: z.string().min(1).max(100),
    description: z.string().min(1).max(1000),
    motivation: z.string().min(1).max(500).optional(),
    relations: z.record(z.string(), z.enum(['allied', 'neutral', 'hostile', 'rival'])).optional(),
  }).strict()).optional(),
  keyLocations: z.array(z.object({
    id: z.string().startsWith('loc_'),
    name: z.string().min(1).max(100),
    description: z.string().min(1).max(1000),
    biomeType: z.string().min(1).max(100).optional(),
    controlledBy: z.string().optional(),
  }).strict()).optional(),
  narrativeArchetype: z.enum(['mystery', 'war', 'exploration', 'political', 'custom']).optional(),
}).strict();

export type WorldBible = z.infer<typeof worldBibleSchema>;
