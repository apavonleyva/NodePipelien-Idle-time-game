import { describe, it, expect } from 'vitest';
import { autoLayout } from '@/components/canvas/autoLayout';
import type { GraphNode, GraphEdge } from '@/types/nodeTypes';

// ---------------------------------------------------------------------------
// Test factory helpers
// ---------------------------------------------------------------------------

/**
 * Build a minimal GraphNode for layout tests.
 * Position is set to (0, 0) because autoLayout is expected to reposition it.
 */
function makeNode(id: string, entityType = 'npc'): GraphNode {
  return {
    id,
    entityType,
    layer: 'default',
    position: { x: 0, y: 0 },
    data: { id },
    locked: false,
    source: 'user',
  };
}

/**
 * Build a GraphEdge connecting two node IDs.
 */
function makeEdge(from: string, to: string): GraphEdge {
  return {
    id: `${from}->${to}`,
    from,
    to,
  };
}

/**
 * Return true if the bounding boxes of two laid-out nodes do not overlap.
 * dagre positions nodes at their centre, so reconstruct bounding boxes.
 */
function nodesOverlap(
  a: GraphNode,
  b: GraphNode,
  nodeWidth = 260,
  nodeHeight = 120,
): boolean {
  const aLeft = a.position.x;
  const aRight = a.position.x + nodeWidth;
  const aTop = a.position.y;
  const aBottom = a.position.y + nodeHeight;

  const bLeft = b.position.x;
  const bRight = b.position.x + nodeWidth;
  const bTop = b.position.y;
  const bBottom = b.position.y + nodeHeight;

  const horizontalOverlap = aLeft < bRight && aRight > bLeft;
  const verticalOverlap = aTop < bBottom && aBottom > bTop;

  return horizontalOverlap && verticalOverlap;
}

// ---------------------------------------------------------------------------
// autoLayout
// ---------------------------------------------------------------------------

