/**
 * chatPrompts — prompt-builder functions for chat-mode and quest generation.
 */

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

/**
 * Build the full prompt string for a chat-mode turn.
 * Injects the current graph context and conversation history.
 */
export function buildChatPrompt(graphContext: string, history: ChatMessage[]): string {
  const historyStr =
    history.length > 0
      ? history.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n')
      : '(no prior conversation)'

  return `You are a collaborative game-world editor.

Current graph context:
${graphContext}

Conversation history:
${historyStr}

Respond with graph operations in JSON.`
}

/**
 * Build a quest-generation prompt.
 * Includes npcName if provided so the quest is contextualized to the NPC.
 */
export function buildQuestPrompt(options: {
  npcName?: string
  questType?: string
  worldName?: string
}): string {
  const parts: string[] = ['Generate a quest']
  if (options.worldName) parts.push(`set in "${options.worldName}"`)
  if (options.npcName) parts.push(`given by NPC "${options.npcName}"`)
  if (options.questType) parts.push(`of type "${options.questType}"`)
  parts.push('with objectives and rewards in JSON.')
  return parts.join(' ')
}
