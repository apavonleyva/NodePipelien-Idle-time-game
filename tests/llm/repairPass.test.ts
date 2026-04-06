import { describe, it, expect, vi } from 'vitest';
import { generateWithRepair } from '../../src/llm/repairPass';
import { worldBibleSchema, type WorldBible } from '../../shared-schemas/worldBible';
import type { LLMPort, LLMRequest, LLMResponse } from '../../src/core/ports/LLMPort';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/** A fully valid WorldBible that passes all Zod constraints. */
const VALID_WORLD_BIBLE: WorldBible = {
  id: 'wb_test',
  title: 'Test World',
  premise: 'A world created specifically for testing the validation pipeline.',
  themes: ['testing'],
  tone: 'Systematic and thorough.',
  setting: {
    timePeriod: 'Modern',
    geography: 'A vast testing landscape.',
  },
};

const VALID_JSON = JSON.stringify(VALID_WORLD_BIBLE);

/** Text the repair pass recognises as invalid (no JSON structure). */
const INVALID_RESPONSE_TEXT = 'I apologize, I cannot help with this request.';

/** Base request for all tests. */
const BASE_REQUEST: LLMRequest = {
  prompt: 'Generate a world bible for a test scenario.',
  model: 'test-model',
  jsonMode: true,
};

// ---------------------------------------------------------------------------
// Mock factory helpers
// ---------------------------------------------------------------------------

/**
 * Builds an LLMPort whose generate() returns the provided responses in order.
 * After the list is exhausted every subsequent call returns the last entry.
 */
