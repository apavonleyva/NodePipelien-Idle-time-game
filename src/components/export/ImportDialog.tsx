import { useState, useEffect, useCallback } from 'react'
import { useStore } from '@/store'
import { importAdventureData, listAdventureSlugs } from '@/import/importAdventureData'
import type { ImportAdventureResult } from '@/import/importAdventureData'

interface Props {
  open: boolean
  onClose: () => void
  /** Pre-select this slug when the dialog opens (e.g. from Recent Adventures) */
  initialSlug?: string
}

type Phase = 'idle' | 'loading-slugs' | 'importing' | 'done'

export function ImportDialog({ open, onClose, initialSlug }: Props) {
  const { setContext, setPrompt, setPipelineStatus } = useStore()

  const [slugs, setSlugs] = useState<string[]>([])
  const [selectedSlug, setSelectedSlug] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [result, setResult] = useState<ImportAdventureResult | null>(null)

  const loadSlugs = useCallback(async () => {
    setPhase('loading-slugs')
    const list = await listAdventureSlugs()
    setSlugs(list)
    if (initialSlug) {
      setSelectedSlug(initialSlug)
    } else if (list.length > 0 && !selectedSlug) {
      setSelectedSlug(list[0])
    }
    setPhase('idle')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSlug, initialSlug])

  useEffect(() => {
    if (open) {
      void loadSlugs()
    } else {
      setResult(null)
      setPhase('idle')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!open) return null

  const isWorking = phase === 'loading-slugs' || phase === 'importing'

  const handleImport = async () => {
    if (!selectedSlug.trim()) return

    setPhase('importing')
    setResult(null)

    const importResult = await importAdventureData(selectedSlug.trim())
    setResult(importResult)

    if (importResult.success && importResult.context) {
      const ctx = importResult.context
      setContext({
        prompt: ctx.prompt ?? '',
        worldConcept: ctx.worldConcept ?? null,
        config: ctx.config ?? null,
        factions:        ctx.factions        ?? [],
        biomes:          ctx.biomes          ?? [],
        npcs:            ctx.npcs            ?? [],
        narrativeGraphs: ctx.narrativeGraphs ?? [],
        quests:          ctx.quests          ?? [],
        // preserve existing pipeline-only entities unchanged
        stats:           useStore.getState().context.stats,
        effects:         useStore.getState().context.effects,
        skills:          useStore.getState().context.skills,
        items:           useStore.getState().context.items,
        dungeons:        useStore.getState().context.dungeons,
        buildings:       useStore.getState().context.buildings,
        spritePrompts:   useStore.getState().context.spritePrompts,
      })
      setPrompt(ctx.prompt ?? '')
      setPipelineStatus('completed')
      setPhase('done')
    } else {
      setPhase('idle')
    }
  }

  const handleClose = () => {
    if (isWorking) return
    setPhase('idle')
    setResult(null)
    onClose()
  }

  const totalEntities = result
    ? Object.values(result.entitiesLoaded).reduce((a, b) => a + b, 0)
    : 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={handleClose} />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-surface-900 border border-surface-700 rounded-xl shadow-2xl p-6 mx-4">
        <h2 className="text-lg font-bold text-surface-100 mb-4">Import Adventure</h2>

        {/* Slug picker */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-surface-300 mb-1">
            Adventure folder
          </label>

          {phase === 'loading-slugs' ? (
            <div className="text-xs text-surface-500">Scanning adventureData/…</div>
          ) : slugs.length > 0 ? (
            <select
              value={selectedSlug}
              onChange={e => { setSelectedSlug(e.target.value); setResult(null) }}
              disabled={isWorking}
              className="w-full bg-surface-800 border border-surface-600 rounded-lg px-3 py-2 text-surface-100 text-sm focus:border-accent-500 focus:outline-none disabled:opacity-50"
            >
              {slugs.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={selectedSlug}
              onChange={e => { setSelectedSlug(e.target.value); setResult(null) }}
              placeholder="e.g. dark-fantasy-world"
              disabled={isWorking}
              className="w-full bg-surface-800 border border-surface-600 rounded-lg px-3 py-2 text-surface-100 text-sm placeholder:text-surface-500 focus:border-accent-500 focus:outline-none disabled:opacity-50"
            />
          )}

          <p className="mt-1 text-xs text-surface-500">
            Reads from: <span className="text-surface-400 font-mono">adventureData/{selectedSlug || '…'}/</span>
          </p>
        </div>

        {/* Refresh slugs */}
        {slugs.length === 0 && !isWorking && (
          <p className="mb-4 text-xs text-surface-500">
            No exported adventures found.{' '}
            <button onClick={loadSlugs} className="text-accent-400 hover:underline">Refresh</button>
          </p>
        )}

        {/* Import validation / result */}
        {result && result.errors.length > 0 && (
          <div className="mb-4 rounded-lg bg-red-900/30 border border-red-700 p-3">
            <p className="text-xs font-semibold text-red-400 mb-1">
              {result.errors.length} error{result.errors.length !== 1 ? 's' : ''}
            </p>
            <ul className="space-y-0.5 max-h-32 overflow-y-auto">
              {result.errors.map((e, i) => (
                <li key={i} className="text-xs text-red-300 font-mono">{e}</li>
              ))}
            </ul>
          </div>
        )}

        {result?.success && (
          <div className="mb-4 rounded-lg bg-green-900/30 border border-green-700 p-3">
            <p className="text-sm font-semibold text-green-400">Import successful</p>
            <p className="text-xs text-surface-400 mt-1">
              {totalEntities} entities loaded into the pipeline
            </p>
            {Object.entries(result.entitiesLoaded).map(([k, v]) => (
              <span key={k} className="mr-2 text-xs text-surface-400">
                {k}: <span className="text-accent-400">{v}</span>
              </span>
            ))}
          </div>
        )}

        {/* Progress */}
        {phase === 'importing' && (
          <div className="mb-4 flex items-center gap-2 text-sm text-surface-400">
            <span className="inline-block w-4 h-4 border-2 border-accent-400 border-t-transparent rounded-full animate-spin" />
            Importing…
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
              onClick={handleImport}
              disabled={isWorking || !selectedSlug.trim()}
              className="px-5 py-2 text-sm font-medium bg-accent-500 hover:bg-accent-600 disabled:bg-surface-700 disabled:text-surface-500 text-surface-950 rounded-lg transition-colors"
            >
              {phase === 'importing' ? 'Importing…' : 'Import'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
