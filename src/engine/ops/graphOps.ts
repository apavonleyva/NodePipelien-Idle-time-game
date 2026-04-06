/**
 * GraphOp — immutable operations on the canvas graph state.
 *
 * Each op is a plain object validated by a Zod schema.
 * applyOp() returns a new GraphState (never mutates).
 */

import { z } from 'zod'

// ─── Graph state ─────────────────────────────────────────────────────────────

export interface GraphNode {
  id: string
  type: string
  data: Record<string, unknown>
}

export interface GraphEdge {
  id: string
  source: string
  target: string
}

export interface GraphState {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

// ─── Op schemas ───────────────────────────────────────────────────────────────

export const AddNodeOpSchema = z.object({
  kind: z.literal('addNode'),
  node: z.object({
    id: z.string().min(1, 'Node id is required'),
    type: z.string().min(1, 'Node type is required'),
    data: z.record(z.string(), z.unknown()),
  }),
})

export const UpdateNodeOpSchema = z.object({
  kind: z.literal('updateNode'),
  id: z.string().min(1, 'Node id is required'),
  data: z.record(z.string(), z.unknown()),
})

export const DeleteNodeOpSchema = z.object({
  kind: z.literal('deleteNode'),
  id: z.string().min(1, 'Node id is required'),
})

export const AddEdgeOpSchema = z.object({
  kind: z.literal('addEdge'),
  edge: z.object({
    id: z.string().min(1, 'Edge id is required'),
    source: z.string().min(1, 'Source node id is required'),
    target: z.string().min(1, 'Target node id is required'),
  }),
})

export const DeleteEdgeOpSchema = z.object({
  kind: z.literal('deleteEdge'),
  id: z.string().min(1, 'Edge id is required'),
})

export const GraphOpSchema = z.discriminatedUnion('kind', [
  AddNodeOpSchema,
  UpdateNodeOpSchema,
  DeleteNodeOpSchema,
  AddEdgeOpSchema,
  DeleteEdgeOpSchema,
])

export type AddNodeOp    = z.infer<typeof AddNodeOpSchema>
export type UpdateNodeOp = z.infer<typeof UpdateNodeOpSchema>
export type DeleteNodeOp = z.infer<typeof DeleteNodeOpSchema>
export type AddEdgeOp    = z.infer<typeof AddEdgeOpSchema>
export type DeleteEdgeOp = z.infer<typeof DeleteEdgeOpSchema>
export type GraphOp      = z.infer<typeof GraphOpSchema>

// ─── Apply ────────────────────────────────────────────────────────────────────

/**
 * Apply a GraphOp to the current state, returning a new state.
 * Never mutates the input state.
 */
export function applyOp(state: GraphState, op: GraphOp): GraphState {
  switch (op.kind) {
    case 'addNode':
      // Idempotent: skip if id already exists
      if (state.nodes.some(n => n.id === op.node.id)) return state
      return { ...state, nodes: [...state.nodes, op.node as GraphNode] }

    case 'updateNode':
      return {
        ...state,
        nodes: state.nodes.map(n =>
          n.id === op.id ? { ...n, data: { ...n.data, ...op.data } } : n,
        ),
      }

    case 'deleteNode':
      return {
        ...state,
        nodes: state.nodes.filter(n => n.id !== op.id),
        // Also remove dangling edges
        edges: state.edges.filter(e => e.source !== op.id && e.target !== op.id),
      }

    case 'addEdge':
      if (state.edges.some(e => e.id === op.edge.id)) return state
      return { ...state, edges: [...state.edges, op.edge as GraphEdge] }

    case 'deleteEdge':
      return { ...state, edges: state.edges.filter(e => e.id !== op.id) }
  }
}
