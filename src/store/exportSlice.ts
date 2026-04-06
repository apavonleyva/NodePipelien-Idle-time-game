/**
 * Export slice — manages open/close state for the Export and Import dialogs,
 * plus a list of recently exported adventures.
 */

import type { StateCreator } from 'zustand';

export interface RecentEntry {
  slug: string;
  exportedAt: number;
  path: string;
}

const RECENT_KEY = 'idle-creator-recent-adventures';

function loadRecent(): RecentEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (raw) return JSON.parse(raw) as RecentEntry[];
  } catch { /* ignore */ }
  return [];
}

function saveRecent(entries: RecentEntry[]): void {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(entries)); } catch { /* full */ }
}

export interface ExportSlice {
  exportDialogOpen: boolean;
  importDialogOpen: boolean;
  openExportDialog: () => void;
  closeExportDialog: () => void;
  openImportDialog: () => void;
  closeImportDialog: () => void;
  recentAdventures: RecentEntry[];
  addRecentAdventure: (entry: RecentEntry) => void;
  removeRecentAdventure: (slug: string) => void;
}

export const createExportSlice: StateCreator<ExportSlice, [], [], ExportSlice> = (set, get) => ({
  exportDialogOpen: false,
  importDialogOpen: false,
  openExportDialog: () => set((s) => ({ ...s, exportDialogOpen: true })),
  closeExportDialog: () => set((s) => ({ ...s, exportDialogOpen: false })),
  openImportDialog: () => set((s) => ({ ...s, importDialogOpen: true })),
  closeImportDialog: () => set((s) => ({ ...s, importDialogOpen: false })),
  recentAdventures: loadRecent(),
  addRecentAdventure: (entry) => {
    const next = [entry, ...get().recentAdventures.filter(r => r.slug !== entry.slug)].slice(0, 5);
    saveRecent(next);
    set({ recentAdventures: next });
  },
  removeRecentAdventure: (slug) => {
    const next = get().recentAdventures.filter(r => r.slug !== slug);
    saveRecent(next);
    set({ recentAdventures: next });
  },
});
