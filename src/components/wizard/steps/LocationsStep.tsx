/**
 * LocationsStep — generate locations based on world premise + factions.
 */

import { useCallback } from 'react';
import { useStore } from '@/store';
import { WizardGenerateStep } from './WizardGenerateStep';

export function LocationsStep(): JSX.Element {
  const wizardData = useStore((s) => s.wizardData);
  const nodes = useStore((s) => s.nodes);

  const buildContext = useCallback(() => {
    const worldNode = nodes.find((n) => n.id === wizardData.worldPremise?.worldBibleId);
    const worldData = worldNode?.data as Record<string, unknown> | undefined;

    return {
      userPrompt: wizardData.prompt?.userPrompt ?? '',
      worldPremise: worldData?.premise ?? '',
      existingLocations: nodes
        .filter((n) => n.entityType === 'location')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
      factions: nodes
        .filter((n) => n.entityType === 'faction')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
    };
  }, [wizardData, nodes]);

  return (
    <WizardGenerateStep
      stepId="locations"
      entityType="location"
      buildContext={buildContext}
      renderOptionDetail={(option) => {
        const biome = option.biomeType as string | undefined;
        if (!biome) return null;
        return (
          <span className="px-1.5 py-0.5 rounded text-[10px]"
            style={{ backgroundColor: 'var(--game-bg-surface)', color: 'var(--game-text-muted)' }}>
            {biome}
          </span>
        );
      }}
    />
  );
}
