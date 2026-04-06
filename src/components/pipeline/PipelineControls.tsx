import { useState } from 'react'
import { usePipeline } from '@/hooks/usePipeline'
import { useStore } from '@/store'
import {
  exportAdventureAsDownload,
  importAdventureFromFile,
  listAdventureFiles,
  loadAdventureFromServer,
} from '@/utils/adventureData'
import type { AdventureFile } from '@/utils/adventureData'

export function PipelineControls() {
  const { prompt, setPrompt, runPipeline, clearCacheAndRun, pipelineStatus, context } = usePipeline()
  const { setMode, setContext, setPipelineStatus } = useStore()
  const [importMenuOpen, setImportMenuOpen] = useState(false)
  const [savedFiles, setSavedFiles] = useState<AdventureFile[]>([])
  const [loadingFiles, setLoadingFiles] = useState(false)

  const handleRun = async () => {
    await runPipeline()
  }

  const handleForceRegenerate = async () => {
    await clearCacheAndRun()
  }

  const handleStartGame = () => {
    setMode('game')
  }

  const handleExport = () => {
    exportAdventureAsDownload(context)
  }

  const handleImportFile = async () => {
    try {
      const data = await importAdventureFromFile()
      setContext(data.context)
      setPrompt(data.prompt)
      setPipelineStatus('completed')
      setImportMenuOpen(false)
    } catch (err) {
      console.error('Import failed:', err)
    }
  }

  const handleOpenImportMenu = async () => {
    if (importMenuOpen) {
      setImportMenuOpen(false)
      return
    }
    setImportMenuOpen(true)
    setLoadingFiles(true)
    try {
      const files = await listAdventureFiles()
      setSavedFiles(files)
    } catch {
      setSavedFiles([])
    }
    setLoadingFiles(false)
  }

  const handleLoadSaved = async (filename: string) => {
    try {
      const data = await loadAdventureFromServer(filename)
      setContext(data.context)
      setPrompt(data.prompt)
      setPipelineStatus('completed')
      setImportMenuOpen(false)
    } catch (err) {
      console.error('Load failed:', err)
    }
  }

  const isReady = pipelineStatus === 'completed' && context.config !== null

  return (
    <div className="space-y-4">
      {/* Prompt Input */}
      <div className="flex gap-3">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Enter a world theme (e.g., 'dark fantasy', 'steampunk frontier', 'mythic archipelago')..."
          className="flex-1 bg-surface-800 border border-surface-600 rounded-lg px-4 py-3 text-surface-100 placeholder:text-surface-500 focus:border-accent-500 focus:outline-none"
          disabled={pipelineStatus === 'running'}
        />
        <button
          onClick={handleRun}
          disabled={pipelineStatus === 'running'}
          className="px-6 py-3 bg-accent-500 hover:bg-accent-600 disabled:bg-surface-700 disabled:text-surface-500 text-surface-950 font-semibold rounded-lg transition-colors"
        >
          {pipelineStatus === 'running' ? 'Generating...' : 'Generate World'}
        </button>
        {pipelineStatus === 'completed' && (
          <button
            onClick={handleForceRegenerate}
            className="px-4 py-3 bg-surface-700 hover:bg-surface-600 text-surface-300 text-sm rounded-lg transition-colors whitespace-nowrap"
            title="Clear cache and regenerate everything with LLM"
          >
            Regenerate (No Cache)
          </button>
        )}
      </div>

      {/* Export / Import buttons */}
      <div className="flex gap-3 items-start">
        {isReady && (
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Export Adventure
          </button>
        )}

        <div className="relative">
          <button
            onClick={handleOpenImportMenu}
            className="px-4 py-2 bg-surface-700 hover:bg-surface-600 text-surface-300 text-sm font-medium rounded-lg transition-colors"
          >
            Import Adventure
          </button>

          {importMenuOpen && (
            <div className="absolute top-full left-0 mt-2 w-80 bg-surface-800 border border-surface-600 rounded-lg shadow-xl z-50 overflow-hidden">
              <button
                onClick={handleImportFile}
                className="w-full px-4 py-3 text-left text-sm text-surface-200 hover:bg-surface-700 border-b border-surface-700 transition-colors"
              >
                Browse for file...
              </button>

              <div className="max-h-60 overflow-y-auto">
                {loadingFiles && (
                  <div className="px-4 py-3 text-xs text-surface-500">Loading saved adventures...</div>
                )}
                {!loadingFiles && savedFiles.length === 0 && (
                  <div className="px-4 py-3 text-xs text-surface-500">No saved adventures found</div>
                )}
                {savedFiles.map((f) => (
                  <button
                    key={f.name}
                    onClick={() => handleLoadSaved(f.name)}
                    className="w-full px-4 py-2 text-left hover:bg-surface-700 transition-colors"
                  >
                    <div className="text-sm text-surface-200 truncate">{f.name}</div>
                    <div className="text-xs text-surface-500">
                      {new Date(f.modified).toLocaleString()} — {(f.size / 1024).toFixed(1)} KB
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* World Summary */}
      {context.worldConcept && (
        <div className="bg-surface-800/50 border border-surface-700 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-accent-400">{context.worldConcept.name}</h2>
              <p className="text-sm text-surface-400">{context.worldConcept.description}</p>
              <div className="flex gap-2 mt-2">
                {context.worldConcept.keywords.map((k: string) => (
                  <span key={k} className="text-xs bg-surface-700 px-2 py-0.5 rounded text-surface-300">{k}</span>
                ))}
              </div>
            </div>

            {isReady && (
              <button
                onClick={handleStartGame}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors"
              >
                Play Game
              </button>
            )}
          </div>

          {/* Entity counts */}
          {isReady && (
            <div className="flex flex-wrap gap-3 mt-4 text-xs">
              <CountBadge label="Stats" count={context.stats.length} />
              <CountBadge label="Effects" count={context.effects.length} />
              <CountBadge label="Factions" count={context.factions.length} />
              <CountBadge label="Biomes" count={context.biomes.length} />
              <CountBadge label="Skills" count={context.skills.length} />
              <CountBadge label="Items" count={context.items.length} />
              <CountBadge label="NPCs" count={context.npcs.length} />
              <CountBadge label="Quests" count={context.quests.length} />
              <CountBadge label="Dungeons" count={context.dungeons.length} />
              <CountBadge label="Buildings" count={context.buildings.length} />
              <CountBadge label="Stories" count={context.narrativeGraphs.length} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function CountBadge({ label, count }: { label: string; count: number }) {
  return (
    <div className="bg-surface-700/50 px-3 py-1 rounded">
      <span className="text-surface-400">{label}:</span>{' '}
      <span className="text-accent-400 font-semibold">{count}</span>
    </div>
  )
}
