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
  export: 'Ctrl+Shift+E',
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
} as const;
