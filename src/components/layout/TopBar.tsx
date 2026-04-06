import { useState } from 'react';
import { useStore } from '@/store';
import type { LayerId } from '@/store/layerSlice';
import { LLMSettingsDialog } from '@/components/settings/LLMSettingsDialog';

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

        <div className="flex gap-2">
          <button
            className="px-3 py-1 text-sm rounded"
            style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}
            onClick={openWizard}
            title="Ctrl+W"
          >
            Wizard
          </button>
          <button className="px-3 py-1 text-sm rounded"
            style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-primary)' }}>
            Export
          </button>
          <button
            className="px-3 py-1 text-sm rounded"
            style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-primary)' }}
            onClick={() => setSettingsOpen(true)}
          >
            Settings
          </button>
        </div>
      </header>

      <LLMSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
