/**
 * Tests for wizard-specific LLM prompt templates.
 */

import { describe, it, expect } from 'vitest';
import { npcPrompt } from '@/llm/promptTemplates/npc';
import { narrativeBeatPrompt } from '@/llm/promptTemplates/narrativeBeat';
import { questPrompt } from '@/llm/promptTemplates/quest';

describe('wizard prompt templates', () => {
  describe('npcPrompt', () => {
    it('builds a prompt with world context', () => {
      const prompt = npcPrompt.buildPrompt({
        worldPremise: 'A tide-cursed fishing village',
        factions: ['The Sea Watch', 'Lighthouse Guild'],
        locations: ['The Harbor', 'The Lighthouse'],
        userPrompt: 'a mysterious traveler',
      });

      expect(prompt).toContain('tide-cursed fishing village');
      expect(prompt).toContain('The Sea Watch');
      expect(prompt).toContain('mysterious traveler');
      expect(prompt).toContain('npc_');
      expect(prompt).toContain('JSON object');
    });

    it('builds a minimal prompt without context', () => {
      const prompt = npcPrompt.buildPrompt({});
      expect(prompt).toContain('npc_');
      expect(prompt).toContain('JSON object');
    });

    it('includes existing NPCs for distinctness', () => {
      const prompt = npcPrompt.buildPrompt({
        existingNpcs: ['Elder Mira', 'Fisherman Jack'],
      });
      expect(prompt).toContain('Elder Mira');
      expect(prompt).toContain('distinct');
    });
  });

  describe('narrativeBeatPrompt', () => {
    it('builds a prompt with full context', () => {
      const prompt = narrativeBeatPrompt.buildPrompt({
        worldPremise: 'A dark forest realm',
        archetype: 'mystery',
        factions: ['The Rangers'],
        npcs: ['Elder Oak'],
        locations: ['Darkwood'],
        existingBeats: ['The Forest Awakens'],
      });

      expect(prompt).toContain('dark forest realm');
      expect(prompt).toContain('mystery');
      expect(prompt).toContain('node_');
      expect(prompt).toContain('problem');
    });

    it('handles first beat scenario', () => {
      const prompt = narrativeBeatPrompt.buildPrompt({
        worldPremise: 'Test world',
      });
      expect(prompt).toContain('first narrative beat');
    });
  });

  describe('questPrompt', () => {
    it('builds a prompt with NPCs and narrative context', () => {
      const prompt = questPrompt.buildPrompt({
        worldPremise: 'A village under siege',
        npcs: ['Captain Steel', 'Healer Anne'],
        locations: ['The Barracks'],
        narrativeBeats: ['The Siege Begins'],
      });

      expect(prompt).toContain('village under siege');
      expect(prompt).toContain('Captain Steel');
      expect(prompt).toContain('quest_');
      expect(prompt).toContain('objectives');
    });

    it('includes all objective types in schema', () => {
      const prompt = questPrompt.buildPrompt({});
      expect(prompt).toContain('kill');
      expect(prompt).toContain('collect');
      expect(prompt).toContain('deliver');
      expect(prompt).toContain('talk');
      expect(prompt).toContain('explore');
      expect(prompt).toContain('craft');
      expect(prompt).toContain('custom');
    });
  });
});
