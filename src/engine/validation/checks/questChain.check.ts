/**
 * Quest Chain Integrity Check
 *
 * Graph-level validation for quest prerequisite chains:
 * 1. Flags quests whose requirements.questsCompleted list references a quest
 *    ID that does not exist in the graph.
 * 2. Detects cycles in the prerequisite chain (quest A requires B requires A).
 * 3. Warns when a quest has no NPC giver — no incoming edge from an NPC node
 *    and no npcGiverId field set.
 */

import type { ValidationCheck, ValidationIssue } from '../types';

export const questChainCheck: ValidationCheck = {
  id: 'quest-chain',
  name: 'Quest Chain Integrity',
  description:
    'Detects missing prerequisite quest IDs, prerequisite cycles, and quests with no NPC giver.',
  scope: 'graph',

  run(context) {
    const issues: ValidationIssue[] = [];

    const questNodes = context.nodes.filter((n) => n.entityType === 'quest');
    if (questNodes.length === 0) return issues;

    const questIds = new Set(questNodes.map((n) => n.id));

    // Build prereq map: questId → string[] of required quest IDs
    const prereqMap = new Map<string, string[]>();
    for (const node of questNodes) {
      const reqs = node.data.requirements as Record<string, unknown> | undefined;
      const completed = (reqs?.questsCompleted as string[] | undefined) ?? [];
      prereqMap.set(node.id, completed);

      // ── Check 1: missing prerequisite IDs ────────────────────────────────
      for (const reqId of completed) {
        if (!questIds.has(reqId)) {
          issues.push({
            nodeId: node.id,
            severity: 'error',
            message: `Prerequisite quest "${reqId}" does not exist in the graph.`,
            checkId: 'quest-chain',
          });
        }
      }
    }

    // ── Check 2: prerequisite cycle detection (DFS colouring) ─────────────
    const WHITE = 0, GRAY = 1, BLACK = 2;
    const colour = new Map<string, 0 | 1 | 2>();
    for (const id of questIds) colour.set(id, WHITE);

    function dfs(nodeId: string, path: string[]): void {
      colour.set(nodeId, GRAY);
      for (const prereqId of prereqMap.get(nodeId) ?? []) {
        if (!questIds.has(prereqId)) continue; // already reported above
        const c = colour.get(prereqId);
        if (c === GRAY) {
          // Back-edge → cycle
          const cycleStart = path.indexOf(prereqId);
          const cycle = [...path.slice(cycleStart), prereqId].join(' → ');
          issues.push({
            nodeId,
            severity: 'error',
            message: `Quest prerequisite cycle detected: ${cycle}`,
            checkId: 'quest-chain',
          });
        } else if (c === WHITE) {
          dfs(prereqId, [...path, prereqId]);
        }
      }
      colour.set(nodeId, BLACK);
    }

    for (const id of questIds) {
      if ((colour.get(id) ?? WHITE) === WHITE) {
        dfs(id, [id]);
      }
    }

    // ── Check 3: quests with no NPC giver ────────────────────────────────
    const npcIds = new Set(
      context.nodes.filter((n) => n.entityType === 'npc').map((n) => n.id),
    );

    // Collect quest IDs that have at least one incoming edge from an NPC node
    const questsWithNpcEdge = new Set<string>();
    for (const edge of context.edges) {
      if (npcIds.has(edge.from) && questIds.has(edge.to)) {
        questsWithNpcEdge.add(edge.to);
      }
    }

    for (const node of questNodes) {
      const npcGiverId = (node.data.npcGiverId as string | undefined) ?? '';
      const hasGiver = questsWithNpcEdge.has(node.id) || npcGiverId.length > 0;
      if (!hasGiver) {
        issues.push({
          nodeId: node.id,
          severity: 'warning',
          message:
            'Quest has no NPC giver. Connect an NPC node with an edge or set npcGiverId in the Inspector.',
          checkId: 'quest-chain',
        });
      }
    }

    return issues;
  },
};
