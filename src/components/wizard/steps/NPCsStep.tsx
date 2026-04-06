/**
 * NPCsStep — generate NPCs based on world, factions, and locations.
 */

import { useCallback } from 'react';
import { useStore } from '@/store';
import { WizardGenerateStep } from './WizardGenerateStep';

export function NPCsStep(): JSX.Element {
  const wizardData = useStore((s) => s.wizardData);
  const nodes = useStore((s) => s.nodes);

  const buildContext = useCallback(() => {
    const worldNode = nodes.find((n) => n.id === wizardData.worldPremise?.worldBibleId);
    const worldData = worldNode?.data as Record<string, unknown> | undefined;

    return {
      userPrompt: wizardData.prompt?.userPrompt ?? '',
      worldPremise: worldData?.premise ?? '',
      factions: nodes
        .filter((n) => n.entityType === 'faction')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
      locations: nodes
        .filter((n) => n.entityType === 'location')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
      existingNpcs: nodes
        .filter((n) => n.entityType === 'npc')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
    };
  }, [wizardData, nodes]);

  return (
    <WizardGenerateStep
      stepId="npcs"
      entityType="npc"
      buildContext={buildContext}
      renderOptionDetail={(option) => {
        const title = option.title as string | undefined;
        const personality = option.personality as string | undefined;
        return (
          <>
            {title && (
              <span className="px-1.5 py-0.5 rounded text-[10px]"
                style={{ backgroundColor: 'var(--game-bg-surface)', color: 'var(--game-text-muted)' }}>
                {title}
              </span>
            )}
            {personality && (
              <p className="text-[10px] italic mt-1" style={{ color: 'var(--game-text-muted)' }}>
                {personality.slice(0, 80)}{personality.length > 80 ? '...' : ''}
              </p>
            )}
          </>
        );
      }}
    />
  );
}
