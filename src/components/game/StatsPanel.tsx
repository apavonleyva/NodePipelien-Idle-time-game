import type { PlayerState } from '@/types/state'

interface Props {
  player: PlayerState
}

export function StatsPanel({ player }: Props) {
  const stats = Object.entries(player.stats).filter(([, v]) => v !== 0)

  return (
    <div className="bg-surface-800/50 border border-surface-700 rounded-lg p-4">
      <h2 className="text-sm font-semibold text-surface-300 mb-3">Character Stats</h2>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-surface-400">Name</span>
          <span className="text-surface-100">{player.name}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-surface-400">Level</span>
          <span className="text-accent-400">{player.level}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-surface-400">Play Time</span>
          <span className="text-surface-300">{formatTime(player.playTimeSeconds)}</span>
        </div>
        <hr className="border-surface-700 my-2" />
        {stats.map(([id, value]) => (
          <div key={id} className="flex justify-between text-xs">
            <span className="text-surface-400">{formatStatName(id)}</span>
            <span className="text-surface-200">{typeof value === 'number' ? Math.round(value * 10) / 10 : value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function formatStatName(id: string): string {
  return id.replace('stat_', '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}
