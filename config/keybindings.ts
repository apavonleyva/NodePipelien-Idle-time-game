/**
 * Keyboard shortcut definitions. All shortcuts in one place.
 */

export const keybindings = {
  undo: 'Ctrl+Z',
  redo: 'Ctrl+Shift+Z',
  delete: 'Delete',
  duplicate: 'Ctrl+D',
  selectAll: 'Ctrl+A',
  save: 'Ctrl+S',
  export: 'Ctrl+E',
  import: 'Ctrl+I',
  toggleChat: 'Ctrl+/',
  toggleInspector: 'Ctrl+I',
  layerWorld: 'Ctrl+1',
  layerNpcs: 'Ctrl+2',
  layerNarrative: 'Ctrl+3',
  layerQuests: 'Ctrl+4',
  layerAll: 'Ctrl+0',
  autoLayout: 'Ctrl+L',
  fitView: 'Ctrl+Shift+F',
  wizard: 'Ctrl+W',
  search: 'Ctrl+F',
  pasteImage: 'Ctrl+V',
  help: '?',
} as const;

export interface ShortcutEntry {
  id: string;
  description: string;
  keys: string;
}

export function groupedShortcuts(): Record<string, ShortcutEntry[]> {
  return {
    Canvas: [
      { id: 'undo', description: 'Undo', keys: keybindings.undo },
      { id: 'redo', description: 'Redo', keys: keybindings.redo },
      { id: 'delete', description: 'Delete selected node', keys: keybindings.delete },
      { id: 'duplicate', description: 'Duplicate node', keys: keybindings.duplicate },
      { id: 'selectAll', description: 'Select all', keys: keybindings.selectAll },
      { id: 'autoLayout', description: 'Auto-layout', keys: keybindings.autoLayout },
      { id: 'fitView', description: 'Fit view', keys: keybindings.fitView },
    ],
    Panels: [
      { id: 'toggleChat', description: 'Toggle chat panel', keys: keybindings.toggleChat },
      { id: 'wizard', description: 'Open world wizard', keys: keybindings.wizard },
    ],
    Layers: [
      { id: 'layerAll', description: 'Show all layers', keys: keybindings.layerAll },
      { id: 'layerWorld', description: 'World layer', keys: keybindings.layerWorld },
      { id: 'layerNpcs', description: 'NPCs layer', keys: keybindings.layerNpcs },
      { id: 'layerNarrative', description: 'Narrative layer', keys: keybindings.layerNarrative },
      { id: 'layerQuests', description: 'Quests layer', keys: keybindings.layerQuests },
    ],
    File: [
      { id: 'save', description: 'Export adventure', keys: keybindings.save },
      { id: 'export', description: 'Export adventure', keys: keybindings.export },
      { id: 'import', description: 'Import adventure', keys: keybindings.import },
      { id: 'help', description: 'Keyboard shortcuts', keys: keybindings.help },
    ],
  };
}
