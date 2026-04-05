/**
 * Generic typed Registry<K, V>.
 * Every pluggable concept (entity types, providers, validators, etc.)
 * uses this pattern. Adding a new item = calling register() with a descriptor.
 */

export class Registry<K extends string, V> {
  private readonly items = new Map<K, V>();
  private readonly name: string;

  constructor(name: string) {
    this.name = name;
  }

  /** Register a new item. Throws if the key already exists. */
  register(key: K, value: V): void {
    if (this.items.has(key)) {
      throw new Error(`[${this.name}] Duplicate key "${key}". Each key must be unique.`);
    }
    this.items.set(key, value);
  }

  /** Get an item by key. Throws if not found. */
  get(key: K): V {
    const item = this.items.get(key);
    if (item === undefined) {
      throw new Error(`[${this.name}] Key "${key}" not found. Available: ${this.keys().join(', ')}`);
    }
    return item;
  }

  /** Get an item by key, or undefined if not found. */
  tryGet(key: K): V | undefined {
    return this.items.get(key);
  }

  /** Check if a key exists. */
  has(key: K): boolean {
    return this.items.has(key);
  }

  /** Get all registered keys. */
  keys(): K[] {
    return [...this.items.keys()];
  }

  /** Get all registered values. */
  values(): V[] {
    return [...this.items.values()];
  }

  /** Get all registered entries. */
  entries(): [K, V][] {
    return [...this.items.entries()];
  }

  /** Number of registered items. */
  get size(): number {
    return this.items.size;
  }

  /** Remove all items. Useful for testing. */
  clear(): void {
    this.items.clear();
  }
}
