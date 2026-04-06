/**
 * SaveManager — Handles game state persistence to localStorage.
 */

import type { PlayerState, WorldState, SaveData } from '@/types/state'

const SAVE_KEY = 'pipeline-idle-save'

export function saveGame(player: PlayerState, world: WorldState): void {
  const data: SaveData = {
    version: '0.1.0',
    savedAt: Date.now(),
    player: { ...player, lastSavedAt: Date.now() },
    world,
  }
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data))
  } catch {
    console.warn('Failed to save game')
  }
}

export function loadGame(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as SaveData
  } catch {
    return null
  }
}

export function deleteSave(): void {
  localStorage.removeItem(SAVE_KEY)
}

export function exportSave(player: PlayerState, world: WorldState): string {
  const data: SaveData = { version: '0.1.0', savedAt: Date.now(), player, world }
  return JSON.stringify(data, null, 2)
}

export function importSave(json: string): SaveData | null {
  try {
    const data = JSON.parse(json)
    if (data.version && data.player && data.world) return data as SaveData
    return null
  } catch {
    return null
  }
}
