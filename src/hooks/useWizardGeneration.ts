/**
 * Hook for wizard steps that need LLM generation + pick flow.
 * Manages generating options, tracking accepted items, and saving step data.
 */

import { useCallback, useState } from 'react';
import { useStore } from '@/store';
import { entityTypeRegistry, promptTemplateRegistry } from '@/registries';
import { generateOptions } from '@/llm/optionGenerator';
import { generateId } from '@/engine/idGenerator';
import type { GraphNode } from '@/types/nodeTypes';
import type { WizardStepId } from '@/types/wizardTypes';

interface UseWizardGenerationArgs {
  stepId: WizardStepId;
  entityType: string;
  /** Build extra context from current wizard data + accepted items. */
  buildContext: () => Record<string, unknown>;
}

interface AcceptedItem {
  id: string;
  data: Record<string, unknown>;
}

export function useWizardGeneration(args: UseWizardGenerationArgs) {
  const { stepId, entityType, buildContext } = args;

  const activeProvider = useStore((s) => s.activeProvider);
  const addNode = useStore((s) => s.addNode);
  const nodes = useStore((s) => s.nodes);
  const setWizardStepData = useStore((s) => s.setWizardStepData);

  const [options, setOptions] = useState<Record<string, unknown>[]>([]);
  const [accepted, setAccepted] = useState<AcceptedItem[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const descriptor = entityTypeRegistry.tryGet(entityType);
  const template = promptTemplateRegistry.tryGet(entityType);

  const generate = useCallback(async (userHint?: string) => {
    if (!descriptor || !template) {
      setError(`Missing descriptor or template for ${entityType}`);
      return;
    }

    setIsGenerating(true);
    setError(null);
    setOptions([]);

    try {
      const context = { ...buildContext(), userPrompt: userHint ?? '' };
      const prompt = template.buildPrompt(context);

      const result = await generateOptions({
        provider: activeProvider,
        request: { prompt, jsonMode: true, maxTokens: 4096 },
        schema: descriptor.schema,
      });

      if (result.options.length === 0) {
        const messages = result.failures.flatMap((f) => f.errors).join('; ');
        setError(`All options failed: ${messages}`);
      } else {
        setOptions(result.options.map((o) => o as Record<string, unknown>));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsGenerating(false);
    }
  }, [activeProvider, descriptor, template, entityType, buildContext]);

  /** Accept one option: create a graph node and track it. */
  const accept = useCallback((option: Record<string, unknown>) => {
    if (!descriptor) return;

    const existingIds = new Set(nodes.map((n) => (n.data as Record<string, unknown>).id as string));
    const id = (option.id as string) ?? generateId(
      entityType as import('@shared/common').EntityType,
      (option.name as string) ?? (option.title as string) ?? entityType,
      existingIds,
    );

    const data = { ...option, id, _source: 'wizard' as const };

    // Layout: offset each accepted item so they don't stack
    const col = accepted.length % 3;
    const row = Math.floor(accepted.length / 3);
    const position = { x: 100 + col * 280, y: 100 + row * 200 };

    const graphNode: GraphNode = {
      id,
      entityType,
      layer: descriptor.layer,
      position,
      data,
      locked: false,
      source: 'wizard',
    };

    addNode(graphNode);

    const newAccepted = [...accepted, { id, data }];
    setAccepted(newAccepted);

    // Remove picked option from the list
    setOptions((prev) => prev.filter((o) => o !== option));

    // Update wizard step data with all accepted IDs
    const idKey = `${entityType === 'worldBible' ? 'worldBibleId' : `${getIdArrayKey(stepId)}`}`;
    if (entityType === 'worldBible') {
      setWizardStepData(stepId as 'worldPremise', { worldBibleId: id } as never);
    } else {
      setWizardStepData(stepId, { [getIdArrayKey(stepId)]: newAccepted.map((a) => a.id) } as never);
    }
  }, [descriptor, entityType, stepId, accepted, nodes, addNode, setWizardStepData]);

  return { options, accepted, isGenerating, error, generate, accept };
}

function getIdArrayKey(stepId: WizardStepId): string {
  const map: Record<string, string> = {
    factions: 'factionIds',
    locations: 'locationIds',
    npcs: 'npcIds',
    narrative: 'narrativeBeatIds',
    quests: 'questIds',
    worldPremise: 'worldBibleId',
  };
  return map[stepId] ?? 'ids';
}
