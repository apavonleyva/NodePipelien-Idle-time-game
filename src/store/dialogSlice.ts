/**
 * Dialog slice — stores per-NPC dialog trees for the DialogSubGraphEditor.
 * Each NPC gets its own mini graph of dialog lines (nodes) and player responses (edges).
 */

import type { StateCreator } from 'zustand';
import type { Requirements, Rewards } from '@shared/common';

/** A dialog line node in the NPC's dialog sub-graph. */
export interface DialogGraphNode {
  id: string;
  position: { x: number; y: number };
  data: {
    npcId: string;
    text: string;
    reveals: string[];
    setsFlag?: string;
    triggersQuest?: string;
  };
}

/** A player response edge connecting two dialog lines. */
export interface DialogGraphEdge {
  id: string;
  from: string;
  to: string;
  responseText: string;
  condition?: Requirements;
  rewards?: Rewards;
}

/** The full dialog tree for one NPC. */
export interface DialogTree {
  npcId: string;
  entryLineId?: string;
  nodes: DialogGraphNode[];
  edges: DialogGraphEdge[];
}

export interface DialogSlice {
  /** Keyed by npcId. */
  dialogTrees: Record<string, DialogTree>;
  /** npcId of the currently open dialog editor, or null if closed. */
  openDialogNpcId: string | null;

  openDialogEditor: (npcId: string) => void;
  closeDialogEditor: () => void;
  /** Ensure a dialog tree exists for the given NPC (no-op if already created). */
  ensureDialogTree: (npcId: string) => void;
  addDialogLine: (npcId: string, node: DialogGraphNode) => void;
  updateDialogNode: (npcId: string, nodeId: string, patch: Partial<DialogGraphNode>) => void;
  removeDialogLine: (npcId: string, nodeId: string) => void;
  addDialogResponse: (npcId: string, edge: DialogGraphEdge) => void;
  removeDialogResponse: (npcId: string, edgeId: string) => void;
  setDialogEntryLine: (npcId: string, lineId: string) => void;
}

export const createDialogSlice: StateCreator<DialogSlice, [], [], DialogSlice> = (set) => ({
  dialogTrees: {},
  openDialogNpcId: null,

  openDialogEditor: (npcId) =>
    set((state) => {
      // Ensure a tree exists when opening
      if (!state.dialogTrees[npcId]) {
        return {
          ...state,
          openDialogNpcId: npcId,
          dialogTrees: {
            ...state.dialogTrees,
            [npcId]: { npcId, nodes: [], edges: [] },
          },
        };
      }
      return { ...state, openDialogNpcId: npcId };
    }),

  closeDialogEditor: () => set((state) => ({ ...state, openDialogNpcId: null })),

  ensureDialogTree: (npcId) =>
    set((state) => {
      if (state.dialogTrees[npcId]) return state;
      return {
        ...state,
        dialogTrees: {
          ...state.dialogTrees,
          [npcId]: { npcId, nodes: [], edges: [] },
        },
      };
    }),

  addDialogLine: (npcId, node) =>
    set((state) => {
      const tree = state.dialogTrees[npcId] ?? { npcId, nodes: [], edges: [] };
      const updatedTree: DialogTree = {
        ...tree,
        nodes: [...tree.nodes, node],
        entryLineId: tree.entryLineId ?? node.id,
      };
      return {
        ...state,
        dialogTrees: { ...state.dialogTrees, [npcId]: updatedTree },
      };
    }),

  updateDialogNode: (npcId, nodeId, patch) =>
    set((state) => {
      const tree = state.dialogTrees[npcId];
      if (!tree) return state;
      const updatedTree: DialogTree = {
        ...tree,
        nodes: tree.nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n)),
      };
      return {
        ...state,
        dialogTrees: { ...state.dialogTrees, [npcId]: updatedTree },
      };
    }),

  removeDialogLine: (npcId, nodeId) =>
    set((state) => {
      const tree = state.dialogTrees[npcId];
      if (!tree) return state;
      const updatedTree: DialogTree = {
        ...tree,
        nodes: tree.nodes.filter((n) => n.id !== nodeId),
        edges: tree.edges.filter((e) => e.from !== nodeId && e.to !== nodeId),
        entryLineId: tree.entryLineId === nodeId ? undefined : tree.entryLineId,
      };
      return {
        ...state,
        dialogTrees: { ...state.dialogTrees, [npcId]: updatedTree },
      };
    }),

  addDialogResponse: (npcId, edge) =>
    set((state) => {
      const tree = state.dialogTrees[npcId] ?? { npcId, nodes: [], edges: [] };
      const updatedTree: DialogTree = {
        ...tree,
        edges: [...tree.edges, edge],
      };
      return {
        ...state,
        dialogTrees: { ...state.dialogTrees, [npcId]: updatedTree },
      };
    }),

  removeDialogResponse: (npcId, edgeId) =>
    set((state) => {
      const tree = state.dialogTrees[npcId];
      if (!tree) return state;
      const updatedTree: DialogTree = {
        ...tree,
        edges: tree.edges.filter((e) => e.id !== edgeId),
      };
      return {
        ...state,
        dialogTrees: { ...state.dialogTrees, [npcId]: updatedTree },
      };
    }),

  setDialogEntryLine: (npcId, lineId) =>
    set((state) => {
      const tree = state.dialogTrees[npcId];
      if (!tree) return state;
      return {
        ...state,
        dialogTrees: { ...state.dialogTrees, [npcId]: { ...tree, entryLineId: lineId } },
      };
    }),
});
