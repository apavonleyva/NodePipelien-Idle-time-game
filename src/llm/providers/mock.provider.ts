/**
 * Mock LLM provider for testing and development.
 * Returns canned responses based on the prompt content.
 */

import type { LLMPort, LLMRequest, LLMResponse } from '@/core/ports/LLMPort';

export const mockProvider: LLMPort = {
  id: 'mock',
  name: 'Mock Provider (Testing)',

  async healthCheck(): Promise<boolean> {
    return true;
  },

  async listModels(): Promise<string[]> {
    return ['mock-model-v1'];
  },

  async generate(request: LLMRequest): Promise<LLMResponse> {
    // Simulate a small delay
    await new Promise((r) => setTimeout(r, 100));

    const mockWorldBible = {
      id: 'wb_test_world',
      title: 'The Sunken Isles',
      premise: 'A chain of volcanic islands slowly sinking into the sea, home to feuding clans who race to salvage ancient ruins before the tides claim them forever.',
      themes: ['exploration', 'survival', 'ancient mysteries'],
      tone: 'A mix of wonder and urgency — beautiful yet doomed.',
      setting: {
        timePeriod: 'Bronze Age fantasy',
        geography: 'Volcanic archipelago with coral reefs, tide caves, and submerged ruins.',
        magic: 'Tide-bound magic that waxes with the moon and fades at low tide.',
      },
    };

    return {
      text: request.jsonMode
        ? JSON.stringify(mockWorldBible, null, 2)
        : `Here is a world bible concept:\n\n${JSON.stringify(mockWorldBible, null, 2)}`,
      model: 'mock-model-v1',
      usage: {
        promptTokens: request.prompt.length,
        completionTokens: 200,
      },
    };
  },
};
