import type { PlayerState, WorldState } from '@/types/state'
import type { PipelineContextData } from '@/types/pipeline'

interface Props {
  player: PlayerState
  world: WorldState
  context: PipelineContextData
}

export function QuestPanel({ player, world, context }: Props) {
  const activeQuests = context.quests.filter(q =>
    player.activeQuestIds.includes(q.id) || (!player.completedQuestIds.includes(q.id) && !q.requirements)
  )
  const completedCount = player.completedQuestIds.length

  return (
    <div className="bg-surface-800/50 border border-surface-700 rounded-lg p-4">
      <h2 className="text-sm font-semibold text-surface-300 mb-3">
        Quests <span className="text-surface-500">({completedCount}/{context.quests.length} completed)</span>
      </h2>
      <div className="space-y-3 max-h-64 overflow-y-auto">
        {activeQuests.length === 0 ? (
          <p className="text-xs text-surface-500">No active quests. Progress further to unlock more.</p>
        ) : (
          activeQuests.map(quest => {
            const isCompleted = player.completedQuestIds.includes(quest.id)
            return (
              <div
                key={quest.id}
                className={`border rounded-lg p-3 ${
                  isCompleted ? 'border-green-500/30 bg-green-500/5' : 'border-surface-600 bg-surface-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-medium ${isCompleted ? 'text-green-400' : 'text-surface-200'}`}>
                    {quest.name}
                  </span>
                  {isCompleted && (
                    <span className="text-xs text-green-400">Complete</span>
                  )}
                </div>
                <p className="text-xs text-surface-400 mt-1">{quest.description}</p>
                {!isCompleted && (
                  <div className="mt-2 space-y-1">
                    {quest.objectives.map((obj: { id: string; description: string }) => (
                      <div key={obj.id} className="flex items-center gap-2 text-xs">
                        <span className="w-3 h-3 rounded-sm border border-surface-500 flex-shrink-0" />
                        <span className="text-surface-400">{obj.description}</span>
                      </div>
                    ))}
                  </div>
                )}
                {quest.rewards.gold && (
                  <div className="mt-2 text-xs text-amber-400">
                    Reward: {quest.rewards.gold} Gold
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
