/**
 * Zustand store — Central state management for the pipeline idle game.
 * Combines pipeline state (generation), game state (play), and image generation state.
 */

import { create } from 'zustand'
import type { PipelineContextData, NodeResult } from '@/types/pipeline'
import type { PlayerState, WorldState } from '@/types/state'
import { createEmptyContext } from '@/pipeline/PipelineContext'
import { loadGame } from '@/engine/SaveManager'
import type {
  GeneratedImage,
  GenerationProgress,
  ComfyUIConfig,
} from '@/integrations/comfyui/types'
import { DEFAULT_COMFYUI_CONFIG } from '@/integrations/comfyui/types'
import type { Theme } from '@/config/theme'
import { loadStoredTheme, saveTheme, applyTheme } from '@/config/theme'

export type AppMode = 'pipeline' | 'game'

// ─── Pipeline Slice ──────────────────────────────────────────────────────────

interface PipelineSlice {
  pipelineStatus: 'idle' | 'running' | 'completed' | 'failed'
  context: PipelineContextData
  nodeResults: Record<string, NodeResult>
  debugLog: string[]
  prompt: string
  setPrompt: (prompt: string) => void
  setPipelineStatus: (status: PipelineSlice['pipelineStatus']) => void
  setContext: (ctx: PipelineContextData) => void
  setNodeResults: (results: Record<string, NodeResult>) => void
  setDebugLog: (log: string[]) => void
  updateNodeResult: (nodeId: string, result: NodeResult) => void
}

// ─── Game Slice ──────────────────────────────────────────────────────────────

interface GameSlice {
  player: PlayerState
  world: WorldState
  gameRunning: boolean
  notifications: string[]
  updatePlayer: (updates: Partial<PlayerState>) => void
  updateWorld: (updates: Partial<WorldState>) => void
  setGameRunning: (running: boolean) => void
  addNotification: (msg: string) => void
  clearNotifications: () => void
  resetGame: () => void
}

// ─── App Slice ───────────────────────────────────────────────────────────────

interface AppSlice {
  mode: AppMode
  setMode: (mode: AppMode) => void
}

// ─── Theme Slice ─────────────────────────────────────────────────────────────

interface ThemeSlice {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

// ─── Recent Adventures Slice ─────────────────────────────────────────────────

export interface RecentEntry {
  slug: string
  exportedAt: number
  path: string
}

interface RecentSlice {
  recentAdventures: RecentEntry[]
  addRecentAdventure: (entry: RecentEntry) => void
  removeRecentAdventure: (slug: string) => void
}

// ─── Image Slice ─────────────────────────────────────────────────────────────

interface ImageSlice {
  /** All generated images in the current session */
  images: GeneratedImage[]
  /** Current generation progress */
  generationProgress: GenerationProgress
  /** Node ID for which the image panel was opened */
  selectedNodeForImage: string | null
  /** Whether the image gen panel modal is open */
  imageGenPanelOpen: boolean
  /** ComfyUI server + model settings (persisted to localStorage) */
  comfyuiConfig: ComfyUIConfig
  /** Qwen endpoint URL (Ollama base URL) */
  qwenEndpoint: string
  /** Maps pipeline node ID → assigned image URL */
  nodeImages: Record<string, string>

  addImage: (img: GeneratedImage) => void
  removeImage: (id: string) => void
  setGenerationProgress: (p: GenerationProgress) => void
  openImageGenPanel: (nodeId: string | null) => void
  closeImageGenPanel: () => void
  /** Assign an image to a pipeline node (stores the object URL) */
  assignImageToNode: (imageId: string, nodeId: string) => void
  updateComfyUIConfig: (updates: Partial<ComfyUIConfig>) => void
  setQwenEndpoint: (url: string) => void
}

// ─── Composed type ───────────────────────────────────────────────────────────

export type StoreState = PipelineSlice & GameSlice & AppSlice & ImageSlice & ThemeSlice & RecentSlice

// ─── Helpers ─────────────────────────────────────────────────────────────────

function createDefaultPlayer(ctx?: PipelineContextData): PlayerState {
  const startingStats: Record<string, number> = {}
  if (ctx) {
    for (const stat of ctx.stats) {
      startingStats[stat.id] = stat.baseValue
    }
  }

  const startingInventory: Record<string, number> = { item_gold: 50, item_wood: 10 }

  return {
    name: 'Adventurer',
    level: 1,
    stats: startingStats,
    skills: {},
    inventory: startingInventory,
    equipment: {},
    activeEffects: [],
    activeAction: null,
    dungeonProgress: null,
    activeQuestIds: [],
    completedQuestIds: [],
    questProgress: {},
    questCooldowns: {},
    flags: {},
    playTimeSeconds: 0,
    lastSavedAt: Date.now(),
  }
}

function createDefaultWorld(ctx?: PipelineContextData): WorldState {
  return {
    currentBiomeId: ctx?.biomes[0]?.id ?? 'bi_start',
    rebirthCount: 0,
    soulXp: 0,
    buildings: [],
    npcFriendships: {},
    unlockedBiomeIds: ctx?.biomes.slice(0, 1).map(b => b.id) ?? [],
    ownedPetIds: [],
    clearedDungeonIds: [],
    dungeonCooldowns: {},
    persistentFlags: {},
    factionReputation: {},
  }
}

const COMFYUI_CONFIG_KEY = 'pipeline-comfyui-config'
const QWEN_ENDPOINT_KEY = 'pipeline-qwen-endpoint'
const RECENT_ADVENTURES_KEY = 'pipeline-recent-adventures'

function loadRecentAdventures(): RecentEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_ADVENTURES_KEY)
    if (raw) return JSON.parse(raw) as RecentEntry[]
  } catch { /* use default */ }
  return []
}

