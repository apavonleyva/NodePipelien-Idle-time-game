import { useState } from 'react'
import { useStore } from '@/store'

interface Props {
  onLoad: (slug: string) => void
}

export function RecentAdventures({ onLoad }: Props) {
  const [open, setOpen] = useState(false)
  const recentAdventures = useStore(s => s.recentAdventures)
  const removeRecentAdventure = useStore(s => s.removeRecentAdventure)

  if (recentAdventures.length === 0) return null

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="px-3 py-1 text-sm rounded transition-colors flex items-center gap-1.5"
        style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-secondary)' }}
        title="Recent adventures"
      >
        <span>Recent</span>
        <span className="w-4 h-4 flex items-center justify-center rounded text-[10px] font-bold"
          style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}>
          {recentAdventures.length}
        </span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 w-72 rounded-xl shadow-xl z-50 overflow-hidden"
            style={{ backgroundColor: 'var(--game-bg-surface)', border: '1px solid var(--game-border)' }}>
            <div className="px-3 py-2 border-b" style={{ borderColor: 'var(--game-border)' }}>
              <span className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--game-text-muted)' }}>
                Recent Adventures
              </span>
            </div>

            <ul className="divide-y max-h-64 overflow-y-auto" style={{ borderColor: 'var(--game-border)' }}>
              {recentAdventures.map(entry => (
                <li key={entry.slug} className="flex items-center gap-2 px-3 py-2 group"
                  style={{ borderColor: 'var(--game-border)' }}>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--game-text-primary)' }}>
                      {entry.slug}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--game-text-muted)' }}>
                      {new Date(entry.exportedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => { onLoad(entry.slug); setOpen(false) }}
                      className="px-2 py-1 text-xs rounded transition-colors"
                      style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}
                      title="Load adventure"
                    >
                      Load
                    </button>
                    <button
                      onClick={() => removeRecentAdventure(entry.slug)}
                      className="px-2 py-1 text-xs rounded transition-colors"
                      style={{ color: 'var(--game-text-muted)' }}
                      title="Remove from recents"
                    >
                      ✕
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}
