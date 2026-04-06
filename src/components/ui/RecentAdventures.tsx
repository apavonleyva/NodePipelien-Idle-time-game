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
        className="px-3 py-1.5 text-xs font-medium text-surface-400 hover:text-surface-200 hover:bg-surface-800 rounded-lg transition-colors flex items-center gap-1.5"
        title="Recent adventures"
      >
        <span>Recent</span>
        <span className="w-4 h-4 flex items-center justify-center bg-accent-500/20 text-accent-400 rounded text-[10px] font-bold">
          {recentAdventures.length}
        </span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 w-72 bg-surface-900 border border-surface-700 rounded-xl shadow-xl z-50 overflow-hidden">
            <div className="px-3 py-2 border-b border-surface-800">
              <span className="text-xs font-semibold text-surface-500 uppercase tracking-wider">
                Recent Adventures
              </span>
            </div>

            <ul className="divide-y divide-surface-800 max-h-64 overflow-y-auto">
              {recentAdventures.map(entry => (
                <li key={entry.slug} className="flex items-center gap-2 px-3 py-2 hover:bg-surface-800 transition-colors group">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-surface-200 truncate">{entry.slug}</p>
                    <p className="text-xs text-surface-500">
                      {new Date(entry.exportedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => { onLoad(entry.slug); setOpen(false) }}
                      className="px-2 py-1 text-xs bg-accent-500/20 hover:bg-accent-500/40 text-accent-400 rounded transition-colors"
                      title="Load adventure"
                    >
                      Load
                    </button>
                    <button
                      onClick={() => removeRecentAdventure(entry.slug)}
                      className="px-2 py-1 text-xs text-surface-600 hover:text-red-400 hover:bg-red-950/30 rounded transition-colors"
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
