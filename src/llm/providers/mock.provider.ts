/**
 * Mock LLM provider for testing and development.
 * Returns canned responses based on the prompt content.
 * Implements generateStream() with simulated chunked output.
 */

import type { LLMPort, LLMRequest, LLMResponse } from '@/core/ports/LLMPort';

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

/** Canned chat-mode response proposing two graph ops. */
const mockChatResponse = JSON.stringify({
  ops: [
    {
      op: 'addNode',
      entityType: 'faction',
      layer: 'world',
      data: {
        name: 'The Tide Wardens',
        description: 'A secretive order that claims to control the sinking rate of the islands through ritual. Other clans both fear and resent them.',
        alignment: 'neutral',
      },
    },
    {
      op: 'addNode',
      entityType: 'npc',
      layer: 'npc',
      data: {
        name: 'Elder Mira',
        description: 'The aged leader of the Tide Wardens. She speaks in riddles and always seems to know more than she lets on.',
        personality: 'Cryptic, patient, quietly ruthless.',
        factionId: '',
      },
    },
  ],
  explanation:
    'I added the Tide Wardens faction and their mysterious elder NPC. You can accept both, or reject either one if you want different details.',
}, null, 2);

function buildMockResponse(request: LLMRequest): string {
  const isChatPrompt = request.prompt.includes('graph operations') || request.prompt.includes('"ops"');
  if (isChatPrompt) return mockChatResponse;
  return request.jsonMode
    ? JSON.stringify(mockWorldBible, null, 2)
    : `Here is a world bible concept:\n\n${JSON.stringify(mockWorldBible, null, 2)}`;
}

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
    await new Promise((r) => setTimeout(r, 150));
    return {
      text: buildMockResponse(request),
      model: 'mock-model-v1',
      usage: {
        promptTokens: request.prompt.length,
        completionTokens: 200,
      },
    };
  },

  async *generateStream(request: LLMRequest): AsyncGenerator<string, void, unknown> {
    const fullText = buildMockResponse(request);
    // Simulate chunked streaming: split on word boundaries and yield in small groups
    const words = fullText.split(/(?<=\s)/);
    const chunkSize = 3;
    for (let i = 0; i < words.length; i += chunkSize) {
      await new Promise((r) => setTimeout(r, 30));
      yield words.slice(i, i + chunkSize).join('');
    }
  },
};
