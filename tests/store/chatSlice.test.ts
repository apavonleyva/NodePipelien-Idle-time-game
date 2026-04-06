import { describe, it, expect } from 'vitest'
import {
  createChatState,
  startChatTurn,
  finishChatTurn,
  acceptOp,
  rejectOp,
} from '@/store/chatSlice'
import type { PendingOp } from '@/store/chatSlice'

const ops: PendingOp[] = [
  { kind: 'addNode', payload: { id: 'n1', type: 'faction' } },
  { kind: 'updateNode', payload: { id: 'n2', data: { name: 'New' } } },
]

// ─── startChatTurn ────────────────────────────────────────────────────────────

describe('startChatTurn', () => {
  it('appends the user message to history', () => {
    const state = startChatTurn(createChatState(), 'Add a new faction node')
    expect(state.history).toHaveLength(1)
    expect(state.history[0].role).toBe('user')
    expect(state.history[0].content).toBe('Add a new faction node')
  })

  it('sets isProcessing to true', () => {
    const state = startChatTurn(createChatState(), 'hello')
    expect(state.isProcessing).toBe(true)
  })

  it('clears any existing pendingOps', () => {
    const withOps = { ...createChatState(), pendingOps: [ops[0]] }
    const state = startChatTurn(withOps, 'new turn')
    expect(state.pendingOps).toHaveLength(0)
  })

  it('does not mutate the original state', () => {
    const original = createChatState()
    startChatTurn(original, 'test')
    expect(original.history).toHaveLength(0)
    expect(original.isProcessing).toBe(false)
  })
})

// ─── finishChatTurn ───────────────────────────────────────────────────────────

describe('finishChatTurn', () => {
  it('appends the assistant message to history', () => {
    let state = startChatTurn(createChatState(), 'user msg')
    state = finishChatTurn(state, 'Here are the proposed ops', ops)
    expect(state.history).toHaveLength(2)
    expect(state.history[1].role).toBe('assistant')
    expect(state.history[1].content).toBe('Here are the proposed ops')
  })

  it('populates pendingOps with the provided ops', () => {
    let state = startChatTurn(createChatState(), 'msg')
    state = finishChatTurn(state, 'reply', ops)
    expect(state.pendingOps).toHaveLength(2)
    expect(state.pendingOps[0].kind).toBe('addNode')
  })

  it('sets isProcessing to false', () => {
    let state = startChatTurn(createChatState(), 'msg')
    state = finishChatTurn(state, 'reply', [])
    expect(state.isProcessing).toBe(false)
  })
})

// ─── acceptOp ─────────────────────────────────────────────────────────────────

describe('acceptOp', () => {
  it('moves the op at the given index from pendingOps to acceptedOps', () => {
    let state = startChatTurn(createChatState(), 'msg')
    state = finishChatTurn(state, 'reply', ops)
    state = acceptOp(state, 0)
    expect(state.pendingOps).toHaveLength(1)
    expect(state.acceptedOps).toHaveLength(1)
    expect(state.acceptedOps[0].kind).toBe('addNode')
  })

  it('is a no-op for an out-of-range index', () => {
    let state = startChatTurn(createChatState(), 'msg')
    state = finishChatTurn(state, 'reply', ops)
    const before = { ...state }
    state = acceptOp(state, 99)
    expect(state.pendingOps).toHaveLength(before.pendingOps.length)
    expect(state.acceptedOps).toHaveLength(0)
  })
})

// ─── rejectOp ─────────────────────────────────────────────────────────────────

describe('rejectOp', () => {
  it('moves the op from pendingOps to rejectedOps', () => {
    let state = startChatTurn(createChatState(), 'msg')
    state = finishChatTurn(state, 'reply', ops)
    state = rejectOp(state, 1)
    expect(state.pendingOps).toHaveLength(1)
    expect(state.rejectedOps).toHaveLength(1)
    expect(state.rejectedOps[0].kind).toBe('updateNode')
  })

  it('does not put rejected ops into acceptedOps', () => {
    let state = startChatTurn(createChatState(), 'msg')
    state = finishChatTurn(state, 'reply', ops)
    state = rejectOp(state, 0)
    expect(state.acceptedOps).toHaveLength(0)
  })
})
