import { describe, it, expect } from 'vitest';
import { extractJson } from '../../src/llm/jsonExtractor';

describe('extractJson', () => {
  describe('when given a plain JSON object', () => {
    it('should return the JSON string as-is', () => {
      // Arrange
      const raw = '{"id": "wb_test", "title": "Test World"}';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      expect(JSON.parse(result!)).toEqual({ id: 'wb_test', title: 'Test World' });
    });
  });

  describe('when given JSON wrapped in markdown fences', () => {
    it('should extract JSON from ```json ... ``` fences', () => {
      // Arrange
      const raw = '```json\n{"id": "wb_test", "title": "Test World"}\n```';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      expect(JSON.parse(result!)).toEqual({ id: 'wb_test', title: 'Test World' });
    });

    it('should extract JSON from plain ``` ... ``` fences (no language tag)', () => {
      // Arrange
      const raw = '```\n{"id": "wb_test"}\n```';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      expect(JSON.parse(result!)).toEqual({ id: 'wb_test' });
    });
  });

  describe('when given JSON with leading prose', () => {
    it('should skip prose and extract the JSON object', () => {
      // Arrange
      const raw = 'Here is the result for your request:\n{"id": "wb_test", "title": "My World"}';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      expect(JSON.parse(result!)).toEqual({ id: 'wb_test', title: 'My World' });
    });

    it('should ignore trailing prose after the closing brace', () => {
      // Arrange
      const raw = '{"id": "wb_test"}\n\nI hope that helps!';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      expect(JSON.parse(result!)).toEqual({ id: 'wb_test' });
    });
  });

  describe('when given a JSON array', () => {
    it('should extract a top-level JSON array', () => {
      // Arrange
      const raw = '[{"id": 1}, {"id": 2}]';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      expect(JSON.parse(result!)).toEqual([{ id: 1 }, { id: 2 }]);
    });

    it('should extract a JSON array when an object appears later in the text', () => {
      // Arrange — array starts before any object
      const raw = 'Result: [{"key": "val"}]';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      expect(JSON.parse(result!)).toEqual([{ key: 'val' }]);
    });
  });

  describe('when given text with no JSON', () => {
    it('should return null for plain prose', () => {
      // Arrange
      const raw = 'Sorry, I cannot help with that request.';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null for an empty string', () => {
      expect(extractJson('')).toBeNull();
    });
  });

  describe('when given nested objects and arrays', () => {
    it('should correctly match the outermost closing brace for nested objects', () => {
      // Arrange
      const raw = '{"setting": {"timePeriod": "Modern", "geography": "Mountains"}, "themes": ["war"]}';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      const parsed = JSON.parse(result!);
      expect(parsed.setting.timePeriod).toBe('Modern');
      expect(parsed.themes).toEqual(['war']);
    });

    it('should handle deeply nested structures without truncating', () => {
      // Arrange
      const raw = JSON.stringify({
        a: { b: { c: { d: 'deep' } } },
        arr: [1, [2, [3]]],
      });

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      expect(JSON.parse(result!)).toEqual({ a: { b: { c: { d: 'deep' } } }, arr: [1, [2, [3]]] });
    });
  });

  describe('when strings contain braces', () => {
    it('should not count braces inside string values as structural characters', () => {
      // Arrange — the value contains { and } which must not confuse the depth counter
      const raw = '{"text": "a {b} c", "id": "wb_test"}';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      const parsed = JSON.parse(result!);
      expect(parsed.text).toBe('a {b} c');
      expect(parsed.id).toBe('wb_test');
    });

    it('should handle escaped quotes inside strings without breaking string-tracking', () => {
      // Arrange — escaped quote must not toggle inString off prematurely
      const raw = '{"quote": "He said \\"hello {world}\\"", "val": 1}';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      const parsed = JSON.parse(result!);
      expect(parsed.val).toBe(1);
      expect(parsed.quote).toContain('hello {world}');
    });

    it('should handle strings containing square brackets', () => {
      // Arrange
      const raw = '{"list": "items [a, b] here", "count": 2}';

      // Act
      const result = extractJson(raw);

      // Assert
      expect(result).not.toBeNull();
      const parsed = JSON.parse(result!);
      expect(parsed.list).toBe('items [a, b] here');
    });
  });
});
