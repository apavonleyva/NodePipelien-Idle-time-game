/**
 * Tests for the serializers used by exportPipeline.
 * Each serializer accepts valid entity data → returns correct JSON shape.
 * Each serializer rejects malformed input → surfaces errors.
 */

import { describe, it, expect } from 'vitest'
import { serializeWorldBible } from '@/export/serializers/worldBible.serializer'
import { serializeFactions } from '@/export/serializers/faction.serializer'
import { serializeLocations } from '@/export/serializers/location.serializer'
import { serializeNpcs } from '@/export/serializers/npc.serializer'
import { serializeQuests } from '@/export/serializers/quest.serializer'
import { slugify } from '@/export/exportPipeline'
import type { WorldConcept, GameConfig, FactionDefinition } from '@/types/game'

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const validConcept: WorldConcept = {
  name: 'The Ember Wastes',
  theme: 'post-apocalyptic',
  description: 'A world scorched by ancient war-magic',
  setting: 'Ash plains and ruined spires',
  tone: 'grim',
  keywords: ['ash', 'ruin', 'survival', 'magic', 'war'],
}

const validConfig: GameConfig = {
  gameName: 'Ember Wastes',
  version: '1.0',
  tickRateMs: 1000,
  autoSaveIntervalSeconds: 30,
  startingBiomeId: 'bi_ash_plains',
  startingStats: { stat_health: 100, stat_attack: 10 },
  startingInventory: [{ itemId: 'item_gold', amount: 10 }],
  primaryCurrencyId: 'item_gold',
  rebirth: {
    enabled: false,
    requirements: undefined,
    soulXpFormula: { base: 100, perLevel: 50 },
    bonuses: [],
    resets: [],
    persists: [],
  },
}

const validFaction: FactionDefinition = {
  id: 'fac_scavengers',
  name: 'The Scavengers',
  description: 'Roving bands that pick the ruins clean',
  alignment: 'chaotic',
}

// ─── serializeWorldBible ──────────────────────────────────────────────────────

describe('serializeWorldBible', () => {
  it('returns no errors and valid data for a complete world concept + config', () => {
    const result = serializeWorldBible(validConcept, validConfig, 'ember wastes')
    expect(result.errors).toHaveLength(0)
    expect(result.data).not.toBeNull()
    expect(result.data?.schemaVersion).toBe('1.0')
    expect(result.data?.worldConcept).toEqual(validConcept)
    expect(result.data?.config).toEqual(validConfig)
    expect(result.data?.prompt).toBe('ember wastes')
  })

  it('returns an error when worldConcept is null', () => {
    const result = serializeWorldBible(null, null, '')
    expect(result.errors.length).toBeGreaterThan(0)
    expect(result.data).toBeNull()
  })

  it('emits a warning (not error) when config is null', () => {
    const result = serializeWorldBible(validConcept, null, 'test')
    expect(result.errors).toHaveLength(0)
    expect(result.warnings.length).toBeGreaterThan(0)
    expect(result.data).not.toBeNull()
  })

  it('returns an error for an invalid concept (empty name)', () => {
    const bad = { ...validConcept, name: '' }
    const result = serializeWorldBible(bad as WorldConcept, null, '')
    expect(result.errors.length).toBeGreaterThan(0)
    expect(result.data).toBeNull()
  })

  it('createdAt is a recent timestamp', () => {
    const before = Date.now()
    const result = serializeWorldBible(validConcept, null, '')
    const after = Date.now()
    expect(result.data?.createdAt).toBeGreaterThanOrEqual(before)
    expect(result.data?.createdAt).toBeLessThanOrEqual(after)
  })
})

// ─── serializeFactions ────────────────────────────────────────────────────────

describe('serializeFactions', () => {
  it('returns empty array + warning for empty input', () => {
    const result = serializeFactions([])
    expect(result.data).toEqual([])
    expect(result.errors).toHaveLength(0)
    expect(result.warnings.length).toBeGreaterThan(0)
  })

  it('serializes a valid faction correctly', () => {
    const result = serializeFactions([validFaction])
    expect(result.errors).toHaveLength(0)
    expect(result.data).toHaveLength(1)
    expect(result.data?.[0].id).toBe('fac_scavengers')
  })

  it('rejects duplicate faction IDs', () => {
    const result = serializeFactions([validFaction, { ...validFaction }])
    expect(result.errors.some(e => e.includes('Duplicate'))).toBe(true)
    expect(result.data).toBeNull()
  })

  it('returns error for faction with empty id', () => {
    const bad = { ...validFaction, id: '' }
    const result = serializeFactions([bad as FactionDefinition])
    expect(result.errors.length).toBeGreaterThan(0)
  })
})

// ─── serializeLocations ───────────────────────────────────────────────────────

describe('serializeLocations', () => {
  it('returns empty array + warning for empty input', () => {
    const result = serializeLocations([])
    expect(result.data).toEqual([])
    expect(result.warnings.length).toBeGreaterThan(0)
  })

  it('serializes a valid biome', () => {
    const biome = {
      id: 'bi_ash_plains',
      name: 'Ash Plains',
      description: 'A flat expanse of grey ash',
      connectedBiomes: [] as string[],
    }
    const result = serializeLocations([biome as Parameters<typeof serializeLocations>[0][number]])
    expect(result.errors).toHaveLength(0)
    expect(result.data).toHaveLength(1)
  })
})

// ─── serializeNpcs ────────────────────────────────────────────────────────────

describe('serializeNpcs', () => {
  it('returns empty array + warning for empty input', () => {
    const result = serializeNpcs([])
    expect(result.data).toEqual([])
    expect(result.warnings.length).toBeGreaterThan(0)
  })
})

// ─── serializeQuests ──────────────────────────────────────────────────────────

describe('serializeQuests', () => {
  it('returns empty array + warning for empty input', () => {
    const result = serializeQuests([])
    expect(result.data).toEqual([])
    expect(result.warnings.length).toBeGreaterThan(0)
  })
})

// ─── slugify helper ───────────────────────────────────────────────────────────

describe('slugify', () => {
  it('converts spaces and special chars to hyphens', () => {
    expect(slugify('The Ember Wastes!')).toBe('the-ember-wastes')
  })

  it('lowercases the result', () => {
    expect(slugify('DarkRealm')).toBe('darkrealm')
  })

  it('returns "unnamed-world" for empty input', () => {
    expect(slugify('')).toBe('unnamed-world')
  })

  it('truncates to 60 characters', () => {
    const long = 'a'.repeat(100)
    expect(slugify(long).length).toBeLessThanOrEqual(60)
  })
})
