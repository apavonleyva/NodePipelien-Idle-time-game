import { useState, useEffect } from 'react'
import { useStore } from '@/store'
import { exportPipeline, slugify } from '@/export/exportPipeline'
import type { ExportResult } from '@/export/types'

interface Props {
  open: boolean
  onClose: () => void
}

type Phase = 'idle' | 'validating' | 'writing' | 'done'

export function ExportDialog({ open, onClose }: Props) {
  const context = useStore(s => s.context)
  const addRecentAdventure = useStore(s => s.addRecentAdventure)

  const derivedSlug = context.worldConcept
    ? slugify(context.worldConcept.name)
    : 'unnamed-world'

  const [worldSlug, setWorldSlug] = useState(derivedSlug)
  const [phase, setPhase] = useState<Phase>('idle')
  const [result, setResult] = useState<ExportResult | null>(null)

  // Re-derive slug when world concept changes
  useEffect(() => {
    setWorldSlug(slugify(context.worldConcept?.name ?? 'unnamed-world'))
    setResult(null)
    setPhase('idle')
  }, [context.worldConcept])

  if (!open) return null

  const hasBlockingErrors = result ? result.errors.length > 0 : false
  const isWorking = phase === 'validating' || phase === 'writing'

  const handleExport = async () => {
    setPhase('validating')
    setResult(null)

    const exportResult = await exportPipeline(context, { worldSlug })

    if (!exportResult.success) {
      setResult(exportResult)
      setPhase('idle')
      return
    }

    setPhase('writing')
    // Writing is handled inside exportPipeline; at this point it's already done
    setResult(exportResult)
    setPhase('done')
    addRecentAdventure({
      slug: worldSlug,
      exportedAt: Date.now(),
      path: exportResult.outputPath,
    })
  }

  const handleClose = () => {
    if (isWorking) return
    setPhase('idle')
    setResult(null)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={handleClose} />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-surface-900 border border-surface-700 rounded-xl shadow-2xl p-6 mx-4">
        <h2 className="text-lg font-bold text-surface-100 mb-4">Export Adventure</h2>

        {/* Slug field */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-surface-300 mb-1">
            World slug
          </label>
          <div className="flex gap-2 items-center">
            <input
              type="text"
              value={worldSlug}
              onChange={e => setWorldSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
              disabled={isWorking}
              className="flex-1 bg-surface-800 border border-surface-600 rounded-lg px-3 py-2 text-surface-100 text-sm focus:border-accent-500 focus:outline-none disabled:opacity-50"
            />
          </div>
          <p className="mt-1 text-xs text-surface-500">
            Writes to: <span className="text-surface-400 font-mono">adventureData/{worldSlug}/</span>
          </p>
        </div>

        {/* Pre-export validation summary */}
        {result && !result.success && (
          <div className="mb-4 space-y-2">
            {result.errors.length > 0 && (
              <div className="rounded-lg bg-red-900/30 border border-red-700 p-3">
                <p className="text-xs font-semibold text-red-400 mb-1">
                  {result.errors.length} blocking error{result.errors.length !== 1 ? 's' : ''}
                </p>
                <ul className="space-y-0.5 max-h-32 overflow-y-auto">
                  {result.errors.map((e, i) => (
                    <li key={i} className="text-xs text-red-300 font-mono">{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Warnings */}
        {result && result.warnings.length > 0 && (
          <div className="mb-4 rounded-lg bg-yellow-900/30 border border-yellow-700 p-3">
            <p className="text-xs font-semibold text-yellow-400 mb-1">
              {result.warnings.length} warning{result.warnings.length !== 1 ? 's' : ''} (non-blocking)
            </p>
            <ul className="space-y-0.5 max-h-28 overflow-y-auto">
              {result.warnings.map((w, i) => (
                <li key={i} className="text-xs text-yellow-300 font-mono">{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Success result */}
        {result?.success && (
          <div className="mb-4 rounded-lg bg-green-900/30 border border-green-700 p-3">
            <p className="text-sm font-semibold text-green-400">Export successful</p>
            <p className="text-xs text-green-300 font-mono mt-1">{result.outputPath}</p>
            <p className="text-xs text-surface-400 mt-1">{result.fileCount} files written</p>
          </div>
        )}

        {/* Progress indicator */}
        {isWorking && (
          <div className="mb-4 flex items-center gap-2 text-sm text-surface-400">
            <span className="inline-block w-4 h-4 border-2 border-accent-400 border-t-transparent rounded-full animate-spin" />
            {phase === 'validating' ? 'Validating…' : 'Writing files…'}
          </div>
        )}

        {/* No pipeline data warning */}
        {!context.worldConcept && (
          <div className="mb-4 rounded-lg bg-surface-800 border border-surface-600 p-3 text-xs text-surface-400">
            Run the pipeline first to generate world data before exporting.
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={handleClose}
            disabled={isWorking}
            className="px-4 py-2 text-sm text-surface-400 hover:text-surface-200 transition-colors disabled:opacity-50"
          >
            {phase === 'done' ? 'Close' : 'Cancel'}
          </button>

          {phase !== 'done' && (
            <button
              onClick={handleExport}
              disabled={isWorking || !context.worldConcept || hasBlockingErrors}
              className="px-5 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 disabled:bg-surface-700 disabled:text-surface-500 text-white rounded-lg transition-colors"
            >
              {isWorking ? 'Exporting…' : 'Export'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
