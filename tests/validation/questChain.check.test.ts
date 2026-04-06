import { describe, it, expect } from 'vitest'
import { checkQuestChain } from '@/engine/validation/questChain.check'
import type { QuestRef } from '@/engine/validation/questChain.check'

// ─── Clean chain ──────────────────────────────────────────────────────────────

describe('checkQuestChain — clean chain', () => {
  it('returns no issues for a linear chain with all prereqs satisfied', () => {
    const quests: QuestRef[] = [
      { id: 'quest_intro',  prerequisites: [],              nextQuests: ['quest_step2'] },
      { id: 'quest_step2',  prerequisites: ['quest_intro'], nextQuests: ['quest_finale'] },
      { id: 'quest_finale', prerequisites: ['quest_step2'], nextQuests: [] },
    ]
    expect(checkQuestChain(quests)).toHaveLength(0)
  })

  it('returns no issues for quests with no links at all', () => {
    const quests: QuestRef[] = [
      { id: 'quest_a', prerequisites: [], nextQuests: [] },
      { id: 'quest_b', prerequisites: [], nextQuests: [] },
    ]
    expect(checkQuestChain(quests)).toHaveLength(0)
  })
})

// ─── Missing prerequisite ─────────────────────────────────────────────────────

describe('checkQuestChain — missing prerequisite', () => {
  it('detects a prerequisite quest that does not exist', () => {
    const quests: QuestRef[] = [
      { id: 'quest_second', prerequisites: ['quest_ghost'], nextQuests: [] },
    ]
    const issues = checkQuestChain(quests)
    expect(issues.some(i => i.severity === 'error' && i.questId === 'quest_second')).toBe(true)
  })

  it('error message names the missing prerequisite', () => {
    const quests: QuestRef[] = [
      { id: 'quest_x', prerequisites: ['quest_missing'], nextQuests: [] },
    ]
    const issues = checkQuestChain(quests)
    expect(issues[0].message).toContain('quest_missing')
  })

  it('reports multiple missing prereqs independently', () => {
    const quests: QuestRef[] = [
      { id: 'quest_x', prerequisites: ['quest_a', 'quest_b'], nextQuests: [] },
    ]
    const issues = checkQuestChain(quests)
    expect(issues.length).toBeGreaterThanOrEqual(2)
  })
})

// ─── Cycle detection ──────────────────────────────────────────────────────────

describe('checkQuestChain — cycle detection', () => {
  it('detects a direct cycle (A → B → A)', () => {
    const quests: QuestRef[] = [
      { id: 'quest_a', prerequisites: [], nextQuests: ['quest_b'] },
      { id: 'quest_b', prerequisites: [], nextQuests: ['quest_a'] },
    ]
    const issues = checkQuestChain(quests)
    expect(issues.some(i => i.severity === 'error')).toBe(true)
  })

  it('detects a longer cycle (A → B → C → A)', () => {
    const quests: QuestRef[] = [
      { id: 'quest_a', prerequisites: [], nextQuests: ['quest_b'] },
      { id: 'quest_b', prerequisites: [], nextQuests: ['quest_c'] },
      { id: 'quest_c', prerequisites: [], nextQuests: ['quest_a'] },
    ]
    const issues = checkQuestChain(quests)
    expect(issues.some(i => i.severity === 'error')).toBe(true)
  })

  it('does not false-positive on a diamond DAG (A→B, A→C, B→D, C→D)', () => {
    const quests: QuestRef[] = [
      { id: 'quest_a', prerequisites: [], nextQuests: ['quest_b', 'quest_c'] },
      { id: 'quest_b', prerequisites: [], nextQuests: ['quest_d'] },
      { id: 'quest_c', prerequisites: [], nextQuests: ['quest_d'] },
      { id: 'quest_d', prerequisites: [], nextQuests: [] },
    ]
    const cyclicIssues = checkQuestChain(quests).filter(i => i.message.includes('cycle'))
    expect(cyclicIssues).toHaveLength(0)
  })
})
