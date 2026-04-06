import type { PlayerState } from '@/types/state'
import type { PipelineContextData } from '@/types/pipeline'
import { xpProgress, xpForNextLevel } from '@/engine/XPCalculator'

interface Props {
  player: PlayerState
  context: PipelineContextData
}

export function SkillsPanel({ player, context }: Props) {
  return (
    <div className="bg-surface-800/50 border border-surface-700 rounded-lg p-4">
      <h2 className="text-sm font-semibold text-surface-300 mb-3">Skills</h2>
      <div className="space-y-3 max-h-64 overflow-y-auto">
        {context.skills.map(skill => {
          const progress = player.skills[skill.id]
          const level = progress?.level ?? 1
          const currentXp = progress?.currentXp ?? 0
          const nextXp = xpForNextLevel(level, skill.xpCurve.baseXp, skill.xpCurve.exponent)
          const pct = xpProgress(currentXp, level, skill.xpCurve.baseXp, skill.xpCurve.exponent)

          return (
            <div key={skill.id}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-surface-200">{skill.name}</span>
                <span className="text-accent-400">Lv.{level}</span>
              </div>
              <div className="w-full bg-surface-700 rounded-full h-1.5">
                <div
                  className="bg-accent-500 h-1.5 rounded-full transition-all"
                  style={{ width: `${Math.max(2, pct * 100)}%` }}
                />
              </div>
              <div className="text-xs text-surface-500 mt-0.5">
                {currentXp} / {nextXp} XP
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
