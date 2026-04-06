export interface Shortcut {
  id: string
  keys: string
  description: string
  group: string
}

export const SHORTCUTS: Shortcut[] = [
  { id: 'undo',   keys: 'Ctrl+Z',        description: 'Undo',                           group: 'General' },
  { id: 'redo',   keys: 'Ctrl+Shift+Z',  description: 'Redo',                           group: 'General' },
  { id: 'save',   keys: 'Ctrl+S',        description: 'Export current adventure',       group: 'File'    },
  { id: 'export', keys: 'Ctrl+E',        description: 'Open Export dialog',             group: 'File'    },
  { id: 'import', keys: 'Ctrl+I',        description: 'Open Import dialog',             group: 'File'    },
  { id: 'delete', keys: 'Delete',        description: 'Delete selected node(s)',        group: 'Canvas'  },
  { id: 'escape', keys: 'Escape',        description: 'Close modal or dialog',          group: 'General' },
  { id: 'send',   keys: 'Ctrl+Enter',    description: 'Send message in Chat',           group: 'Chat'    },
  { id: 'theme',  keys: 'Ctrl+Shift+T', description: 'Toggle dark / light theme',      group: 'General' },
  { id: 'help',   keys: '?',             description: 'Show keyboard shortcuts help',   group: 'General' },
]

/** Group shortcuts by their group field */
export function groupedShortcuts(): Record<string, Shortcut[]> {
  const result: Record<string, Shortcut[]> = {}
  for (const s of SHORTCUTS) {
    if (!result[s.group]) result[s.group] = []
    result[s.group].push(s)
  }
  return result
}
