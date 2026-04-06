/**
 * applyOp — executes a validated GraphOp against the graph store.
 *
 * Takes store action functions directly so this module stays pure
 * (no React imports, no store singleton — easy to test).
 */

import type { GraphNode, GraphEdge } from '@/types/nodeTypes';
import type { GraphOp } from './graphOps';
import { generateId } from '@/engine/idGenerator';
import type { EntityType } from '@shared/common';
import { ENTITY_ID_PREFIXES } from '@shared/common';

export interface GraphStoreActions {
  addNode: (node: GraphNode) => void;
  updateNode: (id: string, patch: Partial<GraphNode>) => void;
  removeNode: (id: string) => void;
  addEdge: (edge: GraphEdge) => void;
  removeEdge: (id: string) => void;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export type ApplyOpResult =
  | { success: true }
  | { success: false; reason: string };

/** Check if entityType is a known prefix key. */
function isEntityType(type: string): type is EntityType {
  return type in ENTITY_ID_PREFIXES;
}

/**
 * Apply a single validated GraphOp to the store.
 * Returns a result object instead of throwing so callers can surface errors gracefully.
 */
export function applyOp(op: GraphOp, store: GraphStoreActions): ApplyOpResult {
  const existingIds = new Set([
    ...store.nodes.map((n) => n.id),
    ...store.edges.map((e) => e.id),
  ]);

  switch (op.op) {
    case 'addNode': {
      if (!isEntityType(op.entityType)) {
        return { success: false, reason: `Unknown entity type: "${op.entityType}"` };
      }

      // Derive a slug from the data label/name/title or fall back to entity type
      const nameField = (op.data['name'] ?? op.data['title'] ?? op.data['label'] ?? op.entityType) as string;
      const slug = String(nameField).toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 32) || op.entityType;

      const id = generateId(op.entityType, slug, existingIds);

      const node: GraphNode = {
        id,
        entityType: op.entityType,
        layer: op.layer,
        position: op.position ?? { x: 200 + Math.random() * 400, y: 100 + Math.random() * 300 },
        data: op.data,
        locked: false,
        source: 'llm',
      };
      store.addNode(node);
      return { success: true };
    }

    case 'updateNode': {
      const node = store.nodes.find((n) => n.id === op.id);
      if (!node) {
        return { success: false, reason: `Node "${op.id}" not found.` };
      }
      store.updateNode(op.id, { data: { ...node.data, ...op.dataPatch } });
      return { success: true };
    }

    case 'deleteNode': {
      const node = store.nodes.find((n) => n.id === op.id);
      if (!node) {
        return { success: false, reason: `Node "${op.id}" not found.` };
      }
      store.removeNode(op.id);
      return { success: true };
    }

    case 'addEdge': {
      const fromExists = store.nodes.some((n) => n.id === op.from);
      const toExists = store.nodes.some((n) => n.id === op.to);
      if (!fromExists) {
        return { success: false, reason: `Source node "${op.from}" not found.` };
      }
      if (!toExists) {
        return { success: false, reason: `Target node "${op.to}" not found.` };
      }

      const edgeId = `edge_${op.from}_${op.to}_${Date.now()}`;
      const edge: GraphEdge = {
        id: edgeId,
        from: op.from,
        to: op.to,
        label: op.label,
      };
      store.addEdge(edge);
      return { success: true };
    }

    case 'deleteEdge': {
      const edge = store.edges.find((e) => e.id === op.id);
      if (!edge) {
        return { success: false, reason: `Edge "${op.id}" not found.` };
      }
      store.removeEdge(op.id);
      return { success: true };
    }
  }
}