function saveRecentAdventures(entries: RecentEntry[]): void {
  try { localStorage.setItem(RECENT_ADVENTURES_KEY, JSON.stringify(entries)) } catch { /* full */ }
}

function loadComfyUIConfig(): ComfyUIConfig {
  try {
    const raw = localStorage.getItem(COMFYUI_CONFIG_KEY)
    if (raw) return { ...DEFAULT_COMFYUI_CONFIG, ...(JSON.parse(raw) as Partial<ComfyUIConfig>) }
  } catch { /* use defaults */ }
  return { ...DEFAULT_COMFYUI_CONFIG }
}

function saveComfyUIConfig(cfg: ComfyUIConfig): void {
  try { localStorage.setItem(COMFYUI_CONFIG_KEY, JSON.stringify(cfg)) } catch { /* full */ }
}

function loadQwenEndpoint(): string {
  return localStorage.getItem(QWEN_ENDPOINT_KEY) ?? 'http://localhost:11434'
}

// ─── Store ───────────────────────────────────────────────────────────────────

export const useStore = create<StoreState>((set, get) => {
  const saved = loadGame()
  const initialTheme = loadStoredTheme()
  // Apply theme immediately on store init (before React renders)
  applyTheme(initialTheme)

  return {
    // ── App ────────────────────────────────────────────────────────────────
    mode: 'pipeline',
    setMode: (mode) => set({ mode }),

    // ── Theme ──────────────────────────────────────────────────────────────
    theme: initialTheme,
    setTheme: (theme) => {
      saveTheme(theme)
      applyTheme(theme)
      set({ theme })
    },
    toggleTheme: () => {
      const next = get().theme === 'dark' ? 'light' : 'dark'
      saveTheme(next)
      applyTheme(next)
      set({ theme: next })
    },

    // ── Recent Adventures ──────────────────────────────────────────────────
    recentAdventures: loadRecentAdventures(),
    addRecentAdventure: (entry) => {
      const next = [
        entry,
        ...get().recentAdventures.filter(r => r.slug !== entry.slug),
      ].slice(0, 5)
      saveRecentAdventures(next)
      set({ recentAdventures: next })
    },
    removeRecentAdventure: (slug) => {
      const next = get().recentAdventures.filter(r => r.slug !== slug)
      saveRecentAdventures(next)
      set({ recentAdventures: next })
    },

    // ── Pipeline ───────────────────────────────────────────────────────────
    pipelineStatus: 'idle',
    context: createEmptyContext(),
    nodeResults: {},
    debugLog: [],
    prompt: '',
    setPrompt: (prompt) => set({ prompt }),
    setPipelineStatus: (status) => set({ pipelineStatus: status }),
    setContext: (ctx) => set({ context: ctx }),
    setNodeResults: (results) => set({ nodeResults: results }),
    setDebugLog: (log) => set({ debugLog: log }),
    updateNodeResult: (nodeId, result) =>
      set((state) => ({ nodeResults: { ...state.nodeResults, [nodeId]: result } })),

    // ── Game ───────────────────────────────────────────────────────────────
    player: saved?.player ?? createDefaultPlayer(),
    world: saved?.world ?? createDefaultWorld(),
    gameRunning: false,
    notifications: [],
    updatePlayer: (updates) =>
      set((state) => ({ player: { ...state.player, ...updates } })),
    updateWorld: (updates) =>
      set((state) => ({ world: { ...state.world, ...updates } })),
    setGameRunning: (running) => set({ gameRunning: running }),
    addNotification: (msg) =>
      set((state) => ({ notifications: [...state.notifications.slice(-9), msg] })),
    clearNotifications: () => set({ notifications: [] }),
    resetGame: () =>
      set((state) => ({
        player: createDefaultPlayer(state.context),
        world: createDefaultWorld(state.context),
        gameRunning: false,
      })),

    // ── Image ──────────────────────────────────────────────────────────────
    images: [],
    generationProgress: { status: 'idle' },
    selectedNodeForImage: null,
    imageGenPanelOpen: false,
    comfyuiConfig: loadComfyUIConfig(),
    qwenEndpoint: loadQwenEndpoint(),
    nodeImages: {},

    addImage: (img) =>
      set((state) => ({ images: [img, ...state.images] })),

    removeImage: (id) =>
      set((state) => ({ images: state.images.filter(i => i.id !== id) })),

    setGenerationProgress: (p) => set({ generationProgress: p }),

    openImageGenPanel: (nodeId) =>
      set({ imageGenPanelOpen: true, selectedNodeForImage: nodeId }),

    closeImageGenPanel: () =>
      set({ imageGenPanelOpen: false, generationProgress: { status: 'idle' } }),

    assignImageToNode: (imageId, nodeId) => {
      const img = get().images.find(i => i.id === imageId)
      if (!img) return
      set((state) => ({
        nodeImages: { ...state.nodeImages, [nodeId]: img.url },
        images: state.images.map(i =>
          i.id === imageId ? { ...i, nodeId } : i,
        ),
      }))
    },

    updateComfyUIConfig: (updates) => {
      const next = { ...get().comfyuiConfig, ...updates }
      saveComfyUIConfig(next)
      set({ comfyuiConfig: next })
    },

    setQwenEndpoint: (url) => {
      try { localStorage.setItem(QWEN_ENDPOINT_KEY, url) } catch { /* full */ }
      set({ qwenEndpoint: url })
    },
  }
})
