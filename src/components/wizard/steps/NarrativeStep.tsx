/**
 * NarrativeStep — generate narrative beats for the story arc.
 */

import { useCallback } from 'react';
import { useStore } from '@/store';
import { WizardGenerateStep } from './WizardGenerateStep';

const BEAT_TYPE_COLORS: Record<string, string> = {
  problem: '#ef4444',
  investigation: '#3b82f6',
  discovery: '#10b981',
  choice: '#f59e0b',
  consequence: '#8b5cf6',
  climax: '#ec4899',
  resolution: '#06b6d4',
};

export function NarrativeStep(): JSX.Element {
  const wizardData = useStore((s) => s.wizardData);
  const nodes = useStore((s) => s.nodes);

  const buildContext = useCallback(() => {
    const worldNode = nodes.find((n) => n.id === wizardData.worldPremise?.worldBibleId);
    const worldData = worldNode?.data as Record<string, unknown> | undefined;

    return {
      userPrompt: wizardData.prompt?.userPrompt ?? '',
      worldPremise: worldData?.premise ?? '',
      archetype: worldData?.narrativeArchetype ?? '',
      factions: nodes
        .filter((n) => n.entityType === 'faction')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
      npcs: nodes
        .filter((n) => n.entityType === 'npc')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
      locations: nodes
        .filter((n) => n.entityType === 'location')
        .map((n) => (n.data as Record<string, unknown>).name as string)
        .filter(Boolean),
      existingBeats: nodes
        .filter((n) => n.entityType === 'narrativeBeat')
        .map((n) => (n.data as Record<string, unknown>).title as string)
        .filter(Boolean),
    };
  }, [wizardData, nodes]);

  return (
    <WizardGenerateStep
      stepId="narrative"
      entityType="narrativeBeat"
      buildContext={buildContext}
      renderOptionDetail={(option) => {
        const beatType = option.type as string | undefined;
        if (!beatType) return null;
        return (
          <span
            className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
            style={{
              backgroundColor: BEAT_TYPE_COLORS[beatType] ?? 'var(--game-bg-surface)',
              color: '#fff',
            }}
          >
            {beatType}
          </span>
        );
      }}
    />
  );
}
