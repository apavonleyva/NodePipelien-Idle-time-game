/**
 * chatSlice — pure-function state model for the chat-mode panel.
 *
 * Keeps chat history, pending LLM-proposed graph ops, and accepted/rejected ops.
 * Framework-agnostic (no Zustand imports) so it can be tested without DOM.
 */

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface PendingOp {
  kind: string
  payload: Record<string, unknown>
}

export interface ChatState {
  history: ChatMessage[]
  pendingOps: PendingOp[]
  acceptedOps: PendingOp[]
  rejectedOps: PendingOp[]
  isProcessing: boolean
}

export function createChatState(): ChatState {
  return {
    history: [],
    pendingOps: [],
    acceptedOps: [],
    rejectedOps: [],
    isProcessing: false,
  }
}

/**
 * Begin a new user turn: append the user message, clear pending ops,
 * mark as processing.
 */
export function startChatTurn(state: ChatState, userMessage: string): ChatState {
  return {
    ...state,
    history: [...state.history, { role: 'user', content: userMessage }],
    pendingOps: [],
    isProcessing: true,
  }
}

/**
 * Complete the LLM turn: append the assistant message and populate pending ops.
 */
export function finishChatTurn(
  state: ChatState,
  assistantMessage: string,
  ops: PendingOp[],
): ChatState {
  return {
    ...state,
    history: [...state.history, { role: 'assistant', content: assistantMessage }],
    pendingOps: ops,
    isProcessing: false,
  }
}

/** Move a pending op to the accepted list (user clicked Apply). */
export function acceptOp(state: ChatState, opIndex: number): ChatState {
  const op = state.pendingOps[opIndex]
  if (!op) return state
  return {
    ...state,
    pendingOps: state.pendingOps.filter((_, i) => i !== opIndex),
    acceptedOps: [...state.acceptedOps, op],
  }
}

/** Move a pending op to the rejected list (user clicked Dismiss). */
export function rejectOp(state: ChatState, opIndex: number): ChatState {
  const op = state.pendingOps[opIndex]
  if (!op) return state
  return {
    ...state,
    pendingOps: state.pendingOps.filter((_, i) => i !== opIndex),
    rejectedOps: [...state.rejectedOps, op],
  }
}
