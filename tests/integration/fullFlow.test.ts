/**
 * Integration smoke test — end-to-end WorldBible flow:
 *   1. Create a WorldConcept entity (in-memory)
 *   2. Serialize it via serializeWorldBible
 *   3. Validate the serializer output against WorldBibleFileSchema
 *   4. Confirm the output matches the expected shape
 */

import { describe, it, expect } from 'vitest'
import { serializeWorldBible } from '@/export/serializers/worldBible.serializer'
import { WorldBibleFileSchema } from '@/export/schemas'
import type { WorldConcept, GameConfig } from '@/types/game'

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const worldConcept: WorldConcept = {
  name: 'The Crystal Wastes',
  theme: 'post-apocalyptic',
  description: 'A shattered world of crystal deserts and buried cities',
  setting: 'Barren crystalline plains stretching to the horizon',
  tone: 'mysterious',
  keywords: ['crystal', 'ruins', 'survival', 'ancient', 'silence'],
}

const gameConfig: GameConfig = {
  gameName: 'Crystal Wastes',
  version: '1.0',
  tickRateMs: 1000,
  autoSaveIntervalSeconds: 60,
  startingBiomeId: 'bi_crystal_plains',
  startingStats: {
    stat_health: 100,
    stat_attack: 8,
    stat_defense: 5,
  },
  startingInventory: [
    { itemId: 'item_gold',  amount: 50 },
    { itemId: 'item_scrap', amount: 5 },
  ],
  primaryCurrencyId: 'item_gold',
  rebirth: {
    enabled: true,
    requirements: undefined,
    soulXpFormula: { base: 200, perLevel: 100 },
    bonuses: [{ stat: 'stat_health', valuePerRebirth: 10, type: 'flat' }],
    resets: ['inventory', 'skills'],
    persists: ['flags'],
  },
}

// ─── Full flow ────────────────────────────────────────────────────────────────

describe('WorldBible full flow', () => {
  it('serializer returns no errors for valid entity data', () => {
    const result = serializeWorldBible(worldConcept, gameConfig, 'crystal wastes world')
    expect(result.errors).toHaveLength(0)
    expect(result.data).not.toBeNull()
  })

  it('serializer output passes WorldBibleFileSchema validation', () => {
    const result = serializeWorldBible(worldConcept, gameConfig, 'crystal wastes world')
    const schemaResult = WorldBibleFileSchema.safeParse(result.data)
    expect(schemaResult.success).toBe(true)
    if (!schemaResult.success) {
      // Surface Zod errors for debugging
      console.error(schemaResult.error.issues)
    }
  })

  it('output.worldConcept matches the input entity', () => {
    const result = serializeWorldBible(worldConcept, null, 'test')
    expect(result.data?.worldConcept).toEqual(worldConcept)
  })

  it('output.schemaVersion is "1.0"', () => {
    const result = serializeWorldBible(worldConcept, null, 'test')
    expect(result.data?.schemaVersion).toBe('1.0')
  })

  it('output.prompt echoes the input prompt string', () => {
    const result = serializeWorldBible(worldConcept, null, 'my unique prompt')
    expect(result.data?.prompt).toBe('my unique prompt')
  })

  it('output.createdAt is a positive integer (Unix ms)', () => {
    const result = serializeWorldBible(worldConcept, null, '')
    expect(result.data?.createdAt).toBeGreaterThan(0)
    expect(Number.isInteger(result.data?.createdAt)).toBe(true)
  })

  it('round-trip: parsed output re-serializes without errors', () => {
    const result1 = serializeWorldBible(worldConcept, gameConfig, 'test')
    expect(result1.data).not.toBeNull()

    // Re-parse the JSON string to simulate loading from disk
    const asJson = JSON.stringify(result1.data)
    const parsed = JSON.parse(asJson) as typeof result1.data
    const schemaResult = WorldBibleFileSchema.safeParse(parsed)
    expect(schemaResult.success).toBe(true)
  })
})

// ─── Failure modes ────────────────────────────────────────────────────────────

describe('WorldBible full flow — failure modes', () => {
  it('serializer blocks export when worldConcept name is empty', () => {
    const bad = { ...worldConcept, name: '' }
    const result = serializeWorldBible(bad as WorldConcept, null, '')
    expect(result.errors.length).toBeGreaterThan(0)
    expect(result.data).toBeNull()

    // Should not pass the file schema either
    const schemaResult = WorldBibleFileSchema.safeParse(result.data)
    expect(schemaResult.success).toBe(false)
  })

  it('serializer emits warning (not error) when config is omitted', () => {
    const result = serializeWorldBible(worldConcept, null, 'minimal')
    expect(result.errors).toHaveLength(0)
    expect(result.warnings.length).toBeGreaterThan(0)
    // Data is still produced
    expect(result.data).not.toBeNull()
  })
})
