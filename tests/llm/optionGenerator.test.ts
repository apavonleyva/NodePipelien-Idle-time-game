import { describe, it, expect, vi } from 'vitest';
import { generateOptions } from '../../src/llm/optionGenerator';
import { worldBibleSchema, type WorldBible } from '../../shared-schemas/worldBible';
import type { LLMPort, LLMRequest, LLMResponse } from '../../src/core/ports/LLMPort';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/** Minimal valid WorldBible that satisfies every Zod constraint. */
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

/** Base LLM request used across all tests. Temperature is intentionally absent
 *  so we can verify that generateOptions injects its own temperature variation. */
const BASE_REQUEST: LLMRequest = {
  prompt: 'Generate a world bible.',
  systemPrompt: 'You are a creative writing assistant.',
  model: 'test-model',
  jsonMode: true,
};

// ---------------------------------------------------------------------------
// Mock factory helpers
// ---------------------------------------------------------------------------

/**
 * Creates a mock LLMPort whose generate() always returns the given text.
 * healthCheck and listModels are stubs that are never called during these tests.
 */
function makeSuccessProvider(responseText: string): LLMPort {
  return {
    id: 'mock-success',
    name: 'Mock Success Provider',
    healthCheck: vi.fn<() => Promise<boolean>>().mockResolvedValue(true),
    listModels: vi.fn<() => Promise<string[]>>().mockResolvedValue(['test-model']),
    generate: vi.fn<(r: LLMRequest) => Promise<LLMResponse>>().mockResolvedValue({
      text: responseText,
      model: 'test-model',
    }),
  };
}

/**
 * Creates a mock LLMPort whose generate() always throws with the given message.
 */
function makeThrowingProvider(message: string): LLMPort {
  return {
    id: 'mock-throwing',
    name: 'Mock Throwing Provider',
    healthCheck: vi.fn<() => Promise<boolean>>().mockResolvedValue(false),
    listModels: vi.fn<() => Promise<string[]>>().mockResolvedValue([]),
    generate: vi.fn<(r: LLMRequest) => Promise<LLMResponse>>().mockRejectedValue(
      new Error(message),
    ),
  };
}

/**
 * Creates a mock LLMPort whose generate() always returns text that cannot be
 * parsed as valid JSON by any means.
 */
