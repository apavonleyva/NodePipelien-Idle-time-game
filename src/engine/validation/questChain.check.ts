/**
 * questChain.check — validates quest prerequisite chains.
 *
 * Checks:
 *  1. All prerequisite quest IDs actually exist in the set (missing prereq = error)
 *  2. No cycles via nextQuests links (cycle = error)
 */

export interface QuestRef {
  id: string
  /** Quest IDs that must be completed before this quest unlocks */
  prerequisites: string[]
  /** Quest IDs unlocked after completing this quest */
  nextQuests?: string[]
}

export interface QuestChainIssue {
  severity: 'error' | 'warning'
  message: string
  questId?: string
}

/** Run all quest-chain checks. Returns [] on a clean chain. */
export function checkQuestChain(quests: QuestRef[]): QuestChainIssue[] {
  const issues: QuestChainIssue[] = []
  const questIds = new Set(quests.map(q => q.id))

  // ── Check 1: missing prerequisites ───────────────────────────────────────
  for (const quest of quests) {
    for (const prereq of quest.prerequisites) {
      if (!questIds.has(prereq)) {
        issues.push({
          severity: 'error',
          message: `Quest "${quest.id}" requires "${prereq}" which does not exist`,
          questId: quest.id,
        })
      }
    }
  }

  // ── Check 2: cycles via nextQuests (DFS with in-stack detection) ──────────
  const visited = new Set<string>()
  const inStack = new Set<string>()
  let cycleFound = false

  function dfs(id: string): boolean {
    if (inStack.has(id)) return true
    if (visited.has(id)) return false
    visited.add(id)
    inStack.add(id)
    const quest = quests.find(q => q.id === id)
    if (quest) {
      for (const nextId of quest.nextQuests ?? []) {
        if (dfs(nextId)) return true
      }
    }
    inStack.delete(id)
    return false
  }

  for (const quest of quests) {
    if (!visited.has(quest.id)) {
      if (dfs(quest.id)) {
        cycleFound = true
        issues.push({
          severity: 'error',
          message: `Quest chain contains a cycle involving "${quest.id}"`,
          questId: quest.id,
        })
        break
      }
    }
  }

  void cycleFound  // suppress unused-variable warning
  return issues
}