describe('autoLayout', () => {
  describe('when given an empty node array', () => {
    it('returns an empty array', () => {
      const result = autoLayout([], []);
      expect(result).toEqual([]);
    });

    it('returns an empty array regardless of direction', () => {
      expect(autoLayout([], [], 'TB')).toEqual([]);
      expect(autoLayout([], [], 'LR')).toEqual([]);
    });
  });

  describe('when given a single node', () => {
    it('returns an array with one element', () => {
      const nodes = [makeNode('npc_solo')];
      const result = autoLayout(nodes, []);
      expect(result).toHaveLength(1);
    });

    it('assigns a numeric position to the node', () => {
      const nodes = [makeNode('npc_solo')];
      const result = autoLayout(nodes, []);
      expect(typeof result[0].position.x).toBe('number');
      expect(typeof result[0].position.y).toBe('number');
    });

    it('preserves all non-position fields on the node', () => {
      const original = makeNode('npc_preserve');
      original.data = { id: 'npc_preserve', name: 'Preserved' };
      original.locked = true;
      original.source = 'llm';

      const result = autoLayout([original], []);
      const laid = result[0];

      expect(laid.id).toBe('npc_preserve');
      expect(laid.entityType).toBe('npc');
      expect(laid.layer).toBe('default');
      expect(laid.data).toEqual({ id: 'npc_preserve', name: 'Preserved' });
      expect(laid.locked).toBe(true);
      expect(laid.source).toBe('llm');
    });
  });

  describe('when positioning nodes without overlap', () => {
    it('places two connected nodes without overlapping bounding boxes', () => {
      const nodes = [makeNode('npc_a'), makeNode('npc_b')];
      const edges = [makeEdge('npc_a', 'npc_b')];

      const result = autoLayout(nodes, edges);
      expect(nodesOverlap(result[0], result[1])).toBe(false);
    });

    it('places a linear chain of nodes without any overlaps', () => {
      // npc_1 -> npc_2 -> npc_3 -> npc_4
      const nodes = ['npc_1', 'npc_2', 'npc_3', 'npc_4'].map(makeNode);
      const edges = [
        makeEdge('npc_1', 'npc_2'),
        makeEdge('npc_2', 'npc_3'),
        makeEdge('npc_3', 'npc_4'),
      ];

      const result = autoLayout(nodes, edges);

      // Check every pair of nodes for overlap
      for (let i = 0; i < result.length; i++) {
        for (let j = i + 1; j < result.length; j++) {
          expect(nodesOverlap(result[i], result[j])).toBe(false);
        }
      }
    });

    it('places a branching graph without any overlaps', () => {
      //       npc_root
      //      /        \
      //   npc_l1    npc_r1
      //    |
      //   npc_l2
      const nodes = ['npc_root', 'npc_l1', 'npc_r1', 'npc_l2'].map(makeNode);
      const edges = [
        makeEdge('npc_root', 'npc_l1'),
        makeEdge('npc_root', 'npc_r1'),
        makeEdge('npc_l1', 'npc_l2'),
      ];

      const result = autoLayout(nodes, edges);

      for (let i = 0; i < result.length; i++) {
        for (let j = i + 1; j < result.length; j++) {
          expect(nodesOverlap(result[i], result[j])).toBe(false);
        }
      }
    });
  });

  describe('when handling disconnected nodes', () => {
    it('positions disconnected nodes without crashing', () => {
      // Three fully disconnected nodes — no edges at all
      const nodes = ['npc_island_a', 'npc_island_b', 'npc_island_c'].map(makeNode);
      expect(() => autoLayout(nodes, [])).not.toThrow();
    });

    it('returns the same count of nodes as the input', () => {
      const nodes = ['npc_a', 'npc_b', 'npc_c'].map(makeNode);
      const result = autoLayout(nodes, []);
      expect(result).toHaveLength(3);
    });

    it('places disconnected nodes without any bounding-box overlaps', () => {
      const nodes = ['npc_x', 'npc_y', 'npc_z'].map(makeNode);
      const result = autoLayout(nodes, []);

      for (let i = 0; i < result.length; i++) {
        for (let j = i + 1; j < result.length; j++) {
          expect(nodesOverlap(result[i], result[j])).toBe(false);
        }
      }
    });

    it('handles a mix of connected and disconnected nodes', () => {
      // npc_a -> npc_b, npc_c is isolated
      const nodes = ['npc_a', 'npc_b', 'npc_c'].map(makeNode);
      const edges = [makeEdge('npc_a', 'npc_b')];

      const result = autoLayout(nodes, edges);
      expect(result).toHaveLength(3);

      for (let i = 0; i < result.length; i++) {
        for (let j = i + 1; j < result.length; j++) {
          expect(nodesOverlap(result[i], result[j])).toBe(false);
        }
      }
    });
  });

  describe('immutability', () => {
    it('does not mutate the original node positions', () => {
      const nodes = [makeNode('npc_orig')];
      const originalX = nodes[0].position.x;
      const originalY = nodes[0].position.y;

      autoLayout(nodes, []);

      // Input array positions must remain unchanged
      expect(nodes[0].position.x).toBe(originalX);
      expect(nodes[0].position.y).toBe(originalY);
    });

    it('does not mutate the original edges array', () => {
      const nodes = [makeNode('npc_a'), makeNode('npc_b')];
      const edges = [makeEdge('npc_a', 'npc_b')];
      const edgesCopy = JSON.stringify(edges);

      autoLayout(nodes, edges);

      expect(JSON.stringify(edges)).toBe(edgesCopy);
    });
  });

  describe('direction parameter', () => {
    it('defaults to top-to-bottom (TB) when no direction is given', () => {
      const nodes = [makeNode('npc_parent'), makeNode('npc_child')];
      const edges = [makeEdge('npc_parent', 'npc_child')];

      // In TB direction the parent should have a smaller Y than the child
      const result = autoLayout(nodes, edges);
      const parent = result.find((n) => n.id === 'npc_parent')!;
      const child = result.find((n) => n.id === 'npc_child')!;

      expect(parent.position.y).toBeLessThan(child.position.y);
    });

    it('applies left-to-right (LR) direction when specified', () => {
      const nodes = [makeNode('npc_parent'), makeNode('npc_child')];
      const edges = [makeEdge('npc_parent', 'npc_child')];

      // In LR direction the parent should have a smaller X than the child
      const result = autoLayout(nodes, edges, 'LR');
      const parent = result.find((n) => n.id === 'npc_parent')!;
      const child = result.find((n) => n.id === 'npc_child')!;

      expect(parent.position.x).toBeLessThan(child.position.x);
    });
  });
});
