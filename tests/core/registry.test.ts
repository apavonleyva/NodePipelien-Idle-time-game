import { describe, it, expect, beforeEach } from 'vitest';
import { Registry } from '../../src/core/registry';

describe('Registry', () => {
  let registry: Registry<string, { name: string }>;

  beforeEach(() => {
    registry = new Registry('TestRegistry');
  });

  it('registers and retrieves items', () => {
    registry.register('a', { name: 'Alpha' });
    expect(registry.get('a')).toEqual({ name: 'Alpha' });
  });

  it('throws on duplicate key', () => {
    registry.register('a', { name: 'Alpha' });
    expect(() => registry.register('a', { name: 'Alpha2' })).toThrow('Duplicate key "a"');
  });

  it('throws on missing key', () => {
    expect(() => registry.get('missing')).toThrow('Key "missing" not found');
  });

  it('tryGet returns undefined for missing key', () => {
    expect(registry.tryGet('missing')).toBeUndefined();
  });

  it('has() checks existence', () => {
    registry.register('a', { name: 'Alpha' });
    expect(registry.has('a')).toBe(true);
    expect(registry.has('b')).toBe(false);
  });

  it('keys/values/entries return all items', () => {
    registry.register('a', { name: 'Alpha' });
    registry.register('b', { name: 'Beta' });
    expect(registry.keys()).toEqual(['a', 'b']);
    expect(registry.values()).toEqual([{ name: 'Alpha' }, { name: 'Beta' }]);
    expect(registry.entries()).toHaveLength(2);
    expect(registry.size).toBe(2);
  });

  it('clear removes all items', () => {
    registry.register('a', { name: 'Alpha' });
    registry.clear();
    expect(registry.size).toBe(0);
  });
});
