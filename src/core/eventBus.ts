/**
 * Lightweight typed event bus for cross-subsystem communication.
 * Subsystems observe events without importing each other.
 */

/** All events the system can emit. Extend this map to add new event types. */
export interface EventMap {
  'node.created': { nodeId: string; entityType: string };
  'node.updated': { nodeId: string; patch: Record<string, unknown> };
  'node.deleted': { nodeId: string };
  'edge.added': { edgeId: string; from: string; to: string };
  'edge.removed': { edgeId: string };
  'image.attached': { imageId: string; nodeId: string };
  'validation.completed': { errorCount: number; warningCount: number };
  'llm.response.received': { requestId: string; success: boolean };
  'export.started': { adventureName: string };
  'export.finished': { adventureName: string; success: boolean };
  'graph.opApplied': { opType: string; opId: string };
  'layer.changed': { activeLayer: string };
}

type EventHandler<T> = (payload: T) => void;

class EventBusImpl {
  private listeners = new Map<string, Set<EventHandler<unknown>>>();

  on<K extends keyof EventMap>(event: K, handler: EventHandler<EventMap[K]>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const handlers = this.listeners.get(event)!;
    handlers.add(handler as EventHandler<unknown>);

    // Return unsubscribe function
    return () => {
      handlers.delete(handler as EventHandler<unknown>);
      if (handlers.size === 0) {
        this.listeners.delete(event);
      }
    };
  }

  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      try {
        handler(payload);
      } catch (err) {
        console.error(`[EventBus] Error in handler for "${event}":`, err);
      }
    }
  }

  /** Remove all listeners. Useful for testing. */
  clear(): void {
    this.listeners.clear();
  }
}

/** Singleton event bus instance. */
export const eventBus = new EventBusImpl();
