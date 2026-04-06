/**
 * Hook that orchestrates LLM generation for entity nodes.
 * Calls the option generator, manages store state, and handles errors.
 */

import { useCallback } from 'react';
import { useStore } from '@/store';
import { entityTypeRegistry, promptTemplateRegistry } from '@/registries';
import { generateOptions } from '@/llm/optionGenerator';


interface GenerateArgs {
  entityType: string;
  /** User prompt or hint for generation. */
  userPrompt?: string;
  /** Additional context (e.g., world premise, existing entities). */
  context?: Record<string, unknown>;
  /** Position on canvas where the resulting node will be placed. */
  position?: { x: number; y: number };
}

export function useLLMGeneration() {
  const activeProvider = useStore((s) => s.activeProvider);
  const startGeneration = useStore((s) => s.startGeneration);
  const setOptions = useStore((s) => s.setOptions);
  const setGenerationError = useStore((s) => s.setGenerationError);
  const isGenerating = useStore((s) => s.isGenerating);

  const generate = useCallback(async (args: GenerateArgs) => {
    const { entityType, userPrompt = '', context = {}, position = { x: 0, y: 0 } } = args;

    const descriptor = entityTypeRegistry.tryGet(entityType);
    if (!descriptor) {
      setGenerationError(`Unknown entity type: ${entityType}`);
      return;
    }

    const template = promptTemplateRegistry.tryGet(entityType);
    if (!template) {
      setGenerationError(`No prompt template for entity type: ${entityType}`);
      return;
    }

    startGeneration(entityType, { ...context, position });

    try {
      const prompt = template.buildPrompt({ ...context, userPrompt });

      const result = await generateOptions({
        provider: activeProvider,
        request: {
          prompt,
          jsonMode: true,
          maxTokens: 4096,
        },
        schema: descriptor.schema,
      });

      if (result.options.length === 0) {
        const errorMessages = result.failures
          .flatMap((f) => f.errors)
          .join('; ');
        setGenerationError(`All options failed validation: ${errorMessages}`);
        return;
      }

      // Tag each option with _source: 'llm'
      const taggedOptions = result.options.map((opt) => ({
        ...(opt as Record<string, unknown>),
        _source: 'llm' as const,
      }));

      setOptions(taggedOptions);
    } catch (err) {
      setGenerationError(err instanceof Error ? err.message : String(err));
    }
  }, [activeProvider, startGeneration, setOptions, setGenerationError]);

  return { generate, isGenerating };
}
