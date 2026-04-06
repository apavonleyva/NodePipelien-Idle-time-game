/**
 * Tests for the NarrativeBeat entity slice.
 */

import { describe, it, expect } from 'vitest';
import { narrativeNodeSchema } from '@shared/narrativeGraph';
import { createNarrativeBeatDefaults } from '@/entities/narrativeBeat/narrativeBeat.defaults';
import { narrativeBeatDescriptor } from '@/entities/narrativeBeat/narrativeBeat.entity';

describe('NarrativeBeat entity', () => {
  describe('schema', () => {
    it('accepts a valid narrative beat', () => {
      const result = narrativeNodeSchema.safeParse({
        id: 'node_lighthouse_vanish',
        type: 'problem',
        title: 'The Lighthouse Keeper Vanished',
        description: 'Three moons ago the lighthouse went dark. No one has seen the keeper since.',
        objective: 'Investigate the lighthouse',
        reveals: ['keeper_gone', 'sea_cursed'],
      });
      expect(result.success).toBe(true);
    });

    it('accepts a minimal narrative beat', () => {
      const result = narrativeNodeSchema.safeParse({
        id: 'node_start',
        type: 'investigation',
        title: 'Start',
        description: 'The adventure begins.',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid beat type', () => {
      const result = narrativeNodeSchema.safeParse({
        id: 'node_test',
        type: 'invalid_type',
        title: 'Test',
        description: 'Description.',
      });
      expect(result.success).toBe(false);
    });

    it('validates all beat types', () => {
      const types = ['problem', 'investigation', 'discovery', 'choice', 'consequence', 'climax', 'resolution'];
      for (const type of types) {
        const result = narrativeNodeSchema.safeParse({
          id: 'node_test',
          type,
          title: 'Test',
          description: 'Description.',
        });
        expect(result.success).toBe(true);
      }
    });
  });

  describe('defaults', () => {
    it('creates a default narrative beat', () => {
      const beat = createNarrativeBeatDefaults('node_test');
      expect(beat.id).toBe('node_test');
      expect(beat.type).toBe('problem');
      const result = narrativeNodeSchema.safeParse(beat);
      expect(result.success).toBe(true);
    });
  });

  describe('descriptor', () => {
    it('has correct entity type', () => {
      expect(narrativeBeatDescriptor.type).toBe('narrativeBeat');
      expect(narrativeBeatDescriptor.layer).toBe('narrative');
    });
  });
});
