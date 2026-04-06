import { useGame } from '@/hooks/useGame'
import type { PlayerState } from '@/types/state'

interface Props {
  player: PlayerState
}

export function ActionPanel({ player }: Props) {
  const { startAction, cancelAction, registry } = useGame()
  const actions = Array.from(registry.actions.values())

  const activeAction = player.activeAction
  const progress = activeAction
    ? Math.min(1, (Date.now() - activeAction.startedAt) / (activeAction.completesAt - activeAction.startedAt))
    : 0

  return (
    <div className="bg-surface-800/50 border border-surface-700 rounded-lg p-4">
      <h2 className="text-sm font-semibold text-surface-300 mb-3">Actions</h2>

      {/* Active Action */}
      {activeAction && (
        <div className="mb-4 bg-surface-900 rounded-lg p-3 border border-surface-600">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-accent-400">
              {registry.actions.get(activeAction.actionId)?.name ?? activeAction.actionId}
            </span>
            <button
              onClick={cancelAction}
              className="text-xs px-2 py-0.5 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30"
            >
              Cancel
            </button>
          </div>
          <div className="w-full bg-surface-700 rounded-full h-2">
            <div
              className="bg-accent-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <div className="text-xs text-surface-500 mt-1">
            {Math.ceil((activeAction.completesAt - Date.now()) / 1000)}s remaining
          </div>
        </div>
      )}

      {/* Action List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {actions.map(action => (
          <button
            key={action.id}
            onClick={() => startAction(action.id)}
            disabled={!!activeAction}
            className="text-left bg-surface-900 hover:bg-surface-700 disabled:opacity-50 disabled:cursor-not-allowed border border-surface-700 rounded-lg p-3 transition-colors"
          >
            <div className="text-sm font-medium text-surface-200">{action.name}</div>
            <div className="text-xs text-surface-500 mt-1">{action.description}</div>
            <div className="flex gap-3 mt-2 text-xs text-surface-400">
              <span>{action.durationSeconds}s</span>
              <span className="text-surface-600">|</span>
              <span>{action.type}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
