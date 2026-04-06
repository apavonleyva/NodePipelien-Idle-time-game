/**
 * Chat slice — manages conversation history, streaming state, and pending graph ops.
 *
 * State flow:
 *   user sends message
 *     → streamingText accumulates tokens
 *     → on complete: LLM response parsed → pendingOps populated
 *     → user accepts/rejects each op individually
 *     → accepted ops applied to graphSlice; message committed to history
 */

import type { StateCreator } from 'zustand';
import type { GraphOp, GraphOpsResponse } from '@/engine/ops/graphOps';

// ─── Types ───────────────────────────────────────────────────────────────────

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  /** ISO timestamp */
  timestamp: string;
}

export type ProposedOpStatus = 'pending' | 'accepted' | 'rejected';

export interface ProposedOp {
  /** Unique within the current turn. */
  id: string;
  op: GraphOp;
  status: ProposedOpStatus;
  /** Error message if apply failed. */
  applyError?: string;
}

// ─── Slice Interface ─────────────────────────────────────────────────────────

export interface ChatSlice {
  /** Full conversation history (user + assistant turns). */
  chatHistory: ChatMessage[];

  /** True while waiting for the LLM response. */
  chatStreaming: boolean;

  /** Accumulated streamed text for the current in-flight assistant turn. */
  streamingText: string;

  /** Parsed graph ops from the last assistant turn, awaiting user review. */
  pendingOps: ProposedOp[];

  /** Explanation from the last assistant turn. */
  pendingExplanation: string;

  /** Error from the last chat request, if any. */
  chatError: string | null;

  // ─── Actions ───────────────────────────────────────────────────────────────

  /** Append a user message and mark streaming as started. */
  startChatTurn: (userMessage: string) => void;

  /** Append a streamed token chunk to the in-flight buffer. */
  appendStreamChunk: (chunk: string) => void;

  /**
   * Finish streaming: commit the assistant message to history,
   * and populate pendingOps from the parsed response.
   */
  finishChatTurn: (response: GraphOpsResponse) => void;

  /** Record a chat-level error (network fail, parse fail, etc.). */
  setChatError: (error: string) => void;

  /** Accept a pending op (mark it accepted; caller applies to graph). */
  acceptOp: (opId: string) => void;

  /** Reject a pending op. */
  rejectOp: (opId: string) => void;

  /** Mark an accepted op as having failed to apply. */
  markOpApplyError: (opId: string, reason: string) => void;

  /** Dismiss all pending ops (after all accepted/rejected). */
  clearPendingOps: () => void;

  /** Reset streaming state without committing a message (on error). */
  abortChatTurn: () => void;
}

// ─── ID Helper ───────────────────────────────────────────────────────────────

let _msgCounter = 0;
function newMsgId(): string {
  return `msg_${Date.now()}_${++_msgCounter}`;
}

let _opCounter = 0;
function newOpId(): string {
  return `pop_${Date.now()}_${++_opCounter}`;
}

// ─── Slice Creator ───────────────────────────────────────────────────────────

export const createChatSlice: StateCreator<ChatSlice, [], [], ChatSlice> = (set) => ({
  chatHistory: [],
  chatStreaming: false,
  streamingText: '',
  pendingOps: [],
  pendingExplanation: '',
  chatError: null,

  startChatTurn: (userMessage) =>
    set((state) => ({
      chatHistory: [
        ...state.chatHistory,
        {
          id: newMsgId(),
          role: 'user',
          content: userMessage,
          timestamp: new Date().toISOString(),
        },
      ],
      chatStreaming: true,
      streamingText: '',
      pendingOps: [],
      pendingExplanation: '',
      chatError: null,
    })),

  appendStreamChunk: (chunk) =>
    set((state) => ({
      streamingText: state.streamingText + chunk,
    })),

  finishChatTurn: (response) =>
    set((state) => {
      const assistantMsg: ChatMessage = {
        id: newMsgId(),
        role: 'assistant',
        content: response.explanation,
        timestamp: new Date().toISOString(),
      };

      const pendingOps: ProposedOp[] = response.ops.map((op) => ({
        id: newOpId(),
        op,
        status: 'pending',
      }));

      return {
        chatHistory: [...state.chatHistory, assistantMsg],
        chatStreaming: false,
        streamingText: '',
        pendingOps,
        pendingExplanation: response.explanation,
        chatError: null,
      };
    }),

  setChatError: (error) =>
    set({
      chatStreaming: false,
      streamingText: '',
      chatError: error,
    }),

  acceptOp: (opId) =>
    set((state) => ({
      pendingOps: state.pendingOps.map((p) =>
        p.id === opId ? { ...p, status: 'accepted' } : p,
      ),
    })),

  rejectOp: (opId) =>
    set((state) => ({
      pendingOps: state.pendingOps.map((p) =>
        p.id === opId ? { ...p, status: 'rejected' } : p,
      ),
    })),

  markOpApplyError: (opId, reason) =>
    set((state) => ({
      pendingOps: state.pendingOps.map((p) =>
        p.id === opId ? { ...p, applyError: reason } : p,
      ),
    })),

  clearPendingOps: () =>
    set({ pendingOps: [], pendingExplanation: '' }),

  abortChatTurn: () =>
    set({ chatStreaming: false, streamingText: '' }),
});
