import { useState } from 'react';
import { useStore } from '@/store';
import type { LayerId } from '@/store/layerSlice';
import { LLMSettingsDialog } from '@/components/settings/LLMSettingsDialog';
import { ExportDialog } from '@/components/export/ExportDialog';
import { ImportDialog } from '@/components/export/ImportDialog';
import { KeyboardShortcutsModal } from '@/components/ui/KeyboardShortcutsModal';
import { RecentAdventures } from '@/components/ui/RecentAdventures';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

const LAYERS: Array<{ id: LayerId; label: string; shortcut: string }> = [
  { id: 'all', label: 'All', shortcut: '0' },
  { id: 'world', label: 'World', shortcut: '1' },
  { id: 'npc', label: 'NPCs', shortcut: '2' },
  { id: 'narrative', label: 'Narrative', shortcut: '3' },
  { id: 'quest', label: 'Quests', shortcut: '4' },
];

export function TopBar(): JSX.Element {
  const activeLayer = useStore((s) => s.activeLayer);
  const setActiveLayer = useStore((s) => s.setActiveLayer);
  const openWizard = useStore((s) => s.openWizard);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);

  const handleLoadRecent = (slug: string) => {
    setPendingSlug(slug);
    setImportOpen(true);
  };

  const closeAll = () => {
    setExportOpen(false);
    setImportOpen(false);
    setShortcutsOpen(false);
  };

  useKeyboardShortcuts({
    onExport: () => setExportOpen(true),
    onImport: () => setImportOpen(true),
    onSave: () => setExportOpen(true),
    onHelp: () => setShortcutsOpen(v => !v),
    onEscape: closeAll,
  });

  return (
    <>
      <header className="flex items-center justify-between px-4 py-2 border-b"
        style={{ backgroundColor: 'var(--game-bg-surface)', borderColor: 'var(--game-border)' }}>
        <h1 className="text-lg font-bold" style={{ color: 'var(--game-accent)' }}>
          Idle Creator
        </h1>

        <nav className="flex gap-1">
          {LAYERS.map((layer) => (
            <button
              key={layer.id}
              onClick={() => setActiveLayer(layer.id)}
              className="px-3 py-1 text-sm rounded transition-colors"
              style={{
                backgroundColor: activeLayer === layer.id ? 'var(--game-accent)' : 'transparent',
                color: activeLayer === layer.id ? 'var(--game-bg-base)' : 'var(--game-text-secondary)',
              }}
              title={`Ctrl+${layer.shortcut}`}
            >
              {layer.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <RecentAdventures onLoad={handleLoadRecent} />

          <button
            className="px-3 py-1 text-sm rounded"
            style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}
            onClick={openWizard}
            title="Ctrl+W"
          >
            Wizard
          </button>
          <button
            className="px-3 py-1 text-sm rounded"
            style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-primary)' }}
            onClick={() => setImportOpen(true)}
            title="Import adventure from disk (Ctrl+I)"
          >
            Import
          </button>
          <button
            className="px-3 py-1 text-sm rounded"
            style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-primary)' }}
            onClick={() => setExportOpen(true)}
            title="Export adventure to disk (Ctrl+E)"
          >
            Export
          </button>
          <button
            className="px-3 py-1 text-sm rounded"
            style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-primary)' }}
            onClick={() => setSettingsOpen(true)}
          >
            Settings
          </button>
          <button
            className="px-2 py-1 text-sm rounded"
            style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-muted)' }}
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard shortcuts (?)"
            aria-label="Show keyboard shortcuts"
          >
            ⌨️
          </button>
        </div>
      </header>

      <LLMSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} />
      <ImportDialog
        open={importOpen}
        onClose={() => { setImportOpen(false); setPendingSlug(null); }}
        initialSlug={pendingSlug ?? undefined}
      />
      <KeyboardShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  );
}
