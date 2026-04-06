import { describe, it, expect } from 'vitest';
import { validateLLMOutput, buildRepairPrompt, type SemanticCheck } from '../../src/llm/schemaValidators';
import { worldBibleSchema, type WorldBible } from '../../shared-schemas/worldBible';

/** Minimal valid WorldBible fixture. All tests that need a passing object start here. */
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

describe('validateLLMOutput', () => {
  describe('when given valid JSON', () => {
    it('should return success:true and the parsed, sanitized data', () => {
      // Arrange
      const raw = JSON.stringify(VALID_WORLD_BIBLE);

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe('wb_test');
        expect(result.data.title).toBe('Test World');
      }
    });

    it('should strip leading/trailing whitespace from string fields (sanitization)', () => {
      // Arrange — raw text around the JSON, plus whitespace inside string values
      const dirtyBible = { ...VALID_WORLD_BIBLE, title: '  Padded Title  ' };
      const raw = JSON.stringify(dirtyBible);

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.title).toBe('Padded Title');
      }
    });
  });

  describe('when given JSON wrapped in markdown fences', () => {
    it('should unwrap ```json fences and still pass validation', () => {
      // Arrange
      const raw = '```json\n' + JSON.stringify(VALID_WORLD_BIBLE) + '\n```';

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert
      expect(result.success).toBe(true);
    });

    it('should unwrap plain ``` fences and still pass validation', () => {
      // Arrange
      const raw = '```\n' + JSON.stringify(VALID_WORLD_BIBLE) + '\n```';

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert
      expect(result.success).toBe(true);
    });
  });

  describe('when given invalid JSON (missing required field)', () => {
    it('should return success:false with Zod path errors for missing fields', () => {
      // Arrange — "premise" is required (min 10 chars) and "themes" must have at least 1 entry
      const incomplete = {
        id: 'wb_test',
        title: 'No Premise World',
        // premise is missing
        themes: ['testing'],
        tone: 'Flat.',
        setting: { timePeriod: 'Modern', geography: 'Somewhere.' },
      };
      const raw = JSON.stringify(incomplete);

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        // Zod reports missing required key as "Required" or "invalid_type"
        const hasFieldError = result.errors.some((e) => e.includes('premise'));
        expect(hasFieldError).toBe(true);
      }
    });

    it('should include rawJson in the failure so repair pass can use it', () => {
      // Arrange
      const incomplete = { id: 'wb_test', title: 'X' }; // many required fields missing
      const raw = JSON.stringify(incomplete);

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.rawJson).toBeDefined();
      }
    });

    it('should report an error when id does not start with wb_', () => {
      // Arrange — wrong prefix
      const wrongPrefix = { ...VALID_WORLD_BIBLE, id: 'world_test' };
      const raw = JSON.stringify(wrongPrefix);

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert
      expect(result.success).toBe(false);
    });
  });

  describe('when semantic checks are provided', () => {
    it('should report semantic check failures and return success:false', () => {
      // Arrange — a semantic check that always fails for demonstration
      const alwaysFails: SemanticCheck<WorldBible> = (_data) => [
        'Semantic rule: title must not contain the word "test" (case-insensitive).',
      ];
      const raw = JSON.stringify(VALID_WORLD_BIBLE); // title is "Test World" — triggers the check

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema, [alwaysFails]);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toContain(
          'Semantic rule: title must not contain the word "test" (case-insensitive).',
        );
      }
    });

    it('should pass when all semantic checks return empty arrays', () => {
      // Arrange
      const alwaysPasses: SemanticCheck<WorldBible> = () => [];
      const raw = JSON.stringify(VALID_WORLD_BIBLE);

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema, [alwaysPasses]);

      // Assert
      expect(result.success).toBe(true);
    });

    it('should pass the existingIds set to every semantic check', () => {
      // Arrange — capture what IDs were received
      let capturedIds: ReadonlySet<string> | undefined;
      const captureIds: SemanticCheck<WorldBible> = (_data, ids) => {
        capturedIds = ids;
        return [];
      };
      const ids = new Set(['wb_existing', 'wb_other']);
      const raw = JSON.stringify(VALID_WORLD_BIBLE);

      // Act
      validateLLMOutput(raw, worldBibleSchema, [captureIds], ids);

      // Assert
      expect(capturedIds).toBe(ids);
    });
  });

  describe('when HTML tags are present in string fields', () => {
    it('should strip HTML tags from string values during sanitization', () => {
      // Arrange — inject HTML into a string field
      const htmlBible = {
        ...VALID_WORLD_BIBLE,
        tone: '<b>Bold</b> and <em>italic</em> tone.',
      };
      const raw = JSON.stringify(htmlBible);

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.tone).toBe('Bold and italic tone.');
        expect(result.data.tone).not.toContain('<');
      }
    });

    it('should strip HTML tags from nested object string fields, leaving only text content', () => {
      // Arrange — <b> wraps text that should survive; the tags themselves must not
      const htmlBible = {
        ...VALID_WORLD_BIBLE,
        setting: {
          timePeriod: '<b>Modern</b>',
          geography: 'Clean landscape.',
        },
      };
      const raw = JSON.stringify(htmlBible);

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert — the sanitizer strips tags but keeps their inner text
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.setting.timePeriod).toBe('Modern');
        expect(result.data.setting.timePeriod).not.toContain('<b>');
        expect(result.data.setting.timePeriod).not.toContain('</b>');
      }
    });
  });

  describe('when given non-JSON text', () => {
    it('should return success:false with a descriptive error message', () => {
      // Arrange
      const raw = 'I am unable to produce a world bible at this time.';

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.errors[0]).toMatch(/no valid json/i);
      }
    });

    it('should return success:false for an empty string', () => {
      // Arrange
      const raw = '';

      // Act
      const result = validateLLMOutput(raw, worldBibleSchema);

      // Assert
      expect(result.success).toBe(false);
    });
  });
});

