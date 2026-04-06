import { describe, it, expect } from 'vitest';
import { locationSchema } from '../../shared-schemas/location';
import { createLocationDefaults } from '@/entities/location/location.defaults';
import { locationSemanticCheck } from '@/entities/location/location.validators';
import type { ValidationContext } from '@/engine/validation/types';

// ---------------------------------------------------------------------------
// Test factory helpers
// ---------------------------------------------------------------------------

/**
 * Build a minimal ValidationContext node entry for a location.
 */
function makeLocationContextNode(data: Record<string, unknown>): ValidationContext['nodes'][number] {
  return {
    id: String(data['id'] ?? 'loc_test'),
    entityType: 'location',
    data,
  };
}

/**
 * Build a ValidationContext for location tests with no edges.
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

describe('locationSchema', () => {
  describe('when given a valid location', () => {
    it('accepts a fully-populated location', () => {
      const valid = {
        id: 'loc_iron_city',
        name: 'Iron City',
        description: 'A sprawling industrial metropolis built on the bones of an ancient forest.',
        biomeType: 'urban',
        controlledBy: 'fac_iron_guild',
        parentLocationId: 'loc_northern_reaches',
        spriteUrl: 'sprites/locations/iron_city.png',
      };
      expect(locationSchema.safeParse(valid).success).toBe(true);
    });

    it('accepts a minimal location with only required fields', () => {
      const minimal = {
        id: 'loc_crossroads',
        name: 'Crossroads',
        description: 'A dusty junction where four roads meet.',
      };
      expect(locationSchema.safeParse(minimal).success).toBe(true);
    });

    it('accepts a location without optional fields', () => {
      const noOptionals = {
        id: 'loc_bare',
        name: 'Bare Location',
        description: 'No optional fields present.',
      };
      const result = locationSchema.safeParse(noOptionals);
      expect(result.success).toBe(true);
    });

    it('accepts a location with only biomeType set among optionals', () => {
      const withBiome = {
        id: 'loc_swamp',
        name: 'Murk Swamp',
        description: 'Fetid waters and gnarled trees.',
        biomeType: 'wetland',
      };
      expect(locationSchema.safeParse(withBiome).success).toBe(true);
    });
  });

  describe('when given invalid data', () => {
    it('rejects a location missing the name field', () => {
      const missingName = {
        id: 'loc_broken',
        description: 'No name provided.',
      };
      expect(locationSchema.safeParse(missingName).success).toBe(false);
    });

    it('rejects a location missing the description field', () => {
      const missingDescription = {
        id: 'loc_broken',
        name: 'Broken Location',
      };
      expect(locationSchema.safeParse(missingDescription).success).toBe(false);
    });

    it('rejects a location with an empty name', () => {
      const emptyName = {
        id: 'loc_empty',
        name: '',
        description: 'Valid description.',
      };
      expect(locationSchema.safeParse(emptyName).success).toBe(false);
    });

    it('rejects a location with an empty description', () => {
      const emptyDesc = {
        id: 'loc_empty',
        name: 'Empty Desc Location',
        description: '',
      };
      expect(locationSchema.safeParse(emptyDesc).success).toBe(false);
    });

    it('rejects a location with an ID that lacks the loc_ prefix', () => {
      const wrongPrefix = {
        id: 'location_wrong',
        name: 'Wrong Prefix',
        description: 'ID does not use the loc_ prefix.',
      };
      expect(locationSchema.safeParse(wrongPrefix).success).toBe(false);
    });

    it('rejects unknown fields (strict mode)', () => {
      const withExtra = {
        id: 'loc_strict',
        name: 'Strict Test',
        description: 'Testing strict mode rejection.',
        population: 5000, // not in schema
      };
      expect(locationSchema.safeParse(withExtra).success).toBe(false);
    });

    it('rejects a name that exceeds 100 characters', () => {
      const longName = {
        id: 'loc_long',
        name: 'A'.repeat(101),
        description: 'Valid description.',
      };
      expect(locationSchema.safeParse(longName).success).toBe(false);
    });

    it('rejects a description that exceeds 2000 characters', () => {
      const longDesc = {
        id: 'loc_long',
        name: 'Long Desc Location',
        description: 'A'.repeat(2001),
      };
      expect(locationSchema.safeParse(longDesc).success).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

describe('createLocationDefaults', () => {
  it('returns data that passes schema validation', () => {
    const defaults = createLocationDefaults('loc_new');
    const result = locationSchema.safeParse(defaults);
    expect(result.success).toBe(true);
  });

  it('uses the provided ID', () => {
    const defaults = createLocationDefaults('loc_my_place');
    expect(defaults.id).toBe('loc_my_place');
  });

  it('has non-empty name and description', () => {
    const defaults = createLocationDefaults('loc_check');
    expect(defaults.name.length).toBeGreaterThan(0);
    expect(defaults.description.length).toBeGreaterThan(0);
  });

  it('does not set controlledBy or parentLocationId by default', () => {
    const defaults = createLocationDefaults('loc_unlinked');
    // Defaults should not embed stale cross-references
    expect(defaults.controlledBy).toBeUndefined();
    expect(defaults.parentLocationId).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Semantic validator
// ---------------------------------------------------------------------------

describe('locationSemanticCheck', () => {
  describe('when controlledBy references an existing node', () => {
    it('returns no issues', () => {
      const location: Record<string, unknown> = {
        id: 'loc_harbor',
        name: 'Harbor District',
        description: 'The bustling port area.',
        controlledBy: 'fac_merchants',
      };
      const faction: ValidationContext['nodes'][number] = {
        id: 'fac_merchants',
        entityType: 'faction',
        data: { id: 'fac_merchants', name: 'Merchants' },
      };

      const context: ValidationContext = {
        nodes: [makeLocationContextNode(location), faction],
        edges: [],
        allIds: new Set(['loc_harbor', 'fac_merchants']),
      };

      const issues = locationSemanticCheck.run(context);
      expect(issues).toHaveLength(0);
    });
  });

  describe('when controlledBy references a non-existent node', () => {
    it('emits a warning', () => {
      const location: Record<string, unknown> = {
        id: 'loc_outpost',
        name: 'Frontier Outpost',
        description: 'A remote outpost on the edge of the known world.',
        controlledBy: 'fac_ghost',
      };

      const context = makeContext([makeLocationContextNode(location)]);
      const issues = locationSemanticCheck.run(context);

      expect(issues).toHaveLength(1);
      expect(issues[0].severity).toBe('warning');
      expect(issues[0].checkId).toBe('location-semantic');
      expect(issues[0].nodeId).toBe('loc_outpost');
      expect(issues[0].message).toContain('fac_ghost');
    });
  });

  describe('when parentLocationId references an existing node', () => {
    it('returns no issues', () => {
      const child: Record<string, unknown> = {
        id: 'loc_alley',
        name: 'Dark Alley',
        description: 'A narrow passage between tall buildings.',
        parentLocationId: 'loc_city',
      };
      const parent: Record<string, unknown> = {
        id: 'loc_city',
        name: 'The City',
        description: 'A vast urban expanse.',
      };

      const context = makeContext([
        makeLocationContextNode(child),
        makeLocationContextNode(parent),
      ]);

      const issues = locationSemanticCheck.run(context);
      expect(issues).toHaveLength(0);
    });
  });

  describe('when parentLocationId references a non-existent node', () => {
    it('emits a warning', () => {
      const location: Record<string, unknown> = {
        id: 'loc_orphan',
        name: 'Orphan Room',
        description: 'A chamber whose parent location no longer exists.',
        parentLocationId: 'loc_deleted_dungeon',
      };

      const context = makeContext([makeLocationContextNode(location)]);
      const issues = locationSemanticCheck.run(context);

      expect(issues).toHaveLength(1);
      expect(issues[0].severity).toBe('warning');
      expect(issues[0].checkId).toBe('location-semantic');
      expect(issues[0].message).toContain('loc_deleted_dungeon');
    });
  });

  describe('when both controlledBy and parentLocationId are unknown', () => {
    it('emits two warnings, one for each broken reference', () => {
      const location: Record<string, unknown> = {
        id: 'loc_double_broken',
        name: 'Doubly Broken',
        description: 'Both cross-references point to nothing.',
        controlledBy: 'fac_nobody',
        parentLocationId: 'loc_nowhere',
      };

      const context = makeContext([makeLocationContextNode(location)]);
      const issues = locationSemanticCheck.run(context);

      expect(issues).toHaveLength(2);
      expect(issues.every((i) => i.severity === 'warning')).toBe(true);
      expect(issues.every((i) => i.nodeId === 'loc_double_broken')).toBe(true);
    });
  });

  describe('when a location has no cross-references', () => {
    it('returns no issues', () => {
      const standalone: Record<string, unknown> = {
        id: 'loc_standalone',
        name: 'Standalone',
        description: 'No references at all.',
      };

      const context = makeContext([makeLocationContextNode(standalone)]);
      const issues = locationSemanticCheck.run(context);

      expect(issues).toHaveLength(0);
    });
  });

  describe('when the context contains non-location nodes', () => {
    it('ignores non-location entity types', () => {
      const npcNode: ValidationContext['nodes'][number] = {
        id: 'npc_guard',
        entityType: 'npc',
        data: { id: 'npc_guard', name: 'Guard' },
      };

      const context: ValidationContext = {
        nodes: [npcNode],
        edges: [],
        allIds: new Set(['npc_guard']),
      };

      const issues = locationSemanticCheck.run(context);
      expect(issues).toHaveLength(0);
    });
  });

  describe('when the context is empty', () => {
    it('returns no issues for an empty graph', () => {
      const context = makeContext([]);
      const issues = locationSemanticCheck.run(context);
      expect(issues).toHaveLength(0);
    });
  });
});
