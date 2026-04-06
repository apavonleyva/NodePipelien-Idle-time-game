/**
 * FactionsStep — generate factions based on world premise.
 */

import { useCallback } from 'react';
import { useStore } from '@/store';
import { WizardGenerateStep } from './WizardGenerateStep';

export function FactionsStep(): JSX.Element {
  const wizardData = useStore((s) => s.wizardData);
  const nodes = useStore((s) => s.nodes);

  const buildContext = useCallback(() => {
    const worldNode = nodes.find((n) => n.id === wizardData.worldPremise?.worldBibleId);
    const worldData = worldNode?.data as Record<string, unknown> | undefined;

    return {
      userPrompt: wizardData.prompt?.userPrompt ?? '',
      worldPremise: worldData?.premise ?? '',
      existingFactions: nodes
        .filter((n) => n.entityType === 'faction')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
    };
  }, [wizardData, nodes]);

  return (
    <WizardGenerateStep
      stepId="factions"
      entityType="faction"
      buildContext={buildContext}
      renderOptionDetail={(option) => {
        const motivation = option.motivation as string | undefined;
        if (!motivation) return null;
        return (
          <p className="text-[10px] italic" style={{ color: 'var(--game-text-muted)' }}>
            {motivation}
          </p>
        );
      }}
    />
  );
}
