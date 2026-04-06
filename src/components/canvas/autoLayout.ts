/**
 * Auto-layout using dagre for directed graph positioning.
 */

import dagre from '@dagrejs/dagre';
import type { GraphNode, GraphEdge } from '@/types/nodeTypes';

const NODE_WIDTH = 260;
const NODE_HEIGHT = 120;

/**
 * Run dagre layout on the given nodes/edges, returning nodes with updated positions.
 * Does not mutate the input arrays.
 */
export function autoLayout(
  nodes: GraphNode[],
  edges: GraphEdge[],
  direction: 'TB' | 'LR' = 'TB',
): GraphNode[] {
  if (nodes.length === 0) return [];

  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: direction, nodesep: 60, ranksep: 80 });

  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const edge of edges) {
    g.setEdge(edge.from, edge.to);
  }

  dagre.layout(g);

  return nodes.map((node) => {
    const dagreNode = g.node(node.id);
    return {
      ...node,
      position: {
        x: dagreNode.x - NODE_WIDTH / 2,
        y: dagreNode.y - NODE_HEIGHT / 2,
      },
    };
  });
}
