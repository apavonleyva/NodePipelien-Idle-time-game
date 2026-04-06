import { describe, it, expect } from 'vitest';
import { factionSchema } from '../../shared-schemas/faction';
import { createFactionDefaults } from '@/entities/faction/faction.defaults';
import { factionSemanticCheck } from '@/entities/faction/faction.validators';
import type { ValidationContext } from '@/engine/validation/types';

// ---------------------------------------------------------------------------
// Test factory helpers
// ---------------------------------------------------------------------------

/**
 * Build a minimal ValidationContext node entry for a faction.
 * Only the fields required by ValidationContext (id, entityType, data) are needed.
 */
function makeFactionContextNode(data: Record<string, unknown>): ValidationContext['nodes'][number] {
  return {
    id: String(data['id'] ?? 'fac_test'),
    entityType: 'faction',
    data,
  };
}

/**
 * Build a ValidationContext with only faction nodes and no edges.
 */
function makeContext(nodes: ValidationContext['nodes']): ValidationContext {
  return {
    nodes,
    edges: [],
    allIds: new Set(nodes.map((n) => n.id)),
  };
}

// ---------------------------------------------------------------------------
// Schema validation
// ---------------------------------------------------------------------------

describe('factionSchema', () => {
  describe('when given a valid faction', () => {
    it('accepts a fully-populated faction', () => {
      const valid = {
        id: 'fac_iron_guild',
        name: 'Iron Guild',
        description: 'A powerful merchant guild that controls trade across the continent.',
        motivation: 'Profit above all else.',
        relations: {
          fac_thieves: 'hostile',
          fac_crown: 'neutral',
        },
        spriteUrl: 'sprites/factions/iron_guild.png',
      };
      expect(factionSchema.safeParse(valid).success).toBe(true);
    });

    it('accepts a minimal faction with only required fields', () => {
      const minimal = {
        id: 'fac_minimal',
        name: 'The Wanderers',
        description: 'Nomads who roam the borderlands.',
      };
      expect(factionSchema.safeParse(minimal).success).toBe(true);
    });

    it('accepts all valid relation values', () => {
      const withAllRelations = {
        id: 'fac_test',
        name: 'Test Faction',
        description: 'A faction used for testing relations.',
        relations: {
          fac_a: 'allied',
          fac_b: 'neutral',
          fac_c: 'hostile',
          fac_d: 'rival',
        },
      };
      expect(factionSchema.safeParse(withAllRelations).success).toBe(true);
    });

    it('accepts a faction without optional fields', () => {
      const noOptionals = {
        id: 'fac_bare',
        name: 'Bare Faction',
        description: 'No optional fields at all.',
      };
      const result = factionSchema.safeParse(noOptionals);
      expect(result.success).toBe(true);
    });
  });

  describe('when given invalid data', () => {
    it('rejects a faction missing the name field', () => {
      const missingName = {
        id: 'fac_broken',
        description: 'No name here.',
      };
      expect(factionSchema.safeParse(missingName).success).toBe(false);
    });

    it('rejects a faction missing the description field', () => {
      const missingDescription = {
        id: 'fac_broken',
        name: 'Broken Faction',
      };
      expect(factionSchema.safeParse(missingDescription).success).toBe(false);
    });

    it('rejects a faction with an empty name', () => {
      const emptyName = {
        id: 'fac_empty',
        name: '',
        description: 'Valid description.',
      };
      expect(factionSchema.safeParse(emptyName).success).toBe(false);
    });

    it('rejects a faction with an empty description', () => {
      const emptyDesc = {
        id: 'fac_empty',
        name: 'Empty Desc Faction',
        description: '',
      };
      expect(factionSchema.safeParse(emptyDesc).success).toBe(false);
    });

    it('rejects a faction with an ID that lacks the fac_ prefix', () => {
      const wrongPrefix = {
        id: 'faction_wrong',
        name: 'Wrong Prefix',
        description: 'ID does not use the fac_ prefix.',
      };
      expect(factionSchema.safeParse(wrongPrefix).success).toBe(false);
    });

    it('rejects an invalid relation value', () => {
      const badRelation = {
        id: 'fac_test',
        name: 'Test',
        description: 'Valid description here.',
        relations: {
          fac_other: 'friendly', // not in the allowed enum
        },
      };
      expect(factionSchema.safeParse(badRelation).success).toBe(false);
    });

    it('rejects unknown fields (strict mode)', () => {
      const withExtra = {
        id: 'fac_strict',
        name: 'Strict Test',
        description: 'Testing strict mode rejection.',
        unknownField: 'this should not be here',
      };
      expect(factionSchema.safeParse(withExtra).success).toBe(false);
    });

    it('rejects a name that exceeds 100 characters', () => {
      const longName = {
        id: 'fac_long',
        name: 'A'.repeat(101),
        description: 'Valid description.',
      };
      expect(factionSchema.safeParse(longName).success).toBe(false);
    });

    it('rejects a description that exceeds 2000 characters', () => {
      const longDesc = {
        id: 'fac_long',
        name: 'Long Desc Faction',
        description: 'A'.repeat(2001),
      };
      expect(factionSchema.safeParse(longDesc).success).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

describe('createFactionDefaults', () => {
  it('returns data that passes schema validation', () => {
    const defaults = createFactionDefaults('fac_new');
    const result = factionSchema.safeParse(defaults);
    expect(result.success).toBe(true);
  });

  it('uses the provided ID', () => {
    const defaults = createFactionDefaults('fac_my_faction');
    expect(defaults.id).toBe('fac_my_faction');
  });

  it('has non-empty name and description', () => {
    const defaults = createFactionDefaults('fac_check');
    expect(defaults.name.length).toBeGreaterThan(0);
    expect(defaults.description.length).toBeGreaterThan(0);
  });

  it('does not include relation targets by default', () => {
    const defaults = createFactionDefaults('fac_isolated');
    // relations is optional — default should produce no stale cross-refs
    expect(defaults.relations).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Semantic validator
// ---------------------------------------------------------------------------

describe('factionSemanticCheck', () => {
  describe('when all relation targets exist in the graph', () => {
    it('returns no issues', () => {
      const faction: Record<string, unknown> = {
        id: 'fac_alpha',
        name: 'Alpha',
        description: 'The first faction.',
        relations: { fac_beta: 'allied' },
      };
      const ally: Record<string, unknown> = {
        id: 'fac_beta',
        name: 'Beta',
        description: 'The second faction.',
      };

      const context = makeContext([
        makeFactionContextNode(faction),
        makeFactionContextNode(ally),
      ]);

      const issues = factionSemanticCheck.run(context);
      expect(issues).toHaveLength(0);
    });
  });

  describe('when a relation target does not exist in the graph', () => {
    it('emits a warning for each unknown target', () => {
      const faction: Record<string, unknown> = {
        id: 'fac_alpha',
        name: 'Alpha',
        description: 'The first faction.',
        relations: {
          fac_ghost: 'hostile',   // does not exist
          fac_phantom: 'rival',   // does not exist
        },
      };

      const context = makeContext([makeFactionContextNode(faction)]);
      const issues = factionSemanticCheck.run(context);

      expect(issues).toHaveLength(2);
      expect(issues.every((i) => i.severity === 'warning')).toBe(true);
      expect(issues.every((i) => i.checkId === 'faction-semantic')).toBe(true);
      expect(issues.every((i) => i.nodeId === 'fac_alpha')).toBe(true);
    });

    it('includes the unknown target ID in the message', () => {
      const faction: Record<string, unknown> = {
        id: 'fac_loner',
        name: 'Loner',
        description: 'A faction with a dangling reference.',
        relations: { fac_missing: 'neutral' },
      };

      const context = makeContext([makeFactionContextNode(faction)]);
      const issues = factionSemanticCheck.run(context);

      expect(issues[0].message).toContain('fac_missing');
    });
  });

  describe('when a faction has no relations', () => {
    it('returns no issues', () => {
      const faction: Record<string, unknown> = {
        id: 'fac_solo',
        name: 'Solo Faction',
        description: 'This faction has no defined relations.',
      };

      const context = makeContext([makeFactionContextNode(faction)]);
      const issues = factionSemanticCheck.run(context);

      expect(issues).toHaveLength(0);
    });
  });

  describe('when the context contains non-faction nodes', () => {
    it('ignores non-faction node types', () => {
      const npcNode: ValidationContext['nodes'][number] = {
        id: 'npc_elder',
        entityType: 'npc',
        data: { id: 'npc_elder', name: 'Elder Oak' },
      };

      const context: ValidationContext = {
        nodes: [npcNode],
        edges: [],
        allIds: new Set(['npc_elder']),
      };

      const issues = factionSemanticCheck.run(context);
      expect(issues).toHaveLength(0);
    });
  });

  describe('when the context is empty', () => {
    it('returns no issues for an empty graph', () => {
      const context = makeContext([]);
      const issues = factionSemanticCheck.run(context);
      expect(issues).toHaveLength(0);
    });
  });
});