function makeSequenceProvider(responses: string[]): LLMPort {
  let index = 0;
  return {
    id: 'mock-sequence',
    name: 'Mock Sequence Provider',
    healthCheck: vi.fn<() => Promise<boolean>>().mockResolvedValue(true),
    listModels: vi.fn<() => Promise<string[]>>().mockResolvedValue(['test-model']),
    generate: vi.fn<(r: LLMRequest) => Promise<LLMResponse>>().mockImplementation(
      async (): Promise<LLMResponse> => {
        const text = responses[Math.min(index, responses.length - 1)];
        index++;
        return { text, model: 'test-model' };
      },
    ),
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('generateWithRepair', () => {
  describe('when the provider returns valid JSON on the first attempt', () => {
    it('should return success:true with the parsed data', async () => {
      // Arrange
      const provider = makeSequenceProvider([VALID_JSON]);

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe('wb_test');
        expect(result.data.title).toBe('Test World');
      }
    });

    it('should report attempts: 1 when the first response is valid', async () => {
      // Arrange
      const provider = makeSequenceProvider([VALID_JSON]);

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
      });

      // Assert
      expect(result.attempts).toBe(1);
    });
  });

  describe('when the first attempt fails but the second attempt succeeds', () => {
    it('should return success:true with the repaired data', async () => {
      // Arrange — first response is invalid, second is valid
      const provider = makeSequenceProvider([INVALID_RESPONSE_TEXT, VALID_JSON]);

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        maxRetries: 2,
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe('wb_test');
      }
    });

    it('should report attempts: 2 for first-fail second-succeed scenario', async () => {
      // Arrange
      const provider = makeSequenceProvider([INVALID_RESPONSE_TEXT, VALID_JSON]);

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        maxRetries: 2,
      });

      // Assert
      expect(result.attempts).toBe(2);
    });

    it('should send a repair prompt (not the original prompt) on retry', async () => {
      // Arrange — capture what prompt the second call receives
      let secondCallPrompt: string | undefined;
      let callIndex = 0;
      const provider: LLMPort = {
        id: 'mock-capture',
        name: 'Mock Capture Provider',
        healthCheck: vi.fn<() => Promise<boolean>>().mockResolvedValue(true),
        listModels: vi.fn<() => Promise<string[]>>().mockResolvedValue(['test-model']),
        generate: vi.fn<(r: LLMRequest) => Promise<LLMResponse>>().mockImplementation(
          async (req: LLMRequest): Promise<LLMResponse> => {
            callIndex++;
            if (callIndex === 2) secondCallPrompt = req.prompt;
            const text = callIndex === 1 ? INVALID_RESPONSE_TEXT : VALID_JSON;
            return { text, model: 'test-model' };
          },
        ),
      };

      // Act
      await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        maxRetries: 2,
      });

      // Assert — the repair prompt must reference validation errors
      expect(secondCallPrompt).toBeDefined();
      expect(secondCallPrompt).toContain('validation errors');
      expect(secondCallPrompt).toContain(BASE_REQUEST.prompt);
    });
  });

  describe('when the provider always returns invalid responses', () => {
    it('should return success:false after exhausting all retries', async () => {
      // Arrange — every response is invalid, no matter how many times we retry
      const provider = makeSequenceProvider([
        INVALID_RESPONSE_TEXT,
        INVALID_RESPONSE_TEXT,
        INVALID_RESPONSE_TEXT,
        INVALID_RESPONSE_TEXT,
      ]);

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        maxRetries: 2, // 1 original + 2 retries = 3 total attempts
      });

      // Assert
      expect(result.success).toBe(false);
    });

    it('should include error messages describing what went wrong', async () => {
      // Arrange
      const provider = makeSequenceProvider([INVALID_RESPONSE_TEXT, INVALID_RESPONSE_TEXT, INVALID_RESPONSE_TEXT]);

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        maxRetries: 2,
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.length).toBeGreaterThan(0);
      }
    });

    it('should expose the last raw text in the failure result', async () => {
      // Arrange
      const provider = makeSequenceProvider([INVALID_RESPONSE_TEXT, INVALID_RESPONSE_TEXT, INVALID_RESPONSE_TEXT]);

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        maxRetries: 2,
      });

      // Assert — rawText lets callers log or display what the LLM actually said
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.rawText).toBe(INVALID_RESPONSE_TEXT);
      }
    });
  });

  describe('attempt counting', () => {
    it('should report attempts equal to maxRetries + 1 when all retries fail', async () => {
      // Arrange
      const maxRetries = 3;
      // Provide enough responses to cover all attempts
      const provider = makeSequenceProvider(
        Array.from({ length: maxRetries + 2 }, () => INVALID_RESPONSE_TEXT),
      );

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        maxRetries,
      });

      // Assert — total attempts = 1 initial + maxRetries repair attempts
      expect(result.attempts).toBe(maxRetries + 1);
    });

    it('should report attempts: 1 when maxRetries is 0 and the response is valid', async () => {
      // Arrange
      const provider = makeSequenceProvider([VALID_JSON]);

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        maxRetries: 0,
      });

      // Assert
      expect(result.attempts).toBe(1);
      expect(result.success).toBe(true);
    });

    it('should not retry at all when maxRetries is 0 and the first response is invalid', async () => {
      // Arrange — only one response available; if it retried it would run out
      const provider = makeSequenceProvider([INVALID_RESPONSE_TEXT]);

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        maxRetries: 0,
      });

      // Assert — exactly 1 attempt, failure
      expect(result.attempts).toBe(1);
      expect(result.success).toBe(false);
    });
  });

  describe('when a schema with strict field requirements is used', () => {
    it('should fail immediately when the LLM returns structurally invalid JSON with wrong id prefix', async () => {
      // Arrange — wrong prefix (should be wb_)
      const wrongPrefix = { ...VALID_WORLD_BIBLE, id: 'world_test' };
      const provider = makeSequenceProvider([JSON.stringify(wrongPrefix)]);

      // Act
      const result = await generateWithRepair({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        maxRetries: 0,
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        // Zod error path should reference 'id'
        const hasIdError = result.errors.some((e) => e.toLowerCase().includes('id'));
        expect(hasIdError).toBe(true);
      }
    });
  });
});
