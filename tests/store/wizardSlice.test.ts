/**
 * Tests for the wizard slice.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useStore } from '@/store';
import { WIZARD_STEPS } from '@/types/wizardTypes';

describe('wizardSlice', () => {
  beforeEach(() => {
    // Reset wizard state before each test
    useStore.getState().resetWizard();
  });

  it('starts closed with step index 0', () => {
    const state = useStore.getState();
    expect(state.wizardOpen).toBe(false);
    expect(state.wizardStepIndex).toBe(0);
    expect(state.wizardData).toEqual({});
    expect(state.wizardCompleted).toBe(false);
  });

  it('opens and closes the wizard', () => {
    useStore.getState().openWizard();
    expect(useStore.getState().wizardOpen).toBe(true);

    useStore.getState().closeWizard();
    expect(useStore.getState().wizardOpen).toBe(false);
  });

  it('navigates forward and backward', () => {
    expect(useStore.getState().wizardStepIndex).toBe(0);

    useStore.getState().wizardNext();
    expect(useStore.getState().wizardStepIndex).toBe(1);

    useStore.getState().wizardNext();
    expect(useStore.getState().wizardStepIndex).toBe(2);

    useStore.getState().wizardBack();
    expect(useStore.getState().wizardStepIndex).toBe(1);
  });

  it('clamps navigation at boundaries', () => {
    // Can't go below 0
    useStore.getState().wizardBack();
    expect(useStore.getState().wizardStepIndex).toBe(0);

    // Go to last step
    for (let i = 0; i < WIZARD_STEPS.length + 5; i++) {
      useStore.getState().wizardNext();
    }
    expect(useStore.getState().wizardStepIndex).toBe(WIZARD_STEPS.length - 1);
  });

  it('jumps to a specific step by ID', () => {
    useStore.getState().wizardGoTo('locations');
    expect(useStore.getState().wizardStepIndex).toBe(WIZARD_STEPS.indexOf('locations'));

    useStore.getState().wizardGoTo('prompt');
    expect(useStore.getState().wizardStepIndex).toBe(0);
  });

  it('ignores invalid step IDs in goTo', () => {
    useStore.getState().wizardGoTo('locations');
    const before = useStore.getState().wizardStepIndex;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    useStore.getState().wizardGoTo('nonexistent' as any);
    expect(useStore.getState().wizardStepIndex).toBe(before);
  });

  it('saves and retrieves step data', () => {
    useStore.getState().setWizardStepData('prompt', { userPrompt: 'A dark fantasy world' });
    expect(useStore.getState().wizardData.prompt).toEqual({ userPrompt: 'A dark fantasy world' });

    useStore.getState().setWizardStepData('worldPremise', { worldBibleId: 'wb_dark_realm' });
    expect(useStore.getState().wizardData.worldPremise).toEqual({ worldBibleId: 'wb_dark_realm' });

    useStore.getState().setWizardStepData('factions', { factionIds: ['fac_iron', 'fac_shadow'] });
    expect(useStore.getState().wizardData.factions).toEqual({ factionIds: ['fac_iron', 'fac_shadow'] });
  });

  it('overwrites existing step data on re-save', () => {
    useStore.getState().setWizardStepData('prompt', { userPrompt: 'first' });
    useStore.getState().setWizardStepData('prompt', { userPrompt: 'second' });
    expect(useStore.getState().wizardData.prompt?.userPrompt).toBe('second');
  });

  it('finishes the wizard', () => {
    useStore.getState().openWizard();
    useStore.getState().finishWizard();

    const state = useStore.getState();
    expect(state.wizardOpen).toBe(false);
    expect(state.wizardCompleted).toBe(true);
  });

  it('resets wizard to initial state', () => {
    useStore.getState().openWizard();
    useStore.getState().wizardNext();
    useStore.getState().wizardNext();
    useStore.getState().setWizardStepData('prompt', { userPrompt: 'test' });
    useStore.getState().finishWizard();

    useStore.getState().resetWizard();
    const state = useStore.getState();
    expect(state.wizardOpen).toBe(false);
    expect(state.wizardStepIndex).toBe(0);
    expect(state.wizardData).toEqual({});
    expect(state.wizardCompleted).toBe(false);
  });

  it('currentWizardStep returns correct step ID', () => {
    expect(useStore.getState().currentWizardStep()).toBe('prompt');

    useStore.getState().wizardNext();
    expect(useStore.getState().currentWizardStep()).toBe('worldPremise');

    useStore.getState().wizardGoTo('quests');
    expect(useStore.getState().currentWizardStep()).toBe('quests');
  });
});
