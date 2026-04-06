import { describe, it, expect } from 'vitest'
import { checkNarrativeGraph } from '@/engine/validation/narrativeGraph.check'
import type { NarrativeGraphInput } from '@/engine/validation/narrativeGraph.check'

// ─── Clean graph ──────────────────────────────────────────────────────────────

const cleanGraph: NarrativeGraphInput = {
  startNodeId: 'nn_start',
  nodes: [
    { id: 'nn_start',  type: 'problem',    title: 'The Threat',   text: 'Something is wrong.' },
    { id: 'nn_mid',    type: 'discovery',  title: 'A Clue',       text: 'You find evidence.' },
    { id: 'nn_end',    type: 'resolution', title: 'Resolved',     text: 'You fix it.' },
  ],
  edges: [
    { from: 'nn_start', to: 'nn_mid' },
    { from: 'nn_mid',   to: 'nn_end' },
  ],
}

describe('checkNarrativeGraph — clean graph', () => {
  it('returns no issues for a fully connected graph', () => {
    const issues = checkNarrativeGraph(cleanGraph)
    expect(issues).toHaveLength(0)
  })
})

// ─── Unreachable node ─────────────────────────────────────────────────────────

describe('checkNarrativeGraph — unreachable node', () => {
  it('detects a node with no path from startNodeId', () => {
    const graph: NarrativeGraphInput = {
      ...cleanGraph,
      nodes: [
        ...cleanGraph.nodes,
        { id: 'nn_orphan', type: 'consequence', title: 'Orphan', text: 'Never reached.' },
      ],
      // nn_orphan has no incoming edge from any reachable node
    }
    const issues = checkNarrativeGraph(graph)
    expect(issues.some(i => i.nodeId === 'nn_orphan' && i.severity === 'error')).toBe(true)
  })

  it('error message mentions the unreachable node id', () => {
    const graph: NarrativeGraphInput = {
      startNodeId: 'nn_a',
      nodes: [
        { id: 'nn_a', type: 'problem',    title: 'A', text: '' },
        { id: 'nn_b', type: 'resolution', title: 'B', text: '' },
      ],
      edges: [], // nn_b unreachable
    }
    const issues = checkNarrativeGraph(graph)
    const unreachable = issues.find(i => i.nodeId === 'nn_b')
    expect(unreachable).toBeDefined()
    expect(unreachable?.message).toContain('nn_b')
  })
})

// ─── Dead-end ─────────────────────────────────────────────────────────────────

describe('checkNarrativeGraph — dead-end detection', () => {
  it('warns when a non-resolution node has no outgoing edges', () => {
    const graph: NarrativeGraphInput = {
      startNodeId: 'nn_problem',
      nodes: [
        { id: 'nn_problem', type: 'problem',   title: 'Problem', text: '' },
        { id: 'nn_choice',  type: 'choice',    title: 'Choice',  text: '' },
      ],
      edges: [{ from: 'nn_problem', to: 'nn_choice' }],
      // nn_choice has no outgoing edge and is not a resolution → warning
    }
    const issues = checkNarrativeGraph(graph)
    expect(issues.some(i => i.nodeId === 'nn_choice' && i.severity === 'warning')).toBe(true)
  })

  it('does NOT warn when a resolution node has no outgoing edges', () => {
    const graph: NarrativeGraphInput = {
      startNodeId: 'nn_start',
      nodes: [
        { id: 'nn_start', type: 'problem',    title: 'Start', text: '' },
        { id: 'nn_end',   type: 'resolution', title: 'End',   text: '' },
      ],
      edges: [{ from: 'nn_start', to: 'nn_end' }],
    }
    const issues = checkNarrativeGraph(graph)
    expect(issues.filter(i => i.severity === 'warning')).toHaveLength(0)
  })
})
