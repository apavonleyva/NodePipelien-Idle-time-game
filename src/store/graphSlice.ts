/**
 * Graph slice — stores all nodes and edges for the adventure graph.
 * Includes undo/redo stack and store invariant assertions.
 */

import type { StateCreator } from 'zustand';
import type { GraphNode, GraphEdge } from '@/types/nodeTypes';
import { eventBus } from '@/core/eventBus';
import { appConfig } from '@config/app.config';

export interface GraphSlice {
  nodes: GraphNode[];
  edges: GraphEdge[];
  undoStack: Array<{ nodes: GraphNode[]; edges: GraphEdge[] }>;
  redoStack: Array<{ nodes: GraphNode[]; edges: GraphEdge[] }>;

  addNode: (node: GraphNode) => void;
  updateNode: (id: string, patch: Partial<GraphNode>) => void;
  removeNode: (id: string) => void;
  addEdge: (edge: GraphEdge) => void;
  updateEdge: (id: string, patch: Partial<GraphEdge>) => void;
  removeEdge: (id: string) => void;
  undo: () => void;
  redo: () => void;
  loadGraph: (nodes: GraphNode[], edges: GraphEdge[]) => void;
}

function pushUndo(
  state: { nodes: GraphNode[]; edges: GraphEdge[]; undoStack: Array<{ nodes: GraphNode[]; edges: GraphEdge[] }>; redoStack: Array<{ nodes: GraphNode[]; edges: GraphEdge[] }> },
): void {
  state.undoStack = [
    ...state.undoStack.slice(-(appConfig.validation.maxUndoSteps - 1)),
    { nodes: [...state.nodes], edges: [...state.edges] },
  ];
  state.redoStack = [];
}

/** Dev-mode invariant check after every mutation. */
function assertInvariants(state: { nodes: GraphNode[]; edges: GraphEdge[] }): void {
  if (import.meta.env.DEV) {
    const nodeIds = new Set(state.nodes.map((n) => n.id));
    // Every node must have a layer
    for (const node of state.nodes) {
      if (!node.layer) {
        console.error(`[Invariant] Node "${node.id}" has no layer`);
      }
      if (!node.entityType) {
        console.error(`[Invariant] Node "${node.id}" has no entityType`);
      }
    }
    // Every edge must reference existing nodes
    for (const edge of state.edges) {
      if (!nodeIds.has(edge.from)) {
        console.error(`[Invariant] Edge "${edge.id}" references missing source "${edge.from}"`);
      }
      if (!nodeIds.has(edge.to)) {
        console.error(`[Invariant] Edge "${edge.id}" references missing target "${edge.to}"`);
      }
    }
  }
}

export const createGraphSlice: StateCreator<GraphSlice, [], [], GraphSlice> = (set) => ({
  nodes: [],
  edges: [],
  undoStack: [],
  redoStack: [],

  addNode: (node) =>
    set((state) => {
      pushUndo(state);
      const newState = { ...state, nodes: [...state.nodes, node] };
      assertInvariants(newState);
      eventBus.emit('node.created', { nodeId: node.id, entityType: node.entityType });
      return newState;
    }),

  updateNode: (id, patch) =>
    set((state) => {
      pushUndo(state);
      const newState = {
        ...state,
        nodes: state.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
      };
      assertInvariants(newState);
      eventBus.emit('node.updated', { nodeId: id, patch: patch as Record<string, unknown> });
      return newState;
    }),

  removeNode: (id) =>
    set((state) => {
      pushUndo(state);
      const newState = {
        ...state,
        nodes: state.nodes.filter((n) => n.id !== id),
        edges: state.edges.filter((e) => e.from !== id && e.to !== id),
      };
      assertInvariants(newState);
      eventBus.emit('node.deleted', { nodeId: id });
      return newState;
    }),

  addEdge: (edge) =>
    set((state) => {
      pushUndo(state);
      const newState = { ...state, edges: [...state.edges, edge] };
      assertInvariants(newState);
      eventBus.emit('edge.added', { edgeId: edge.id, from: edge.from, to: edge.to });
      return newState;
    }),

  updateEdge: (id, patch) =>
    set((state) => {
      pushUndo(state);
      const newState = {
        ...state,
        edges: state.edges.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      };
      assertInvariants(newState);
      eventBus.emit('edge.added', { edgeId: id, from: '', to: '' });
      return newState;
    }),

  removeEdge: (id) =>
    set((state) => {
      pushUndo(state);
      const newState = {
        ...state,
        edges: state.edges.filter((e) => e.id !== id),
      };
      assertInvariants(newState);
      const removed = state.edges.find((e) => e.id === id);
      if (removed) {
        eventBus.emit('edge.removed', { edgeId: id });
      }
      return newState;
    }),

  undo: () =>
    set((state) => {
      if (state.undoStack.length === 0) return state;
      const prev = state.undoStack[state.undoStack.length - 1];
      return {
        ...state,
        nodes: prev.nodes,
        edges: prev.edges,
        undoStack: state.undoStack.slice(0, -1),
        redoStack: [...state.redoStack, { nodes: state.nodes, edges: state.edges }],
      };
    }),

  redo: () =>
    set((state) => {
      if (state.redoStack.length === 0) return state;
      const next = state.redoStack[state.redoStack.length - 1];
      return {
        ...state,
        nodes: next.nodes,
        edges: next.edges,
        redoStack: state.redoStack.slice(0, -1),
        undoStack: [...state.undoStack, { nodes: state.nodes, edges: state.edges }],
      };
    }),

  loadGraph: (nodes, edges) =>
    set((state) => {
      pushUndo(state);
      const newState = { ...state, nodes, edges };
      assertInvariants(newState);
      return newState;
    }),
});
