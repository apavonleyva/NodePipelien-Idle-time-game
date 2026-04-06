/**
 * PipelineCache — Caches node results to avoid re-running unchanged nodes.
 * Uses contextual snapshot comparison to detect stale cache entries.
 */

import type { CacheEntry, NodeResult, PipelineContextData } from '@/types/pipeline'
import { LLMManager } from '@/llm'

const CACHE_STORAGE_KEY = 'pipeline-cache'

export class PipelineCache {
  private entries: Map<string, CacheEntry> = new Map()

  constructor() {
    this.loadFromStorage()
  }

  /** Check if a valid cache entry exists for a node */
  get(nodeId: string, context: PipelineContextData, inputKeys: string[]): NodeResult | null {
    const entry = this.entries.get(nodeId)
    if (!entry) return null

    // Compare relevant context fields + LLM config to detect staleness
    const currentSnapshot = this.buildInputSnapshot(context, inputKeys)
    if (entry.contextSnapshot !== currentSnapshot) {
      this.entries.delete(nodeId)
      return null
    }

    return { ...entry.result, status: 'cached' }
  }

  /** Store a node result in cache */
  set(nodeId: string, result: NodeResult, context: PipelineContextData, inputKeys: string[]): void {
    const entry: CacheEntry = {
      nodeId,
      cacheKey: nodeId,
      result,
      contextSnapshot: this.buildInputSnapshot(context, inputKeys),
      createdAt: Date.now(),
    }
    this.entries.set(nodeId, entry)
    this.saveToStorage()
  }

  /** Invalidate a specific node's cache */
  invalidate(nodeId: string): void {
    this.entries.delete(nodeId)
    this.saveToStorage()
  }

  /** Clear all cached results */
  clear(): void {
    this.entries.clear()
    this.saveToStorage()
  }

  /** Get all cache entries (for debugging) */
  getAll(): CacheEntry[] {
    return Array.from(this.entries.values())
  }

  private buildInputSnapshot(context: PipelineContextData, inputKeys: string[]): string {
    const subset: Record<string, unknown> = {}
    for (const key of inputKeys) {
      subset[key] = (context as unknown as Record<string, unknown>)[key]
    }
    // Include LLM provider + model in cache key so switching providers busts cache
    const llm = LLMManager.getInstance()
    const cfg = llm.getConfig()
    subset['__llm_provider'] = cfg.provider
    if (cfg.provider === 'ollama') subset['__llm_model'] = cfg.ollama.model
    else if (cfg.provider === 'claude') subset['__llm_model'] = cfg.claude.model
    else if (cfg.provider === 'openai') subset['__llm_model'] = cfg.openai.model
    // Include the user prompt for the first node
    subset['__prompt'] = context.prompt
    return JSON.stringify(subset)
  }

  private loadFromStorage(): void {
    try {
      const raw = localStorage.getItem(CACHE_STORAGE_KEY)
      if (raw) {
        const entries: CacheEntry[] = JSON.parse(raw)
        for (const entry of entries) {
          this.entries.set(entry.nodeId, entry)
        }
      }
    } catch {
      // Storage unavailable or corrupt
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(Array.from(this.entries.values())))
    } catch {
      // Storage full or unavailable
    }
  }
}
