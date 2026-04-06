import { describe, it, expect } from 'vitest'
import { buildGraphContextString } from '@/engine/contextSummarizer'
import type { GraphState } from '@/engine/ops/graphOps'

describe('buildGraphContextString', () => {
  it('returns an empty-state message when the graph has no nodes', () => {
    const state: GraphState = { nodes: [], edges: [] }
    const result = buildGraphContextString(state)
    expect(result).toMatch(/empty/i)
    expect(result.length).toBeGreaterThan(0)
  })

  it('includes each node ID in the output when nodes exist', () => {
    const state: GraphState = {
      nodes: [
        { id: 'n_faction_1', type: 'faction', data: {} },
        { id: 'n_npc_2',     type: 'npc',     data: {} },
      ],
      edges: [],
    }
    const result = buildGraphContextString(state)
    expect(result).toContain('n_faction_1')
    expect(result).toContain('n_npc_2')
  })

  it('mentions node count in the output', () => {
    const state: GraphState = {
      nodes: [
        { id: 'n1', type: 'quest', data: {} },
        { id: 'n2', type: 'quest', data: {} },
        { id: 'n3', type: 'quest', data: {} },
      ],
      edges: [],
    }
    const result = buildGraphContextString(state)
    expect(result).toContain('3')
  })

  it('includes edge information when edges are present', () => {
    const state: GraphState = {
      nodes: [
        { id: 'n1', type: 'faction', data: {} },
        { id: 'n2', type: 'npc',     data: {} },
      ],
      edges: [{ id: 'e1', source: 'n1', target: 'n2' }],
    }
    const result = buildGraphContextString(state)
    expect(result).toContain('n1')
    expect(result).toContain('n2')
    // Should mention edges section
    expect(result.toLowerCase()).toMatch(/edge/)
  })

  it('returns a non-empty string in all cases', () => {
    const states: GraphState[] = [
      { nodes: [], edges: [] },
      { nodes: [{ id: 'x', type: 'y', data: {} }], edges: [] },
    ]
    for (const s of states) {
      expect(buildGraphContextString(s).length).toBeGreaterThan(0)
    }
  })
})
