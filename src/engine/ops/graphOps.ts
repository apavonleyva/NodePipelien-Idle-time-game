/**
 * GraphOp vocabulary — the typed set of operations the LLM can propose.
 * Zod schemas are the source of truth; TypeScript types are derived via z.infer.
 *
 * The LLM returns: { ops: GraphOp[], explanation: string }
 * Each op is validated here before being shown to the user.
 */

import { z } from 'zod';

// ─── Individual Op Schemas ───────────────────────────────────────────────────

export const AddNodeOpSchema = z.object({
  op: z.literal('addNode'),
  /** Entity type key (must exist in entityTypeRegistry). */
  entityType: z.string().min(1),
  /** Graph layer for the node. */
  layer: z.string().min(1),
  /** Canvas position — LLM may omit; defaults applied at apply-time. */
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  /** Entity field data (validated against entity schema at apply-time). */
  data: z.record(z.string(), z.unknown()),
});

export const UpdateNodeOpSchema = z.object({
  op: z.literal('updateNode'),
  /** ID of the existing node to update. */
  id: z.string().min(1),
  /** Fields to merge into node.data. */
  dataPatch: z.record(z.string(), z.unknown()),
});

export const DeleteNodeOpSchema = z.object({
  op: z.literal('deleteNode'),
  /** ID of the node to remove. */
  id: z.string().min(1),
});

export const AddEdgeOpSchema = z.object({
  op: z.literal('addEdge'),
  /** Source node ID. */
  from: z.string().min(1),
  /** Target node ID. */
  to: z.string().min(1),
  /** Human-readable edge label. */
  label: z.string().optional(),
});

export const DeleteEdgeOpSchema = z.object({
  op: z.literal('deleteEdge'),
  /** Edge ID to remove. */
  id: z.string().min(1),
});

// ─── Discriminated Union ─────────────────────────────────────────────────────

export const GraphOpSchema = z.discriminatedUnion('op', [
  AddNodeOpSchema,
  UpdateNodeOpSchema,
  DeleteNodeOpSchema,
  AddEdgeOpSchema,
  DeleteEdgeOpSchema,
]);

/** The full response the LLM must return for a chat turn. */
export const GraphOpsResponseSchema = z.object({
  ops: z.array(GraphOpSchema),
  /** Plain-English explanation of what the ops accomplish. */
  explanation: z.string(),
});

// ─── TypeScript Types ────────────────────────────────────────────────────────

export type AddNodeOp = z.infer<typeof AddNodeOpSchema>;
export type UpdateNodeOp = z.infer<typeof UpdateNodeOpSchema>;
export type DeleteNodeOp = z.infer<typeof DeleteNodeOpSchema>;
export type AddEdgeOp = z.infer<typeof AddEdgeOpSchema>;
export type DeleteEdgeOp = z.infer<typeof DeleteEdgeOpSchema>;
export type GraphOp = z.infer<typeof GraphOpSchema>;
export type GraphOpsResponse = z.infer<typeof GraphOpsResponseSchema>;
