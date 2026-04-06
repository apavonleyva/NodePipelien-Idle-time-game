/**
 * WorldPremiseStep — generate and pick a world bible.
 */

import { useCallback } from 'react';
import { useStore } from '@/store';
import { WizardGenerateStep } from './WizardGenerateStep';

export function WorldPremiseStep(): JSX.Element {
  const wizardData = useStore((s) => s.wizardData);

  const buildContext = useCallback(() => ({
    userPrompt: wizardData.prompt?.userPrompt ?? '',
  }), [wizardData.prompt]);

  return (
    <WizardGenerateStep
      stepId="worldPremise"
      entityType="worldBible"
      buildContext={buildContext}
      renderOptionDetail={(option) => {
        const themes = option.themes as string[] | undefined;
        if (!themes?.length) return null;
        return (
          <div className="flex flex-wrap gap-1">
            {themes.slice(0, 4).map((t) => (
              <span key={t} className="px-1.5 py-0.5 rounded text-[10px]"
                style={{ backgroundColor: 'var(--game-bg-surface)', color: 'var(--game-text-muted)' }}>
                {t}
              </span>
            ))}
          </div>
        );
      }}
    />
  );
}
