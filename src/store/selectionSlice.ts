/**
 * Selection slice — tracks which node is currently selected on the canvas.
 */

import type { StateCreator } from 'zustand';

export interface SelectionSlice {
  selectedNodeId: string | null;
  selectNode: (id: string | null) => void;
}

export const createSelectionSlice: StateCreator<SelectionSlice, [], [], SelectionSlice> = (set) => ({
  selectedNodeId: null,
  selectNode: (id) => set({ selectedNodeId: id }),
});
