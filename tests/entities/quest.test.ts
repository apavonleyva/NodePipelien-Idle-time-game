/**
 * Tests for the Quest entity slice.
 */

import { describe, it, expect } from 'vitest';
import { questSchema } from '@shared/quest';
import { createQuestDefaults } from '@/entities/quest/quest.defaults';
import { questDescriptor } from '@/entities/quest/quest.entity';

describe('Quest entity', () => {
  describe('schema', () => {
    it('accepts a valid quest', () => {
      const result = questSchema.safeParse({
        id: 'quest_find_key',
        title: 'Find the Lighthouse Key',
        description: 'Search the village for the lighthouse key.',
        objectives: [
          { description: 'Talk to the fisherman', type: 'talk' },
          { description: 'Search the harbor', type: 'explore' },
        ],
      });
      expect(result.success).toBe(true);
    });

    it('accepts a quest with all optional fields', () => {
      const result = questSchema.safeParse({
        id: 'quest_full',
        title: 'Complete Quest',
        description: 'A fully specified quest.',
        npcGiverId: 'npc_elder',
        narrativeBeatId: 'node_start',
        requirements: { level: 5 },
        objectives: [{ description: 'Do the thing', type: 'custom' }],
        rewards: { xp: 100, gold: 50 },
        isRepeatable: true,
      });
      expect(result.success).toBe(true);
    });

    it('rejects a quest with no objectives', () => {
      const result = questSchema.safeParse({
        id: 'quest_empty',
        title: 'Empty Quest',
        description: 'No objectives.',
        objectives: [],
      });
      expect(result.success).toBe(false);
    });

    it('rejects a quest with invalid objective type', () => {
      const result = questSchema.safeParse({
        id: 'quest_bad',
        title: 'Bad Quest',
        description: 'Invalid objective type.',
        objectives: [{ description: 'Do it', type: 'invalid' }],
      });
      expect(result.success).toBe(false);
    });

    it('validates all objective types', () => {
      const types = ['kill', 'collect', 'deliver', 'talk', 'explore', 'craft', 'custom'];
      for (const type of types) {
        const result = questSchema.safeParse({
          id: 'quest_test',
          title: 'Test',
          description: 'Test quest.',
          objectives: [{ description: 'Objective', type }],
        });
        expect(result.success).toBe(true);
      }
    });
  });

  describe('defaults', () => {
    it('creates a default quest', () => {
      const quest = createQuestDefaults('quest_test');
      expect(quest.id).toBe('quest_test');
      expect(quest.objectives.length).toBeGreaterThan(0);
      const result = questSchema.safeParse(quest);
      expect(result.success).toBe(true);
    });
  });

  describe('descriptor', () => {
    it('has correct entity type', () => {
      expect(questDescriptor.type).toBe('quest');
      expect(questDescriptor.layer).toBe('quest');
    });
  });
});
