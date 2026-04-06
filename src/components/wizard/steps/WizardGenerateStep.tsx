/**
 * WizardGenerateStep — shared UI for wizard steps that generate + pick entities.
 * Each entity step passes its entity type and context builder; this component
 * handles the generate button, option cards, accepted list, and "add more" flow.
 */

import { useState } from 'react';
import { useWizardGeneration } from '@/hooks/useWizardGeneration';
import { WIZARD_STEP_META, type WizardStepId } from '@/types/wizardTypes';

interface WizardGenerateStepProps {
  stepId: WizardStepId;
  entityType: string;
  buildContext: () => Record<string, unknown>;
  /** Render extra fields from an option for display. */
  renderOptionDetail?: (option: Record<string, unknown>) => React.ReactNode;
}

export function WizardGenerateStep(props: WizardGenerateStepProps): JSX.Element {
  const { stepId, entityType, buildContext, renderOptionDetail } = props;
  const meta = WIZARD_STEP_META[stepId];
  const { options, accepted, isGenerating, error, generate, accept } = useWizardGeneration({
    stepId,
    entityType,
    buildContext,
  });
  const [hint, setHint] = useState('');

  const canAddMore = accepted.length < meta.maxItems;

  return (
    <div className="flex flex-col gap-4">
      {/* Accepted items */}
      {accepted.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--game-text-muted)' }}>
            Accepted ({accepted.length})
          </h4>
          <div className="flex flex-wrap gap-2">
            {accepted.map((item) => (
              <div
                key={item.id}
                className="px-3 py-1.5 rounded-lg text-xs"
                style={{
                  backgroundColor: 'var(--game-accent)',
                  color: 'var(--game-bg-base)',
                  fontWeight: 600,
                }}
              >
                {(item.data.title ?? item.data.name ?? item.id) as string}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Generate controls */}
      {canAddMore && (
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-lg px-3 py-2 text-sm focus:outline-none"
            style={{
              backgroundColor: 'var(--game-bg-elevated)',
              color: 'var(--game-text-primary)',
              border: '1px solid var(--game-border)',
            }}
            placeholder={`Optional hint for generation (e.g., "a mysterious guild")...`}
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !isGenerating) {
                generate(hint || undefined);
              }
            }}
          />
          <button
            className="px-4 py-2 text-sm font-semibold rounded-lg transition-colors"
            style={{
              backgroundColor: isGenerating ? 'var(--game-bg-elevated)' : 'var(--game-accent)',
              color: isGenerating ? 'var(--game-text-muted)' : 'var(--game-bg-base)',
            }}
            onClick={() => generate(hint || undefined)}
            disabled={isGenerating}
          >
            {isGenerating ? 'Generating...' : options.length > 0 ? 'Regenerate' : 'Generate'}
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-lg p-3 text-sm"
          style={{ backgroundColor: 'var(--game-error)', color: 'white' }}>
          {error}
        </div>
      )}

      {/* Loading */}
      {isGenerating && (
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="animate-spin inline-block w-6 h-6 border-2 rounded-full mb-2"
              style={{ borderColor: 'var(--game-accent)', borderTopColor: 'transparent' }} />
            <p className="text-xs" style={{ color: 'var(--game-text-muted)' }}>
              Generating 3 options...
            </p>
          </div>
        </div>
      )}

      {/* Option cards */}
      {options.length > 0 && !isGenerating && (
        <div>
          <h4 className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--game-text-muted)' }}>
            Choose one (or more)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {options.map((option, i) => {
              const title = (option.title ?? option.name ?? `Option ${i + 1}`) as string;
              const desc = (option.premise ?? option.description ?? '') as string;

              return (
                <button
                  key={i}
                  className="text-left rounded-lg p-4 transition-all hover:scale-[1.02]"
                  style={{
                    backgroundColor: 'var(--game-bg-elevated)',
                    border: '2px solid var(--game-border)',
                  }}
                  onClick={() => accept(option)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--game-accent)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--game-border)';
                  }}
                >
                  <h3 className="font-semibold text-sm mb-1" style={{ color: 'var(--game-accent)' }}>
                    {title}
                  </h3>
                  <p className="text-xs line-clamp-3 mb-2" style={{ color: 'var(--game-text-secondary)' }}>
                    {desc}
                  </p>
                  {renderOptionDetail?.(option)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Capacity info */}
      {!canAddMore && (
        <p className="text-xs" style={{ color: 'var(--game-text-muted)' }}>
          Maximum of {meta.maxItems} reached. Proceed to the next step.
        </p>
      )}
    </div>
  );
}
