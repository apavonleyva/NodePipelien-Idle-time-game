/**
 * useChatStream — orchestrates the full Phase 4 chat flow:
 *
 *   1. User message → chatSlice.startChatTurn()
 *   2. contextSummarizer builds graph context string
 *   3. buildChatPrompt assembles the full prompt with history + context
 *   4. LLM called with streaming (falls back to generate() if no generateStream)
 *   5. Tokens streamed into chatSlice.streamingText via appendStreamChunk()
 *   6. Full text parsed → Zod-validated → GraphOpsResponse
 *   7. chatSlice.finishChatTurn() populates pendingOps
 *   8. ProposedOpsList renders ops; user accepts/rejects
 *   9. Accepted ops applied to graphSlice via applyOp()
 */

import { useCallback } from 'react';
import { useStore } from '@/store';
import { buildGraphContextString } from '@/engine/contextSummarizer';
import { buildChatPrompt } from '@/llm/promptTemplates/chat';
import { GraphOpsResponseSchema } from '@/engine/ops/graphOps';
import { applyOp } from '@/engine/ops/applyOp';
import { extractJson } from '@/llm/jsonExtractor';
import { eventBus } from '@/core/eventBus';

export function useChatStream() {
  const activeProvider = useStore((s) => s.activeProvider);
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);
  const chatHistory = useStore((s) => s.chatHistory);
  const chatStreaming = useStore((s) => s.chatStreaming);
  const pendingOps = useStore((s) => s.pendingOps);

  const startChatTurn = useStore((s) => s.startChatTurn);
  const appendStreamChunk = useStore((s) => s.appendStreamChunk);
  const finishChatTurn = useStore((s) => s.finishChatTurn);
  const setChatError = useStore((s) => s.setChatError);
  const abortChatTurn = useStore((s) => s.abortChatTurn);
  const acceptOp = useStore((s) => s.acceptOp);
  const rejectOp = useStore((s) => s.rejectOp);
  const markOpApplyError = useStore((s) => s.markOpApplyError);
  const clearPendingOps = useStore((s) => s.clearPendingOps);

  const addNode = useStore((s) => s.addNode);
  const updateNode = useStore((s) => s.updateNode);
  const removeNode = useStore((s) => s.removeNode);
  const addEdge = useStore((s) => s.addEdge);
  const removeEdge = useStore((s) => s.removeEdge);

  /**
   * Send a user message to the LLM and stream the response into the chat panel.
   */
  const sendMessage = useCallback(async (userMessage: string) => {
    if (chatStreaming || !userMessage.trim()) return;

    // 1. Record user message + mark streaming
    startChatTurn(userMessage.trim());

    try {
      // 2. Build graph context + prompt
      const graphContext = buildGraphContextString({ nodes, edges });
      const { combinedPrompt } = buildChatPrompt({
        graphContext,
        history: chatHistory,
        userMessage: userMessage.trim(),
      });

      let fullText = '';

      // 3. Stream tokens
      if (activeProvider.generateStream) {
        const stream = activeProvider.generateStream({
          prompt: combinedPrompt,
          jsonMode: true,
          maxTokens: 2048,
        });
        for await (const chunk of stream) {
          fullText += chunk;
          appendStreamChunk(chunk);
        }
      } else {
        // Fallback: non-streaming
        const response = await activeProvider.generate({
          prompt: combinedPrompt,
          jsonMode: true,
          maxTokens: 2048,
        });
        fullText = response.text;
        appendStreamChunk(fullText);
      }

      // 4. Extract + validate JSON
      const jsonStr = extractJson(fullText);
      if (!jsonStr) {
        setChatError('The assistant returned a response with no valid JSON. Try again.');
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(jsonStr);
      } catch {
        setChatError('The assistant returned malformed JSON. Try again.');
        return;
      }

      const validation = GraphOpsResponseSchema.safeParse(parsed);
      if (!validation.success) {
        const errors = validation.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
        setChatError(`Response validation failed: ${errors}`);
        return;
      }

      // 5. Commit to chat history + populate pending ops
      finishChatTurn(validation.data);

      eventBus.emit('llm.response.received', { requestId: userMessage, success: true });
    } catch (err) {
      abortChatTurn();
      setChatError(err instanceof Error ? err.message : String(err));
      eventBus.emit('llm.response.received', { requestId: userMessage, success: false });
    }
  }, [
    chatStreaming, chatHistory, nodes, edges, activeProvider,
    startChatTurn, appendStreamChunk, finishChatTurn, setChatError, abortChatTurn,
  ]);

  /**
   * Accept a pending op and immediately apply it to the graph store.
   */
  const handleAcceptOp = useCallback((opId: string) => {
    const proposed = pendingOps.find((p) => p.id === opId);
    if (!proposed || proposed.status !== 'pending') return;

    // Snapshot current nodes/edges for applyOp
    const storeActions = {
      addNode,
      updateNode,
      removeNode,
      addEdge,
      removeEdge,
      nodes,
      edges,
    };

    const result = applyOp(proposed.op, storeActions);

    if (result.success) {
      acceptOp(opId);
      eventBus.emit('graph.opApplied', { opType: proposed.op.op, opId });
    } else {
      markOpApplyError(opId, result.reason);
    }
  }, [pendingOps, nodes, edges, addNode, updateNode, removeNode, addEdge, removeEdge, acceptOp, markOpApplyError]);

  /**
   * Accept all pending ops in order.
   */
  const handleAcceptAll = useCallback(() => {
    for (const proposed of pendingOps) {
      if (proposed.status === 'pending') {
        handleAcceptOp(proposed.id);
      }
    }
  }, [pendingOps, handleAcceptOp]);

  /**
   * Reject a pending op (does not touch the graph).
   */
  const handleRejectOp = useCallback((opId: string) => {
    rejectOp(opId);
  }, [rejectOp]);

  /**
   * Reject all remaining pending ops.
   */
  const handleRejectAll = useCallback(() => {
    for (const proposed of pendingOps) {
      if (proposed.status === 'pending') {
        rejectOp(proposed.id);
      }
    }
  }, [pendingOps, rejectOp]);

  return {
    sendMessage,
    handleAcceptOp,
    handleAcceptAll,
    handleRejectOp,
    handleRejectAll,
    clearPendingOps,
    chatStreaming,
    pendingOps,
  };
}
