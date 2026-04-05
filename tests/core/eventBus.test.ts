import { describe, it, expect, beforeEach, vi } from 'vitest';
import { eventBus } from '../../src/core/eventBus';

describe('EventBus', () => {
  beforeEach(() => {
    eventBus.clear();
  });

  it('calls handlers on emit', () => {
    const handler = vi.fn();
    eventBus.on('node.created', handler);
    eventBus.emit('node.created', { nodeId: 'test', entityType: 'npc' });
    expect(handler).toHaveBeenCalledWith({ nodeId: 'test', entityType: 'npc' });
  });

  it('unsubscribe stops future calls', () => {
    const handler = vi.fn();
    const unsub = eventBus.on('node.deleted', handler);
    unsub();
    eventBus.emit('node.deleted', { nodeId: 'test' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('handles errors in handlers without stopping other handlers', () => {
    const handler1 = vi.fn(() => { throw new Error('oops'); });
    const handler2 = vi.fn();
    eventBus.on('node.created', handler1);
    eventBus.on('node.created', handler2);

    // Should not throw
    eventBus.emit('node.created', { nodeId: 'test', entityType: 'npc' });
    expect(handler2).toHaveBeenCalled();
  });

  it('clear removes all listeners', () => {
    const handler = vi.fn();
    eventBus.on('node.created', handler);
    eventBus.clear();
    eventBus.emit('node.created', { nodeId: 'test', entityType: 'npc' });
    expect(handler).not.toHaveBeenCalled();
  });
});
