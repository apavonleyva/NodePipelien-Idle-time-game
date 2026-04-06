/**
 * WizardRoot — modal overlay that walks the user through adventure creation.
 * Renders a progress bar, step content, and back/next/skip navigation.
 */

import { useStore } from '@/store';
import { WIZARD_STEPS, WIZARD_STEP_META } from '@/types/wizardTypes';
import { PromptStep } from './steps/PromptStep';
import { WorldPremiseStep } from './steps/WorldPremiseStep';
import { FactionsStep } from './steps/FactionsStep';
import { LocationsStep } from './steps/LocationsStep';
import { NPCsStep } from './steps/NPCsStep';
import { NarrativeStep } from './steps/NarrativeStep';
import { QuestsStep } from './steps/QuestsStep';

const STEP_COMPONENTS: Record<string, React.FC> = {
  prompt: PromptStep,
  worldPremise: WorldPremiseStep,
  factions: FactionsStep,
  locations: LocationsStep,
  npcs: NPCsStep,
  narrative: NarrativeStep,
  quests: QuestsStep,
};

export function WizardRoot(): JSX.Element | null {
  const wizardOpen = useStore((s) => s.wizardOpen);
  const stepIndex = useStore((s) => s.wizardStepIndex);
  const wizardNext = useStore((s) => s.wizardNext);
  const wizardBack = useStore((s) => s.wizardBack);
  const finishWizard = useStore((s) => s.finishWizard);
  const closeWizard = useStore((s) => s.closeWizard);
  const wizardData = useStore((s) => s.wizardData);

  if (!wizardOpen) return null;

  const currentStepId = WIZARD_STEPS[stepIndex];
  const meta = WIZARD_STEP_META[currentStepId];
  const StepComponent = STEP_COMPONENTS[currentStepId];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === WIZARD_STEPS.length - 1;
  const progress = ((stepIndex + 1) / WIZARD_STEPS.length) * 100;

  /** Check if the current step has enough data to proceed. */
  const canProceed = (): boolean => {
    if (currentStepId === 'prompt') {
      return Boolean(wizardData.prompt?.userPrompt?.trim());
    }
    if (currentStepId === 'worldPremise') {
      return Boolean(wizardData.worldPremise?.worldBibleId);
    }
    // For multi-item steps, check minimum count
    const stepData = wizardData[currentStepId];
    if (!stepData) return meta.minItems === 0;
    const ids = Object.values(stepData).find(Array.isArray) as string[] | undefined;
    return ids ? ids.length >= meta.minItems : meta.minItems === 0;
  };

  const handleNext = () => {
    if (isLastStep) {
      finishWizard();
    } else {
      wizardNext();
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.7)' }}>
      <div className="rounded-xl shadow-2xl flex flex-col"
        style={{
          backgroundColor: 'var(--game-bg-surface)',
          border: '1px solid var(--game-border)',
          width: 'min(900px, 95vw)',
          maxHeight: '90vh',
        }}>

        {/* Header + Progress */}
        <div className="px-6 pt-5 pb-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold" style={{ color: 'var(--game-text-primary)' }}>
              Adventure Wizard
            </h2>
            <button
              className="px-3 py-1 text-sm rounded transition-colors"
              style={{ color: 'var(--game-text-muted)' }}
              onClick={closeWizard}
            >
              Close
            </button>
          </div>

          {/* Step progress bar */}
          <div className="flex items-center gap-1 mb-2">
            {WIZARD_STEPS.map((id, i) => {
              const isActive = i === stepIndex;
              const isDone = i < stepIndex;
              return (
                <div key={id} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full h-1.5 rounded-full transition-colors"
                    style={{
                      backgroundColor: isDone
                        ? 'var(--game-accent)'
                        : isActive
                          ? 'var(--game-accent)'
                          : 'var(--game-bg-elevated)',
                      opacity: isActive ? 1 : isDone ? 0.7 : 0.3,
                    }}
                  />
                  <span
                    className="text-[10px] leading-none"
                    style={{
                      color: isActive ? 'var(--game-accent)' : 'var(--game-text-muted)',
                      fontWeight: isActive ? 600 : 400,
                    }}
                  >
                    {WIZARD_STEP_META[id].label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Current step info */}
          <p className="text-sm" style={{ color: 'var(--game-text-secondary)' }}>
            Step {stepIndex + 1} of {WIZARD_STEPS.length}: {meta.description}
          </p>
        </div>

        {/* Step content area */}
        <div className="flex-1 overflow-y-auto px-6 py-4" style={{ minHeight: '300px' }}>
          {StepComponent && <StepComponent />}
        </div>

        {/* Footer navigation */}
        <div className="flex items-center justify-between px-6 py-4 border-t"
          style={{ borderColor: 'var(--game-border)' }}>
          <button
            className="px-4 py-2 text-sm rounded transition-colors"
            style={{
              backgroundColor: 'var(--game-bg-elevated)',
              color: 'var(--game-text-primary)',
              opacity: isFirstStep ? 0.4 : 1,
            }}
            onClick={wizardBack}
            disabled={isFirstStep}
          >
            Back
          </button>

          <div className="flex gap-2">
            {!isFirstStep && !isLastStep && meta.minItems > 0 && (
              <button
                className="px-4 py-2 text-sm rounded transition-colors"
                style={{
                  backgroundColor: 'var(--game-bg-elevated)',
                  color: 'var(--game-text-muted)',
                }}
                onClick={wizardNext}
              >
                Skip
              </button>
            )}
            <button
              className="px-5 py-2 text-sm font-semibold rounded transition-colors"
              style={{
                backgroundColor: canProceed() ? 'var(--game-accent)' : 'var(--game-bg-elevated)',
                color: canProceed() ? 'var(--game-bg-base)' : 'var(--game-text-muted)',
              }}
              onClick={handleNext}
              disabled={!canProceed()}
            >
              {isLastStep ? 'Finish' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
