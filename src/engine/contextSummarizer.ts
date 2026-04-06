/**
 * contextSummarizer — builds a compact text summary of the current graph state
 * that can be injected into LLM prompts as context.
 */

import type { GraphState } from './ops/graphOps'

/**
 * Returns a human-readable string describing the graph.
 * Used as context in chat-mode LLM prompts.
 */
export function buildGraphContextString(state: GraphState): string {
  if (state.nodes.length === 0) {
    return 'The graph is empty. No nodes have been added yet.'
  }

  const nodeLines = state.nodes.map(n => `  - ${n.id} (type: ${n.type})`).join('\n')

  const edgeSection =
    state.edges.length > 0
      ? `\nEdges (${state.edges.length}):\n` +
        state.edges.map(e => `  - ${e.source} → ${e.target}`).join('\n')
      : ''

  return `Graph has ${state.nodes.length} node(s):\n${nodeLines}${edgeSection}`
}
