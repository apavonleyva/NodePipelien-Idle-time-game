/**
 * Root Zustand store combining all slices.
 */

import { create } from 'zustand';
import { createGraphSlice, type GraphSlice } from './graphSlice';
import { createLayerSlice, type LayerSlice } from './layerSlice';
import { createSelectionSlice, type SelectionSlice } from './selectionSlice';

export type AppStore = GraphSlice & LayerSlice & SelectionSlice;

export const useStore = create<AppStore>()((...args) => ({
  ...createGraphSlice(...args),
  ...createLayerSlice(...args),
  ...createSelectionSlice(...args),
}));
