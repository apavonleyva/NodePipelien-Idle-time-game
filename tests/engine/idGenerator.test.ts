import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateId,
  isValidSlug,
  isValidEntityId,
  detectEntityType,
  toSlug,
  clearIdRegistry,
} from '../../src/engine/idGenerator';

describe('idGenerator', () => {
  beforeEach(() => {
    clearIdRegistry();
  });

  describe('isValidSlug', () => {
    it('accepts valid slugs', () => {
      expect(isValidSlug('hello')).toBe(true);
      expect(isValidSlug('hello_world')).toBe(true);
      expect(isValidSlug('a1b2c3')).toBe(true);
    });

    it('rejects invalid slugs', () => {
      expect(isValidSlug('')).toBe(false);
      expect(isValidSlug('_leading')).toBe(false);
      expect(isValidSlug('UPPER')).toBe(false);
      expect(isValidSlug('has space')).toBe(false);
      expect(isValidSlug('double__under')).toBe(false);
      expect(isValidSlug('trailing_')).toBe(false);
    });
  });

  describe('toSlug', () => {
    it('normalizes strings to valid slugs', () => {
      expect(toSlug('Hello World')).toBe('hello_world');
      expect(toSlug('The Great Wizard')).toBe('the_great_wizard');
      expect(toSlug('NPC--Elder-Oak')).toBe('npc_elder_oak');
      expect(toSlug('  spaces  ')).toBe('spaces');
    });
  });

  describe('detectEntityType', () => {
    it('detects entity type from ID prefix', () => {
      expect(detectEntityType('npc_elder')).toBe('npc');
      expect(detectEntityType('quest_gather')).toBe('quest');
      expect(detectEntityType('wb_test')).toBe('worldBible');
      expect(detectEntityType('ng_main')).toBe('narrativeGraph');
    });

    it('returns undefined for unknown prefix', () => {
      expect(detectEntityType('unknown_id')).toBeUndefined();
    });
  });

  describe('isValidEntityId', () => {
    it('accepts valid entity IDs', () => {
      expect(isValidEntityId('npc_elder_oak')).toBe(true);
      expect(isValidEntityId('quest_gather_wood')).toBe(true);
      expect(isValidEntityId('wb_test_world')).toBe(true);
    });

    it('rejects malformed IDs', () => {
      expect(isValidEntityId('npc_')).toBe(false);
      expect(isValidEntityId('invalid_prefix_thing')).toBe(false);
      expect(isValidEntityId('')).toBe(false);
    });

    it('validates against expected type', () => {
      expect(isValidEntityId('npc_elder', 'npc')).toBe(true);
      expect(isValidEntityId('npc_elder', 'quest')).toBe(false);
    });
  });

  describe('generateId', () => {
    it('generates a valid ID with correct prefix', () => {
      const id = generateId('npc', 'Elder Oak');
      expect(id).toBe('npc_elder_oak');
      expect(isValidEntityId(id, 'npc')).toBe(true);
    });

    it('auto-suffixes on collision', () => {
      const id1 = generateId('npc', 'guard');
      const id2 = generateId('npc', 'guard');
      expect(id1).toBe('npc_guard');
      expect(id2).toBe('npc_guard_2');
    });

    it('respects external existing IDs', () => {
      const existing = new Set(['npc_guard']);
      const id = generateId('npc', 'guard', existing);
      expect(id).toBe('npc_guard_2');
    });

    it('throws on empty slug', () => {
      expect(() => generateId('npc', '!!!')).toThrow('normalizes to empty string');
    });
  });
});
