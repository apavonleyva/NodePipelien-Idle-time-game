/**
 * Root Zustand store combining all slices.
 */

import { create } from 'zustand';
import { createGraphSlice, type GraphSlice } from './graphSlice';
import { createLayerSlice, type LayerSlice } from './layerSlice';
import { createSelectionSlice, type SelectionSlice } from './selectionSlice';
import { createLLMSlice, type LLMSlice } from './llmSlice';
import { createImageSlice, type ImageSlice } from './imageSlice';
import { createWizardSlice, type WizardSlice } from './wizardSlice';

export type AppStore = GraphSlice & LayerSlice & SelectionSlice & LLMSlice & ImageSlice & WizardSlice;

export const useStore = create<AppStore>()((...args) => ({
  ...createGraphSlice(...args),
  ...createLayerSlice(...args),
  ...createSelectionSlice(...args),
  ...createLLMSlice(...args),
  ...createImageSlice(...args),
  ...createWizardSlice(...args),
}));
