/**
 * QuestsStep — generate quests tied to narrative beats and NPCs.
 */

import { useCallback } from 'react';
import { useStore } from '@/store';
import { WizardGenerateStep } from './WizardGenerateStep';

export function QuestsStep(): JSX.Element {
  const wizardData = useStore((s) => s.wizardData);
  const nodes = useStore((s) => s.nodes);

  const buildContext = useCallback(() => {
    const worldNode = nodes.find((n) => n.id === wizardData.worldPremise?.worldBibleId);
    const worldData = worldNode?.data as Record<string, unknown> | undefined;

    return {
      userPrompt: wizardData.prompt?.userPrompt ?? '',
      worldPremise: worldData?.premise ?? '',
      npcs: nodes
        .filter((n) => n.entityType === 'npc')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
      locations: nodes
        .filter((n) => n.entityType === 'location')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
      narrativeBeats: nodes
        .filter((n) => n.entityType === 'narrativeBeat')
        .map((n) => (n.data as Record<string, unknown>).title as string)
        .filter(Boolean),
      existingQuests: nodes
        .filter((n) => n.entityType === 'quest')
        .map((n) => (n.data as Record<string, unknown>).title as string)
        .filter(Boolean),
    };
  }, [wizardData, nodes]);

  return (
    <WizardGenerateStep
      stepId="quests"
      entityType="quest"
      buildContext={buildContext}
      renderOptionDetail={(option) => {
        const objectives = option.objectives as Array<Record<string, unknown>> | undefined;
        if (!objectives?.length) return null;
        return (
          <div className="flex flex-wrap gap-1">
            {objectives.slice(0, 3).map((obj, i) => (
              <span key={i} className="px-1.5 py-0.5 rounded text-[10px]"
                style={{ backgroundColor: 'var(--game-bg-surface)', color: 'var(--game-text-muted)' }}>
                {obj.type as string}: {(obj.description as string).slice(0, 30)}
              </span>
            ))}
          </div>
        );
      }}
    />
  );
}