describe('buildRepairPrompt', () => {
  const ORIGINAL_PROMPT = 'Generate a world bible for a fantasy setting.';
  const ERRORS = ['premise: String must contain at least 10 character(s)', 'themes: Array must contain at least 1 element(s)'];
  const RAW_JSON = '{"id": "wb_test", "title": "Broken"}';

  it('should include all error messages in the output', () => {
    // Act
    const prompt = buildRepairPrompt(ORIGINAL_PROMPT, ERRORS, RAW_JSON);

    // Assert
    expect(prompt).toContain(ERRORS[0]);
    expect(prompt).toContain(ERRORS[1]);
  });

  it('should include the original prompt text', () => {
    // Act
    const prompt = buildRepairPrompt(ORIGINAL_PROMPT, ERRORS, RAW_JSON);

    // Assert
    expect(prompt).toContain(ORIGINAL_PROMPT);
  });

  it('should include the raw JSON when provided, so the LLM can see what it produced', () => {
    // Act
    const prompt = buildRepairPrompt(ORIGINAL_PROMPT, ERRORS, RAW_JSON);

    // Assert
    expect(prompt).toContain(RAW_JSON);
  });

  it('should still produce a usable prompt when rawJson is undefined', () => {
    // Arrange — first attempt produced no JSON at all
    const prompt = buildRepairPrompt(ORIGINAL_PROMPT, ERRORS, undefined);

    // Assert — does not throw, contains errors and original prompt
    expect(prompt).toContain(ERRORS[0]);
    expect(prompt).toContain(ORIGINAL_PROMPT);
  });

  it('should number the errors for clarity', () => {
    // Act
    const prompt = buildRepairPrompt(ORIGINAL_PROMPT, ERRORS, undefined);

    // Assert — each error is preceded by its 1-based index
    expect(prompt).toContain('1. ');
    expect(prompt).toContain('2. ');
  });
});
