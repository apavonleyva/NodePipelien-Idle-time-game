import { describe, it, expect } from 'vitest';
import { worldBibleSchema } from '../../shared-schemas/worldBible';
import { createWorldBibleDefaults } from '../../src/entities/worldBible/worldBible.defaults';
import { validateWorldBible } from '../../src/entities/worldBible/worldBible.validators';

describe('WorldBible entity', () => {
  describe('schema validation', () => {
    it('accepts a valid world bible', () => {
      const valid = {
        id: 'wb_test',
        title: 'Test World',
        premise: 'A mysterious island where time flows differently.',
        themes: ['mystery', 'time'],
        tone: 'Dark and contemplative.',
        setting: {
          timePeriod: 'Victorian era',
          geography: 'An isolated island in a stormy sea.',
        },
      };
      expect(worldBibleSchema.safeParse(valid).success).toBe(true);
    });

    it('rejects missing required fields', () => {
      const invalid = { id: 'wb_test', title: 'Test' };
      expect(worldBibleSchema.safeParse(invalid).success).toBe(false);
    });

    it('rejects unknown fields (strict mode)', () => {
      const withExtra = {
        id: 'wb_test',
        title: 'Test World',
        premise: 'A mysterious island.',
        themes: ['mystery'],
        tone: 'Dark.',
        setting: { timePeriod: 'Victorian', geography: 'Island' },
        unknownField: 'should fail',
      };
      expect(worldBibleSchema.safeParse(withExtra).success).toBe(false);
    });
  });

  describe('defaults', () => {
    it('creates a valid default entity', () => {
      const defaults = createWorldBibleDefaults('wb_new');
      const result = worldBibleSchema.safeParse(defaults);
      expect(result.success).toBe(true);
    });
  });

  describe('validators', () => {
    it('returns no issues for valid data', () => {
      const valid = createWorldBibleDefaults('wb_test');
      valid.premise = 'A rich and detailed premise for this world that is long enough.';
      const issues = validateWorldBible(valid, 'wb_test');
      expect(issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    });

    it('warns on short premise (above schema min, below ideal)', () => {
      const data = createWorldBibleDefaults('wb_test');
      // 10+ chars passes schema min, but triggers semantic warning for being too brief
      data.premise = 'Short text';
      const issues = validateWorldBible(data, 'wb_test');
      expect(issues.some((i) => i.checkId === 'worldBible.premiseTooShort')).toBe(true);
    });

    it('rejects premise below schema minimum via schema errors', () => {
      const data = createWorldBibleDefaults('wb_test');
      data.premise = 'Tiny';
      const issues = validateWorldBible(data, 'wb_test');
      expect(issues.some((i) => i.severity === 'error' && i.checkId === 'worldBible.schema')).toBe(true);
    });

    it('detects duplicate faction IDs', () => {
      const data = {
        ...createWorldBibleDefaults('wb_test'),
        premise: 'A rich and detailed premise for this world that is long enough.',
        factions: [
          { id: 'fac_a', name: 'Faction A', description: 'First faction' },
          { id: 'fac_a', name: 'Faction A Dupe', description: 'Duplicate faction' },
        ],
      };
      const issues = validateWorldBible(data, 'wb_test');
      expect(issues.some((i) => i.checkId === 'worldBible.duplicateFactionId')).toBe(true);
    });
  });
});
