/**
 * Context summarizer — serializes the current Zustand graph store state into a
 * concise LLM-readable context string.
 *
 * Keeps only the fields the LLM needs for reasoning:
 *   - node IDs, entity types, layers, and key data fields (name/title/label/description)
 *   - edges (from → to, label)
 *
 * Deliberately strips React Flow positioning, imageIds, source tags, undo stacks, etc.
 * to keep token usage low.
 */

import type { GraphNode, GraphEdge } from '@/types/nodeTypes';

/** The minimal graph state this summarizer needs. */
export interface GraphStateSnapshot {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/** Key data fields extracted per node for LLM context. */
const KEY_FIELDS = ['name', 'title', 'label', 'description', 'premise', 'personality', 'goal', 'type'];

function pickKeyFields(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of KEY_FIELDS) {
    if (data[field] !== undefined && data[field] !== '') {
      out[field] = data[field];
    }
  }
  return out;
}

interface SummarizedNode {
  id: string;
  entityType: string;
  layer: string;
  data: Record<string, unknown>;
}

interface SummarizedEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface GraphSummary {
  nodeCount: number;
  edgeCount: number;
  nodes: SummarizedNode[];
  edges: SummarizedEdge[];
}

/**
 * Build a structured summary of the graph suitable for JSON embedding in a prompt.
 */
export function summarizeGraph(snapshot: GraphStateSnapshot): GraphSummary {
  const nodes: SummarizedNode[] = snapshot.nodes.map((n) => ({
    id: n.id,
    entityType: n.entityType,
    layer: n.layer,
    data: pickKeyFields(n.data),
  }));

  const edges: SummarizedEdge[] = snapshot.edges.map((e) => ({
    id: e.id,
    from: e.from,
    to: e.to,
    ...(e.label ? { label: e.label } : {}),
  }));

  return {
    nodeCount: nodes.length,
    edgeCount: edges.length,
    nodes,
    edges,
  };
}

/**
 * Serialize the graph summary to a compact string for inclusion in LLM prompts.
 * Uses a human-readable format rather than raw JSON to save tokens.
 */
export function buildGraphContextString(snapshot: GraphStateSnapshot): string {
  const summary = summarizeGraph(snapshot);

  if (summary.nodeCount === 0) {
    return 'The graph is currently empty — no nodes or edges exist yet.';
  }

  const lines: string[] = [
    `Current graph: ${summary.nodeCount} node(s), ${summary.edgeCount} edge(s).`,
    '',
    'NODES:',
  ];

  for (const node of summary.nodes) {
    const dataStr = Object.entries(node.data)
      .map(([k, v]) => `${k}="${String(v).slice(0, 80)}"`)
      .join(', ');
    const dataDisplay = dataStr ? ` {${dataStr}}` : '';
    lines.push(`  [${node.layer}] ${node.entityType} id="${node.id}"${dataDisplay}`);
  }

  if (summary.edgeCount > 0) {
    lines.push('', 'EDGES:');
    for (const edge of summary.edges) {
      const labelStr = edge.label ? ` label="${edge.label}"` : '';
      lines.push(`  ${edge.from} → ${edge.to}${labelStr} (id="${edge.id}")`);
    }
  }

  return lines.join('\n');
}
