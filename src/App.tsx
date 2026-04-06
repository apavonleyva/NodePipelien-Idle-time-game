import { useState, useEffect } from 'react'
import { useStore } from '@/store'
import { PipelineView } from '@/components/pipeline'
import { GameView } from '@/components/game'
import { ImageGenPanel } from '@/components/image'
import { ExportDialog } from '@/components/export/ExportDialog'
import { ImportDialog } from '@/components/export/ImportDialog'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { KeyboardShortcutsModal } from '@/components/ui/KeyboardShortcutsModal'
import { RecentAdventures } from '@/components/ui/RecentAdventures'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'

export default function App() {
  const mode = useStore(s => s.mode)
  const theme = useStore(s => s.theme)
  const toggleTheme = useStore(s => s.toggleTheme)

  const [exportOpen, setExportOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)

  // Brief loading phase — gives store time to hydrate then fades in
  useEffect(() => {
    const id = requestAnimationFrame(() => setLoaded(true))
    return () => cancelAnimationFrame(id)
  }, [])

  // Handle "Load" from RecentAdventures — open import dialog
  const [pendingSlug, setPendingSlug] = useState<string | null>(null)
  const handleLoadRecent = (slug: string) => {
    setPendingSlug(slug)
    setImportOpen(true)
  }

  const closeAll = () => {
    setExportOpen(false)
    setImportOpen(false)
    setShortcutsOpen(false)
  }

  useKeyboardShortcuts({
    onExport:      () => setExportOpen(true),
    onImport:      () => setImportOpen(true),
    onSave:        () => setExportOpen(true),
    onToggleTheme: toggleTheme,
    onHelp:        () => setShortcutsOpen(v => !v),
    onEscape:      closeAll,
  })

  if (!loaded) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-accent-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-surface-500">Loading Pipeline Idle RPG…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100 animate-fade-in">
      {/* Top Bar */}
      <header className="border-b border-surface-800 bg-surface-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold tracking-tight">
              <span className="text-accent-400">Pipeline</span>{' '}
              <span className="text-surface-300">Idle RPG</span>
            </h1>
            <span className="text-xs text-surface-500 bg-surface-800 px-2 py-0.5 rounded">
              v0.1.0
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Recent adventures dropdown */}
            <RecentAdventures onLoad={handleLoadRecent} />

            {/* Import / Export toolbar buttons */}
            <button
              onClick={() => setImportOpen(true)}
              className="px-3 py-1.5 text-xs font-medium text-surface-400 hover:text-surface-200 hover:bg-surface-800 rounded-lg transition-colors"
              title="Import an exported adventure folder  (Ctrl+I)"
            >
              Import
            </button>
            <button
              onClick={() => setExportOpen(true)}
              className="px-3 py-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 hover:bg-surface-800 rounded-lg transition-colors"
              title="Export adventure to adventureData/ folder  (Ctrl+E)"
            >
              Export
            </button>

            <div className="w-px h-5 bg-surface-700 mx-1" />

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="px-2 py-1.5 text-sm text-surface-400 hover:text-surface-200 hover:bg-surface-800 rounded-lg transition-colors"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme  (Ctrl+Shift+T)`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            {/* Keyboard shortcuts help */}
            <button
              onClick={() => setShortcutsOpen(true)}
              className="px-2 py-1.5 text-sm text-surface-400 hover:text-surface-200 hover:bg-surface-800 rounded-lg transition-colors"
              title="Keyboard shortcuts  (?)"
              aria-label="Show keyboard shortcuts"
            >
              ⌨️
            </button>

            <div className="w-px h-5 bg-surface-700 mx-1" />

            <nav className="flex gap-1">
              <ModeTab label="Generator" mode="pipeline" current={mode} />
              <ModeTab label="Play" mode="game" current={mode} />
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <ErrorBoundary label="main-view">
          {mode === 'pipeline' ? <PipelineView /> : <GameView />}
        </ErrorBoundary>
      </main>

      {/* Image Generation Modal */}
      <ErrorBoundary label="image-gen-panel">
        <ImageGenPanel />
      </ErrorBoundary>

      {/* Import / Export Modals */}
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} />
      <ImportDialog
        open={importOpen}
        onClose={() => { setImportOpen(false); setPendingSlug(null) }}
        initialSlug={pendingSlug ?? undefined}
      />

      {/* Keyboard shortcuts help modal */}
      <KeyboardShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  )
}

function ModeTab({ label, mode, current }: { label: string; mode: 'pipeline' | 'game'; current: string }) {
  const setMode = useStore(s => s.setMode)
  const isActive = mode === current

  return (
    <button
      onClick={() => setMode(mode)}
      className={`px-4 py-1.5 text-sm rounded-lg transition-colors ${
        isActive
          ? 'bg-accent-500/20 text-accent-400 font-medium'
          : 'text-surface-400 hover:text-surface-200 hover:bg-surface-800'
      }`}
    >
      {label}
    </button>
  )
}
