import { useEffect, useRef } from 'react'

export interface ShortcutHandlers {
  onUndo?: () => void
  onRedo?: () => void
  onSave?: () => void
  onExport?: () => void
  onImport?: () => void
  onDelete?: () => void
  onEscape?: () => void
  onSendMessage?: () => void
  onToggleTheme?: () => void
  onHelp?: () => void
}

/**
 * Registers global keyboard shortcut listeners via a ref-based handler map
 * so callers don't need to stabilize the handler object with useMemo/useCallback.
 */
export function useKeyboardShortcuts(handlers: ShortcutHandlers) {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const h = handlersRef.current
      const target = e.target as HTMLElement
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable

      const ctrl = e.ctrlKey || e.metaKey
      const shift = e.shiftKey
      const key = e.key.toLowerCase()

      // ── Ctrl combos (work everywhere) ────────────────────────────────────
      if (ctrl && !shift && key === 'z' && h.onUndo) {
        e.preventDefault(); h.onUndo(); return
      }
      if (ctrl && shift && key === 'z' && h.onRedo) {
        e.preventDefault(); h.onRedo(); return
      }
      if (ctrl && !shift && key === 's' && h.onSave) {
        e.preventDefault(); h.onSave(); return
      }
      if (ctrl && !shift && key === 'e' && h.onExport) {
        e.preventDefault(); h.onExport(); return
      }
      if (ctrl && !shift && key === 'i' && h.onImport) {
        e.preventDefault(); h.onImport(); return
      }
      if (ctrl && key === 'enter' && h.onSendMessage) {
        e.preventDefault(); h.onSendMessage(); return
      }
      if (ctrl && shift && key === 't' && h.onToggleTheme) {
        e.preventDefault(); h.onToggleTheme(); return
      }

      // ── Escape (works everywhere) ─────────────────────────────────────────
      if (key === 'escape' && h.onEscape) {
        h.onEscape(); return
      }

      // ── Non-input shortcuts ───────────────────────────────────────────────
      if (!isInput) {
        if ((key === 'delete' || key === 'backspace') && h.onDelete) {
          h.onDelete(); return
        }
        if (e.key === '?' && h.onHelp) {
          e.preventDefault(); h.onHelp(); return
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
