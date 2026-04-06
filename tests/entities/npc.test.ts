/**
 * Tests for the NPC entity slice.
 */

import { describe, it, expect } from 'vitest';
import { npcSchema } from '@shared/npc';
import { createNPCDefaults } from '@/entities/npc/npc.defaults';
import { npcDescriptor } from '@/entities/npc/npc.entity';

describe('NPC entity', () => {
  describe('schema', () => {
    it('accepts a valid NPC', () => {
      const result = npcSchema.safeParse({
        id: 'npc_elder_mira',
        name: 'Elder Mira',
        description: 'A wise village elder who remembers the old ways.',
        personality: 'Calm, observant, cryptic',
        title: 'Village Elder',
      });
      expect(result.success).toBe(true);
    });

    it('accepts a minimal NPC', () => {
      const result = npcSchema.safeParse({
        id: 'npc_guard',
        name: 'Guard',
        description: 'A town guard.',
      });
      expect(result.success).toBe(true);
    });

    it('rejects NPC with wrong prefix', () => {
      const result = npcSchema.safeParse({
        id: 'fac_wrong',
        name: 'Wrong',
        description: 'Bad prefix.',
      });
      expect(result.success).toBe(false);
    });

    it('rejects NPC with missing name', () => {
      const result = npcSchema.safeParse({
        id: 'npc_test',
        description: 'No name.',
      });
      expect(result.success).toBe(false);
    });

    it('rejects NPC with extra fields (strict mode)', () => {
      const result = npcSchema.safeParse({
        id: 'npc_test',
        name: 'Test',
        description: 'Description.',
        extraField: 'should not be here',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('defaults', () => {
    it('creates a default NPC', () => {
      const npc = createNPCDefaults('npc_test');
      expect(npc.id).toBe('npc_test');
      expect(npc.name).toBe('Unnamed NPC');
      const result = npcSchema.safeParse(npc);
      expect(result.success).toBe(true);
    });
  });

  describe('descriptor', () => {
    it('has correct entity type', () => {
      expect(npcDescriptor.type).toBe('npc');
      expect(npcDescriptor.layer).toBe('npc');
      expect(npcDescriptor.displayName).toBe('NPC');
    });
  });
});
