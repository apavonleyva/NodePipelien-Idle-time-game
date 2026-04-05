/**
 * Root Zustand store combining all slices.
 */

import { create } from 'zustand';
import { createGraphSlice, type GraphSlice } from './graphSlice';
import { createLayerSlice, type LayerSlice } from './layerSlice';

export type AppStore = GraphSlice & LayerSlice;

export const useStore = create<AppStore>()((...args) => ({
  ...createGraphSlice(...args),
  ...createLayerSlice(...args),
}));
