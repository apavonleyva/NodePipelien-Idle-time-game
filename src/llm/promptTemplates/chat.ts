/**
 * Chat prompt template — builds the full system + user prompt for a chat turn.
 *
 * Embeds:
 *   - The GraphOp vocabulary schema (so the LLM knows what it can propose)
 *   - The current graph context string (so the LLM knows what already exists)
 *   - The conversation history (so the LLM has continuity)
 *   - The user's current message
 */

import type { ChatMessage } from '@/store/chatSlice';

export interface ChatPromptContext {
  /** Serialized graph state from contextSummarizer. */
  graphContext: string;
  /** Recent conversation turns (excluding the current user message). */
  history: ChatMessage[];
  /** The user's current message. */
  userMessage: string;
}

/** System prompt explaining the LLM's role and the ops vocabulary. */
const SYSTEM_PROMPT = `You are a collaborative story-design assistant for an idle RPG adventure creator.
You help the user build and refine an adventure graph made up of entities like NPCs, factions, locations, narrative beats, and quests.

When the user asks you to make changes, you must respond with a JSON object of this exact shape:
{
  "ops": [ ...list of graph operations... ],
  "explanation": "Plain-English summary of what you are doing and why."
}

## Available graph operations

### addNode — create a new entity node
{ "op": "addNode", "entityType": "<type>", "layer": "<layer>", "data": { ...entity fields... } }
Supported entityType values: worldBible, faction, location, npc, narrativeBeat, quest
Matching layers:          world,      world,   world,    npc,  narrative,     quest

### updateNode — modify an existing node's data fields
{ "op": "updateNode", "id": "<existing-node-id>", "dataPatch": { ...fields to merge... } }

### deleteNode — remove a node (also removes its edges)
{ "op": "deleteNode", "id": "<existing-node-id>" }

### addEdge — connect two existing nodes
{ "op": "addEdge", "from": "<source-node-id>", "to": "<target-node-id>", "label": "<optional relationship description>" }

### deleteEdge — remove a connection
{ "op": "deleteEdge", "id": "<existing-edge-id>" }

## Rules
- ONLY reference node IDs that exist in the current graph (shown below). Do not invent IDs.
- You may propose multiple ops per turn. They will be shown to the user for individual accept/reject.
- If the user's request cannot be fulfilled with these ops, explain why in the explanation field and return an empty ops array.
- If the graph is empty and the user asks to modify something, suggest creating it first.
- Return ONLY the JSON object. No markdown fences, no commentary outside the JSON.`;

/**
 * Format conversation history as a compact multi-turn block.
 */
function formatHistory(history: ChatMessage[]): string {
  if (history.length === 0) return '';

  const turns = history
    .slice(-10) // keep last 10 turns to cap context size
    .map((msg) => {
      const role = msg.role === 'user' ? 'User' : 'Assistant';
      return `${role}: ${msg.content}`;
    })
    .join('\n');

  return `\n## Recent conversation\n${turns}\n`;
}

/**
 * Build the full prompt for a chat turn.
 * Returns both a systemPrompt and a userPrompt for providers that support separate system prompts.
 * Falls back to a combined single prompt for providers that don't.
 */
export function buildChatPrompt(ctx: ChatPromptContext): {
  systemPrompt: string;
  userPrompt: string;
  combinedPrompt: string;
} {
  const historyBlock = formatHistory(ctx.history);

  const userPrompt = [
    `## Current adventure graph\n${ctx.graphContext}`,
    historyBlock,
    `## User request\n${ctx.userMessage}`,
  ]
    .filter(Boolean)
    .join('\n');

  const combinedPrompt = [SYSTEM_PROMPT, '', userPrompt].join('\n');

  return { systemPrompt: SYSTEM_PROMPT, userPrompt, combinedPrompt };
}
