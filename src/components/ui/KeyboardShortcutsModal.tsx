import { groupedShortcuts } from '@/config/keybindings'

interface Props {
  open: boolean
  onClose: () => void
}

export function KeyboardShortcutsModal({ open, onClose }: Props) {
  if (!open) return null

  const groups = groupedShortcuts()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      <div className="relative w-full max-w-md bg-surface-900 border border-surface-700 rounded-xl shadow-2xl p-6 mx-4">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-surface-100">Keyboard Shortcuts</h2>
          <button
            onClick={onClose}
            className="text-surface-500 hover:text-surface-200 transition-colors text-lg leading-none"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="space-y-5">
          {Object.entries(groups).map(([group, shortcuts]) => (
            <div key={group}>
              <h3 className="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-2">
                {group}
              </h3>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-surface-800">
                  {shortcuts.map(s => (
                    <tr key={s.id}>
                      <td className="py-1.5 pr-4 text-surface-300">{s.description}</td>
                      <td className="py-1.5 text-right">
                        <kbd className="px-2 py-0.5 text-xs font-mono bg-surface-800 border border-surface-600 rounded text-surface-200">
                          {s.keys}
                        </kbd>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>

        <p className="mt-5 text-xs text-surface-600 text-center">
          Press <kbd className="px-1.5 py-0.5 text-xs font-mono bg-surface-800 border border-surface-700 rounded">?</kbd> or <kbd className="px-1.5 py-0.5 text-xs font-mono bg-surface-800 border border-surface-700 rounded">Esc</kbd> to close
        </p>
      </div>
    </div>
  )
}
