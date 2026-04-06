/**
 * EffectResolver — Calculates final stat values from base stats + active effects.
 * Resolution order: base → flat → percent → multiplier
 */

import type { EffectDefinition } from '@/types/game'
import type { ActiveEffect } from '@/types/state'

export function resolveStats(
  baseStats: Record<string, number>,
  activeEffects: ActiveEffect[],
  effectDefs: EffectDefinition[],
  now: number = Date.now()
): Record<string, number> {
  const resolved = { ...baseStats }

  // Filter to non-expired effects
  const live = activeEffects.filter(ae => !ae.expiresAt || ae.expiresAt > now)

  // Collect all modifiers grouped by type
  const flats: { stat: string; value: number }[] = []
  const percents: { stat: string; value: number }[] = []
  const multipliers: { stat: string; value: number }[] = []

  for (const ae of live) {
    const def = effectDefs.find(e => e.id === ae.effectId)
    if (!def) continue

    for (const mod of def.modifiers) {
      switch (mod.type) {
        case 'flat': flats.push(mod); break
        case 'percent': percents.push(mod); break
        case 'multiplier': multipliers.push(mod); break
      }
    }
  }

  // Apply in order
  for (const { stat, value } of flats) {
    resolved[stat] = (resolved[stat] ?? 0) + value
  }
  for (const { stat, value } of percents) {
    resolved[stat] = (resolved[stat] ?? 0) * (1 + value / 100)
  }
  for (const { stat, value } of multipliers) {
    resolved[stat] = (resolved[stat] ?? 0) * value
  }

  // Round all stats
  for (const key of Object.keys(resolved)) {
    resolved[key] = Math.round(resolved[key] * 100) / 100
  }

  return resolved
}
