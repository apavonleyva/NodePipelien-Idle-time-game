/**
 * useGame — React hook for game engine integration.
 */

import { useCallback, useRef, useEffect } from 'react'
import { useStore } from '@/store'
import { GameEngine, RegistryManager } from '@/engine'

export function useGame() {
  const engineRef = useRef<GameEngine | null>(null)
  const registryRef = useRef<RegistryManager>(new RegistryManager())

  const {
    player, world, gameRunning, context, notifications,
    updatePlayer, updateWorld, setGameRunning, addNotification, resetGame,
  } = useStore()

  const initGame = useCallback(() => {
    const registry = registryRef.current
    registry.loadFromContext(context)

    // Initialize player with starting stats if empty
    if (Object.keys(player.stats).length === 0 && context.config) {
      updatePlayer({
        stats: { ...context.config.startingStats },
        inventory: { item_gold: 50, item_wood: 10 },
      })
      updateWorld({
        currentBiomeId: context.config.startingBiomeId,
        unlockedBiomeIds: [context.config.startingBiomeId],
      })
    }

    const engine = new GameEngine(
      registry,
      () => useStore.getState(),
      ({ player: p, world: w }) => {
        if (p) updatePlayer(p)
        if (w) updateWorld(w)
      }
    )

    engineRef.current = engine
    return engine
  }, [context, player.stats, updatePlayer, updateWorld])

  const startGame = useCallback(() => {
    const engine = engineRef.current ?? initGame()
    engine.start()
    setGameRunning(true)
    addNotification('Game started!')
  }, [initGame, setGameRunning, addNotification])

  const stopGame = useCallback(() => {
    engineRef.current?.stop()
    setGameRunning(false)
  }, [setGameRunning])

  const startAction = useCallback((actionId: string) => {
    const action = registryRef.current.actions.get(actionId)
    if (!action) return

    const now = Date.now()
    updatePlayer({
      activeAction: {
        actionId,
        startedAt: now,
        completesAt: now + action.durationSeconds * 1000,
      },
    })
  }, [updatePlayer])

  const cancelAction = useCallback(() => {
    updatePlayer({ activeAction: null })
  }, [updatePlayer])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      engineRef.current?.stop()
    }
  }, [])

  return {
    player,
    world,
    gameRunning,
    notifications,
    registry: registryRef.current,
    startGame,
    stopGame,
    startAction,
    cancelAction,
    resetGame,
    initGame,
  }
}
