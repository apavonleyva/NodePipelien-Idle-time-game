import { describe, it, expect } from 'vitest'
import {
  GraphOpSchema,
  applyOp,
} from '@/engine/ops/graphOps'
import type { GraphState } from '@/engine/ops/graphOps'

const empty: GraphState = { nodes: [], edges: [] }

// ─── Schema validation ────────────────────────────────────────────────────────

describe('GraphOpSchema — valid inputs pass', () => {
  it('addNode with id + type + data', () => {
    const r = GraphOpSchema.safeParse({ kind: 'addNode', node: { id: 'n1', type: 'faction', data: {} } })
    expect(r.success).toBe(true)
  })

  it('updateNode with id + data', () => {
    const r = GraphOpSchema.safeParse({ kind: 'updateNode', id: 'n1', data: { name: 'Foo' } })
    expect(r.success).toBe(true)
  })

  it('deleteNode with id', () => {
    const r = GraphOpSchema.safeParse({ kind: 'deleteNode', id: 'n1' })
    expect(r.success).toBe(true)
  })

  it('addEdge with id + source + target', () => {
    const r = GraphOpSchema.safeParse({ kind: 'addEdge', edge: { id: 'e1', source: 'n1', target: 'n2' } })
    expect(r.success).toBe(true)
  })

  it('deleteEdge with id', () => {
    const r = GraphOpSchema.safeParse({ kind: 'deleteEdge', id: 'e1' })
    expect(r.success).toBe(true)
  })
})

describe('GraphOpSchema — invalid inputs fail gracefully', () => {
  it('addNode with empty id fails', () => {
    const r = GraphOpSchema.safeParse({ kind: 'addNode', node: { id: '', type: 'faction', data: {} } })
    expect(r.success).toBe(false)
  })

  it('addNode with missing type fails', () => {
    const r = GraphOpSchema.safeParse({ kind: 'addNode', node: { id: 'n1', data: {} } })
    expect(r.success).toBe(false)
  })

  it('addEdge with empty source fails', () => {
    const r = GraphOpSchema.safeParse({ kind: 'addEdge', edge: { id: 'e1', source: '', target: 'n2' } })
    expect(r.success).toBe(false)
  })

  it('unknown kind fails', () => {
    const r = GraphOpSchema.safeParse({ kind: 'replaceGraph' })
    expect(r.success).toBe(false)
  })

  it('deleteNode with empty id fails', () => {
    const r = GraphOpSchema.safeParse({ kind: 'deleteNode', id: '' })
    expect(r.success).toBe(false)
  })
})

// ─── applyOp mutations ────────────────────────────────────────────────────────

describe('applyOp — addNode', () => {
  it('adds a node to an empty state', () => {
    const next = applyOp(empty, { kind: 'addNode', node: { id: 'n1', type: 'faction', data: { name: 'Test' } } })
    expect(next.nodes).toHaveLength(1)
    expect(next.nodes[0].id).toBe('n1')
  })

  it('does not mutate original state', () => {
    applyOp(empty, { kind: 'addNode', node: { id: 'n1', type: 'faction', data: {} } })
    expect(empty.nodes).toHaveLength(0)
  })

  it('is idempotent — duplicate id is ignored', () => {
    const s1 = applyOp(empty, { kind: 'addNode', node: { id: 'n1', type: 'faction', data: {} } })
    const s2 = applyOp(s1,  { kind: 'addNode', node: { id: 'n1', type: 'npc', data: {} } })
    expect(s2.nodes).toHaveLength(1)
    expect(s2.nodes[0].type).toBe('faction') // original kept
  })
})

describe('applyOp — updateNode', () => {
  it('merges data fields into matching node', () => {
    const s1 = applyOp(empty, { kind: 'addNode', node: { id: 'n1', type: 'npc', data: { name: 'Old Name' } } })
    const s2 = applyOp(s1, { kind: 'updateNode', id: 'n1', data: { name: 'New Name', level: 5 } })
    expect((s2.nodes[0].data as Record<string, unknown>)['name']).toBe('New Name')
    expect((s2.nodes[0].data as Record<string, unknown>)['level']).toBe(5)
  })

  it('leaves other nodes unchanged', () => {
    let s = applyOp(empty, { kind: 'addNode', node: { id: 'n1', type: 'npc', data: {} } })
    s = applyOp(s, { kind: 'addNode', node: { id: 'n2', type: 'faction', data: {} } })
    s = applyOp(s, { kind: 'updateNode', id: 'n1', data: { x: 1 } })
    expect(s.nodes[1].id).toBe('n2')
    expect((s.nodes[1].data as Record<string, unknown>)['x']).toBeUndefined()
  })
})

describe('applyOp — deleteNode', () => {
  it('removes the node by id', () => {
    let s = applyOp(empty, { kind: 'addNode', node: { id: 'n1', type: 'npc', data: {} } })
    s = applyOp(s, { kind: 'deleteNode', id: 'n1' })
    expect(s.nodes).toHaveLength(0)
  })

  it('also removes edges connected to the deleted node', () => {
    let s = applyOp(empty, { kind: 'addNode', node: { id: 'n1', type: 'npc', data: {} } })
    s = applyOp(s, { kind: 'addNode', node: { id: 'n2', type: 'faction', data: {} } })
    s = applyOp(s, { kind: 'addEdge', edge: { id: 'e1', source: 'n1', target: 'n2' } })
    s = applyOp(s, { kind: 'deleteNode', id: 'n1' })
    expect(s.nodes).toHaveLength(1)
    expect(s.edges).toHaveLength(0)
  })
})

describe('applyOp — addEdge / deleteEdge', () => {
  it('addEdge appends an edge', () => {
    const s = applyOp(empty, { kind: 'addEdge', edge: { id: 'e1', source: 'n1', target: 'n2' } })
    expect(s.edges).toHaveLength(1)
    expect(s.edges[0].source).toBe('n1')
  })

  it('addEdge is idempotent — duplicate id skipped', () => {
    let s = applyOp(empty, { kind: 'addEdge', edge: { id: 'e1', source: 'n1', target: 'n2' } })
    s = applyOp(s, { kind: 'addEdge', edge: { id: 'e1', source: 'n3', target: 'n4' } })
    expect(s.edges).toHaveLength(1)
  })

  it('deleteEdge removes the matching edge', () => {
    let s = applyOp(empty, { kind: 'addEdge', edge: { id: 'e1', source: 'n1', target: 'n2' } })
    s = applyOp(s, { kind: 'deleteEdge', id: 'e1' })
    expect(s.edges).toHaveLength(0)
  })

  it('deleteEdge on missing id is a no-op', () => {
    const s = applyOp(empty, { kind: 'deleteEdge', id: 'nonexistent' })
    expect(s.edges).toHaveLength(0)
  })
})
