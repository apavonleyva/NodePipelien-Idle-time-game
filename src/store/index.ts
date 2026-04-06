/**
 * Root Zustand store combining all slices.
 */

import { create } from 'zustand';
import { createGraphSlice, type GraphSlice } from './graphSlice';
import { createLayerSlice, type LayerSlice } from './layerSlice';
import { createSelectionSlice, type SelectionSlice } from './selectionSlice';
import { createLLMSlice, type LLMSlice } from './llmSlice';
import { createImageSlice, type ImageSlice } from './imageSlice';
import { createImageGenSlice, type ImageGenSlice } from './imageGenSlice';
import { createWizardSlice, type WizardSlice } from './wizardSlice';
import { createChatSlice, type ChatSlice } from './chatSlice';
import { createDialogSlice, type DialogSlice } from './dialogSlice';
import { createExportSlice, type ExportSlice } from './exportSlice';

export type AppStore = GraphSlice & LayerSlice & SelectionSlice & LLMSlice & ImageSlice & ImageGenSlice & WizardSlice & ChatSlice & DialogSlice & ExportSlice;

export const useStore = create<AppStore>()((...args) => ({
  ...createGraphSlice(...args),
  ...createLayerSlice(...args),
  ...createSelectionSlice(...args),
  ...createLLMSlice(...args),
  ...createImageSlice(...args),
  ...createImageGenSlice(...args),
  ...createWizardSlice(...args),
  ...createChatSlice(...args),
  ...createDialogSlice(...args),
  ...createExportSlice(...args),
}));
