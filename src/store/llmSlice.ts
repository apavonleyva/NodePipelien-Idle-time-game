/**
 * LLM slice — manages provider config, in-flight requests, and option picking state.
 */

import type { StateCreator } from 'zustand';
import type { LLMPort } from '@/core/ports/LLMPort';
import { mockProvider } from '@/llm/providers/mock.provider';

export interface LLMSlice {
  /** Active LLM provider. */
  activeProvider: LLMPort;
  /** Provider config for the settings dialog. */
  providerConfig: {
    ollamaUrl: string;
    lmStudioUrl: string;
    defaultModel: string;
  };
  /** Whether an LLM request is currently in flight. */
  isGenerating: boolean;
  /** The options currently being presented to the user. */
  pendingOptions: unknown[] | null;
  /** Entity type of the pending options. */
  pendingEntityType: string | null;
  /** Context for the generation (e.g., position on canvas). */
  pendingContext: Record<string, unknown> | null;
  /** Error message from the last failed generation. */
  lastError: string | null;

  setActiveProvider: (provider: LLMPort) => void;
  setProviderConfig: (config: Partial<LLMSlice['providerConfig']>) => void;
  startGeneration: (entityType: string, context: Record<string, unknown>) => void;
  setOptions: (options: unknown[]) => void;
  setGenerationError: (error: string) => void;
  clearOptions: () => void;
}

export const createLLMSlice: StateCreator<LLMSlice, [], [], LLMSlice> = (set) => ({
  activeProvider: mockProvider,
  providerConfig: {
    ollamaUrl: 'http://127.0.0.1:11434',
    lmStudioUrl: 'http://127.0.0.1:1234',
    defaultModel: '',
  },
  isGenerating: false,
  pendingOptions: null,
  pendingEntityType: null,
  pendingContext: null,
  lastError: null,

  setActiveProvider: (provider) => set({ activeProvider: provider }),

  setProviderConfig: (config) =>
    set((state) => ({
      providerConfig: { ...state.providerConfig, ...config },
    })),

  startGeneration: (entityType, context) =>
    set({
      isGenerating: true,
      pendingEntityType: entityType,
      pendingContext: context,
      pendingOptions: null,
      lastError: null,
    }),

  setOptions: (options) =>
    set({ pendingOptions: options, isGenerating: false }),

  setGenerationError: (error) =>
    set({ lastError: error, isGenerating: false }),

  clearOptions: () =>
    set({
      pendingOptions: null,
      pendingEntityType: null,
      pendingContext: null,
      lastError: null,
    }),
});
