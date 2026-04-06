import { describe, it, expect } from 'vitest'
import { buildChatPrompt, buildQuestPrompt } from '@/llm/chatPrompts'
import type { ChatMessage } from '@/llm/chatPrompts'

// ─── buildChatPrompt ──────────────────────────────────────────────────────────

describe('buildChatPrompt', () => {
  it('returns a non-empty string', () => {
    const result = buildChatPrompt('graph context here', [])
    expect(result.length).toBeGreaterThan(0)
  })

  it('includes the graph context string', () => {
    const context = 'Graph has 2 node(s):\n  - n1 (type: faction)'
    const result = buildChatPrompt(context, [])
    expect(result).toContain(context)
  })

  it('includes user message from history', () => {
    const history: ChatMessage[] = [{ role: 'user', content: 'Add a dragon NPC' }]
    const result = buildChatPrompt('empty graph', history)
    expect(result).toContain('Add a dragon NPC')
  })

  it('includes assistant message from history', () => {
    const history: ChatMessage[] = [
      { role: 'user',      content: 'Add a faction' },
      { role: 'assistant', content: 'I propose addNode op' },
    ]
    const result = buildChatPrompt('ctx', history)
    expect(result).toContain('I propose addNode op')
  })

  it('works with an empty conversation history', () => {
    const result = buildChatPrompt('some context', [])
    expect(result).toContain('some context')
  })
})

// ─── buildQuestPrompt ─────────────────────────────────────────────────────────

describe('buildQuestPrompt', () => {
  it('returns a string containing "quest"', () => {
    const result = buildQuestPrompt({})
    expect(result.toLowerCase()).toContain('quest')
  })

  it('includes npcName in the prompt when provided', () => {
    const result = buildQuestPrompt({ npcName: 'Elder Morath' })
    expect(result).toContain('Elder Morath')
  })

  it('does NOT include npcName mention when not provided', () => {
    const result = buildQuestPrompt({})
    expect(result).not.toContain('NPC')
  })

  it('includes questType when provided', () => {
    const result = buildQuestPrompt({ questType: 'gather' })
    expect(result).toContain('gather')
  })

  it('includes worldName when provided', () => {
    const result = buildQuestPrompt({ worldName: 'The Ember Wastes' })
    expect(result).toContain('The Ember Wastes')
  })

  it('combines all options when all are provided', () => {
    const result = buildQuestPrompt({
      npcName: 'Elder Morath',
      questType: 'fetch',
      worldName: 'Ash Plains',
    })
    expect(result).toContain('Elder Morath')
    expect(result).toContain('fetch')
    expect(result).toContain('Ash Plains')
  })
})
