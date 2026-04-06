/**
 * narrativeGraph.check — validates the structure of a NarrativeBeat graph.
 *
 * Checks:
 *  1. Every node is reachable from startNodeId (unreachable = error)
 *  2. Non-resolution nodes without outgoing edges are dead-ends (warning)
 */

export type NarrativeNodeType =
  | 'problem'
  | 'investigation'
  | 'discovery'
  | 'choice'
  | 'consequence'
  | 'resolution'

export interface NarrativeNodeDef {
  id: string
  type: NarrativeNodeType
  title: string
  text: string
}

export interface NarrativeEdgeDef {
  from: string
  to: string
}

export interface NarrativeGraphInput {
  startNodeId: string
  nodes: NarrativeNodeDef[]
  edges: NarrativeEdgeDef[]
}

export interface ValidationIssue {
  severity: 'error' | 'warning'
  message: string
  nodeId?: string
}

/** Run all narrative-graph checks. Returns [] on a clean graph. */
export function checkNarrativeGraph(graph: NarrativeGraphInput): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const nodeIds = new Set(graph.nodes.map(n => n.id))

  // ── BFS from startNodeId ──────────────────────────────────────────────────
  const reachable = new Set<string>()
  const queue: string[] = [graph.startNodeId]
  while (queue.length > 0) {
    const current = queue.shift()!
    if (reachable.has(current)) continue
    reachable.add(current)
    for (const edge of graph.edges) {
      if (edge.from === current && nodeIds.has(edge.to)) {
        queue.push(edge.to)
      }
    }
  }

  // ── Check 1: unreachable nodes ────────────────────────────────────────────
  for (const node of graph.nodes) {
    if (!reachable.has(node.id)) {
      issues.push({
        severity: 'error',
        message: `Node "${node.id}" is unreachable from startNodeId "${graph.startNodeId}"`,
        nodeId: node.id,
      })
    }
  }

  // ── Check 2: dead-ends (non-resolution nodes with no outgoing edges) ──────
  for (const node of graph.nodes) {
    if (node.type === 'resolution') continue
    const hasOutgoing = graph.edges.some(e => e.from === node.id)
    if (!hasOutgoing) {
      issues.push({
        severity: 'warning',
        message: `Node "${node.id}" (${node.type}) is a dead-end — no outgoing edges`,
        nodeId: node.id,
      })
    }
  }

  return issues
}
