import { useEffect } from 'react'
import { useGame } from '@/hooks/useGame'
import { useStore } from '@/store'
import { StatsPanel } from './StatsPanel'
import { ActionPanel } from './ActionPanel'
import { InventoryPanel } from './InventoryPanel'
import { SkillsPanel } from './SkillsPanel'
import { QuestPanel } from './QuestPanel'
import { MapPanel } from './MapPanel'
import { NotificationFeed } from './NotificationFeed'

export function GameView() {
  const { player, world, gameRunning, startGame, stopGame, initGame, notifications } = useGame()
  const setMode = useStore(s => s.setMode)
  const context = useStore(s => s.context)

  useEffect(() => {
    initGame()
    startGame()
    return () => stopGame()
  }, [])

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between bg-surface-800/50 border border-surface-700 rounded-lg px-4 py-3">
        <div>
          <h1 className="text-lg font-bold text-accent-400">
            {context.worldConcept?.name ?? 'Idle RPG'}
          </h1>
          <p className="text-xs text-surface-400">
            {context.worldConcept?.description}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-xs px-2 py-1 rounded ${gameRunning ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            {gameRunning ? 'Running' : 'Paused'}
          </span>
          <button
            onClick={() => { stopGame(); setMode('pipeline') }}
            className="text-xs px-3 py-1 bg-surface-700 hover:bg-surface-600 rounded transition-colors"
          >
            Back to Pipeline
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Stats + Map */}
        <div className="lg:col-span-3 space-y-4">
          <StatsPanel player={player} />
          <MapPanel world={world} context={context} />
        </div>

        {/* Center: Actions + Quests */}
        <div className="lg:col-span-6 space-y-4">
          <ActionPanel player={player} />
          <QuestPanel player={player} world={world} context={context} />
        </div>

        {/* Right: Inventory + Skills */}
        <div className="lg:col-span-3 space-y-4">
          <InventoryPanel player={player} context={context} />
          <SkillsPanel player={player} context={context} />
        </div>
      </div>

      {/* Notifications */}
      <NotificationFeed notifications={notifications} />
    </div>
  )
}
