/**
 * Wizard slice — manages wizard progression, per-step data, and open/close state.
 */

import type { StateCreator } from 'zustand';
import {
  WIZARD_STEPS,
  type WizardStepId,
  type WizardStepData,
} from '@/types/wizardTypes';

export interface WizardSlice {
  /** Whether the wizard overlay is visible. */
  wizardOpen: boolean;
  /** Current step index (0-based into WIZARD_STEPS). */
  wizardStepIndex: number;
  /** Data collected at each completed step. */
  wizardData: Partial<WizardStepData>;
  /** Whether the wizard has been completed at least once this session. */
  wizardCompleted: boolean;

  /** Current step ID derived from index. */
  currentWizardStep: () => WizardStepId;

  openWizard: () => void;
  closeWizard: () => void;
  /** Move to next step. */
  wizardNext: () => void;
  /** Move to previous step. */
  wizardBack: () => void;
  /** Jump to a specific step by ID. */
  wizardGoTo: (stepId: WizardStepId) => void;
  /** Save data for the current step. */
  setWizardStepData: <K extends WizardStepId>(stepId: K, data: WizardStepData[K]) => void;
  /** Mark wizard as completed and close. */
  finishWizard: () => void;
  /** Reset wizard to initial state (for starting a new adventure). */
  resetWizard: () => void;
}

export const createWizardSlice: StateCreator<WizardSlice, [], [], WizardSlice> = (set, get) => ({
  wizardOpen: false,
  wizardStepIndex: 0,
  wizardData: {},
  wizardCompleted: false,

  currentWizardStep: () => WIZARD_STEPS[get().wizardStepIndex],

  openWizard: () => set({ wizardOpen: true }),
  closeWizard: () => set({ wizardOpen: false }),

  wizardNext: () =>
    set((state) => {
      const nextIndex = Math.min(state.wizardStepIndex + 1, WIZARD_STEPS.length - 1);
      return { wizardStepIndex: nextIndex };
    }),

  wizardBack: () =>
    set((state) => ({
      wizardStepIndex: Math.max(state.wizardStepIndex - 1, 0),
    })),

  wizardGoTo: (stepId) => {
    const index = WIZARD_STEPS.indexOf(stepId);
    if (index >= 0) {
      set({ wizardStepIndex: index });
    }
  },

  setWizardStepData: (stepId, data) =>
    set((state) => ({
      wizardData: { ...state.wizardData, [stepId]: data },
    })),

  finishWizard: () =>
    set({ wizardOpen: false, wizardCompleted: true }),

  resetWizard: () =>
    set({
      wizardOpen: false,
      wizardStepIndex: 0,
      wizardData: {},
      wizardCompleted: false,
    }),
});
