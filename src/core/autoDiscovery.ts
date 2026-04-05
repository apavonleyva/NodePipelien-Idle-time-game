/**
 * Auto-discovery helpers for registry population.
 * Uses Vite's import.meta.glob to find descriptor files by pattern.
 */

import type { Registry } from './registry';

/**
 * Given a record of eagerly-imported modules (from import.meta.glob with eager: true),
 * extract each module's default export and register it.
 *
 * Each module must export a `key` field and a `descriptor` field.
 */
export function populateRegistry<K extends string, V>(
  registry: Registry<K, V>,
  modules: Record<string, unknown>,
  extractEntry: (mod: unknown, path: string) => { key: K; value: V } | null,
): void {
  for (const [path, mod] of Object.entries(modules)) {
    const entry = extractEntry(mod, path);
    if (entry) {
      registry.register(entry.key, entry.value);
    }
  }
}