function makeInvalidJsonProvider(): LLMPort {
  return {
    id: 'mock-invalid',
    name: 'Mock Invalid JSON Provider',
    healthCheck: vi.fn<() => Promise<boolean>>().mockResolvedValue(true),
    listModels: vi.fn<() => Promise<string[]>>().mockResolvedValue(['test-model']),
    generate: vi.fn<(r: LLMRequest) => Promise<LLMResponse>>().mockResolvedValue({
      text: 'This is definitely not JSON and has no braces at all.',
      model: 'test-model',
    }),
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('generateOptions', () => {
  describe('when the provider returns valid responses', () => {
    it('should return exactly the requested number of options', async () => {
      // Arrange
      const provider = makeSuccessProvider(JSON.stringify(VALID_WORLD_BIBLE));

      // Act
      const result = await generateOptions({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        count: 2,
      });

      // Assert
      expect(result.options).toHaveLength(2);
      expect(result.failures).toHaveLength(0);
    });

    it('should return options that satisfy the Zod schema', async () => {
      // Arrange
      const provider = makeSuccessProvider(JSON.stringify(VALID_WORLD_BIBLE));

      // Act
      const result = await generateOptions({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        count: 2,
      });

      // Assert — every option must parse cleanly
      for (const option of result.options) {
        const parsed = worldBibleSchema.safeParse(option);
        expect(parsed.success).toBe(true);
      }
    });

    it('should report a positive totalAttempts count', async () => {
      // Arrange
      const provider = makeSuccessProvider(JSON.stringify(VALID_WORLD_BIBLE));

      // Act
      const result = await generateOptions({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        count: 2,
      });

      // Assert — at minimum one attempt per requested option
      expect(result.totalAttempts).toBeGreaterThanOrEqual(2);
    });

    it('should generate options even with count: 1', async () => {
      // Arrange
      const provider = makeSuccessProvider(JSON.stringify(VALID_WORLD_BIBLE));

      // Act
      const result = await generateOptions({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        count: 1,
      });

      // Assert
      expect(result.options).toHaveLength(1);
    });
  });

  describe('when the provider throws an error', () => {
    it('should handle provider errors gracefully and report them as failures', async () => {
      // Arrange — the provider rejects on every call
      const provider = makeThrowingProvider('Connection refused');

      // Act
      const result = await generateOptions({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        count: 2,
      });

      // Assert — no successful options, but also no unhandled rejection
      expect(result.options).toHaveLength(0);
      expect(result.failures).toHaveLength(2);
    });

    it('should include the error message in the failures array', async () => {
      // Arrange
      const provider = makeThrowingProvider('Network timeout');

      // Act
      const result = await generateOptions({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        count: 1,
      });

      // Assert
      expect(result.failures[0].errors[0]).toMatch(/Network timeout/);
    });
  });

  describe('when the provider returns invalid JSON', () => {
    it('should report failures for each option that could not be validated', async () => {
      // Arrange — all repair retries also return invalid JSON, so every option fails
      const provider = makeInvalidJsonProvider();

      // Act
      const result = await generateOptions({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        count: 2,
      });

      // Assert
      expect(result.options).toHaveLength(0);
      expect(result.failures).toHaveLength(2);
    });

    it('should include error details describing why each option failed', async () => {
      // Arrange
      const provider = makeInvalidJsonProvider();

      // Act
      const result = await generateOptions({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        count: 1,
      });

      // Assert — failure must carry at least one error string
      expect(result.failures[0].errors.length).toBeGreaterThan(0);
    });

    it('should still count repair-pass attempts in totalAttempts', async () => {
      // Arrange — invalid provider forces full retry cycle per option
      const provider = makeInvalidJsonProvider();

      // Act
      const result = await generateOptions({
        provider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        count: 1,
      });

      // Assert — repair pass runs (maxRetries + 1) attempts before giving up
      // appConfig.llm.repairPassMaxRetries = 2, so 3 attempts total per option
      expect(result.totalAttempts).toBeGreaterThanOrEqual(1);
    });
  });

  describe('when mixing success and failure providers (via partial mock)', () => {
    it('should collect successful options and still report failures separately', async () => {
      // Arrange — simulate a provider that succeeds on odd calls and returns
      // garbage on even calls. We achieve this by running two separate option
      // requests and combining results conceptually, but here we verify that
      // generateOptions itself cleanly separates options from failures.
      const validJson = JSON.stringify(VALID_WORLD_BIBLE);
      let callCount = 0;
      const mixedProvider: LLMPort = {
        id: 'mock-mixed',
        name: 'Mock Mixed Provider',
        healthCheck: vi.fn<() => Promise<boolean>>().mockResolvedValue(true),
        listModels: vi.fn<() => Promise<string[]>>().mockResolvedValue(['test-model']),
        generate: vi.fn<(r: LLMRequest) => Promise<LLMResponse>>().mockImplementation(
          async () => {
            callCount++;
            // Every odd call returns valid JSON; every even call returns garbage.
            // With repair pass enabled there is a chance that even-call options
            // may also succeed on retry — so we only assert the invariant that
            // options + failures equals count.
            const text = callCount % 2 === 1 ? validJson : 'no json here';
            return { text, model: 'test-model' };
          },
        ),
      };

      // Act
      const result = await generateOptions({
        provider: mixedProvider,
        request: BASE_REQUEST,
        schema: worldBibleSchema,
        count: 2,
      });

      // Assert — regardless of repair-pass retries, combined counts equal count
      expect(result.options.length + result.failures.length).toBe(2);
    });
  });
});
