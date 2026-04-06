/**
 * Narrative Graph Reachability Check
 *
 * Validates the NarrativeBeat sub-graph by:
 * 1. Finding the start node (beat with no incoming narrative edges).
 * 2. BFS from start → flags any beat that is not reachable.
 * 3. Flags non-resolution beats that have no outgoing edges (dead ends).
 */

import type { ValidationCheck, ValidationIssue } from '../types';

export const narrativeGraphCheck: ValidationCheck = {
  id: 'narrativeGraph',
  name: 'Narrative Graph Reachability',
  description:
    'Flags narrative beats unreachable from the start node and dead-end beats that are not of type "resolution".',
  scope: 'graph',

  run(context) {
    const issues: ValidationIssue[] = [];

    // Collect only narrativeBeat nodes
    const beatNodes = context.nodes.filter((n) => n.entityType === 'narrativeBeat');
    if (beatNodes.length === 0) return issues;

    const beatIds = new Set(beatNodes.map((n) => n.id));

    // Build adjacency maps from edges whose both endpoints are beats
    const outEdges = new Map<string, string[]>();
    const inEdgeCount = new Map<string, number>();

    for (const n of beatNodes) {
      outEdges.set(n.id, []);
      inEdgeCount.set(n.id, 0);
    }

    for (const edge of context.edges) {
      if (beatIds.has(edge.from) && beatIds.has(edge.to)) {
        outEdges.get(edge.from)!.push(edge.to);
        inEdgeCount.set(edge.to, (inEdgeCount.get(edge.to) ?? 0) + 1);
      }
    }

    // Identify start candidates: beats with zero incoming narrative edges
    const startCandidates = beatNodes.filter((n) => (inEdgeCount.get(n.id) ?? 0) === 0);

    if (startCandidates.length === 0) {
      // Every beat has at least one incoming edge — no clear entry point
      issues.push({
        severity: 'error',
        message:
          'Narrative graph has no entry point: every beat has at least one incoming edge. ' +
          'There may be a cycle with no start node. Add a beat with no incoming connections.',
        checkId: 'narrativeGraph',
      });
      return issues;
    }

    if (startCandidates.length > 1) {
      // Warn about ambiguous starts but continue validation from the first one
      issues.push({
        severity: 'info',
        message:
          `${startCandidates.length} narrative beats have no incoming edges (multiple potential start nodes). ` +
          `Connect all but one to another beat, or the first one (${startCandidates[0].id}) will be treated as start.`,
        checkId: 'narrativeGraph',
      });
    }

    const startId = startCandidates[0].id;

    // BFS to find all reachable beats
    const visited = new Set<string>();
    const queue: string[] = [startId];
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current)) continue;
      visited.add(current);
      for (const next of (outEdges.get(current) ?? [])) {
        if (!visited.has(next)) queue.push(next);
      }
    }

    // Flag unreachable beats
    for (const node of beatNodes) {
      if (!visited.has(node.id)) {
        const title = (node.data.title as string | undefined) ?? node.id;
        issues.push({
          nodeId: node.id,
          severity: 'warning',
          message: `Narrative beat "${title}" is unreachable from the start node. Connect it or it will never trigger.`,
          checkId: 'narrativeGraph',
        });
      }
    }

    // Flag dead-end beats (no outgoing edges unless type === 'resolution')
    for (const node of beatNodes) {
      const beatType = (node.data.type as string | undefined) ?? '';
      const outs = outEdges.get(node.id) ?? [];
      if (outs.length === 0 && beatType !== 'resolution') {
        const title = (node.data.title as string | undefined) ?? node.id;
        issues.push({
          nodeId: node.id,
          severity: 'warning',
          message:
            `Narrative beat "${title}" (type: ${beatType || 'unknown'}) has no outgoing edges. ` +
            `Only "resolution" beats may be dead ends. Add an edge or change the type to "resolution".`,
          checkId: 'narrativeGraph',
        });
      }
    }

    // Check that at least one resolution is reachable from start
    const hasReachableResolution = beatNodes.some(
      (n) => visited.has(n.id) && (n.data.type as string | undefined) === 'resolution',
    );
    if (beatNodes.length > 1 && !hasReachableResolution) {
      issues.push({
        severity: 'warning',
        message:
          'No "resolution" type beat is reachable from the start. ' +
          'The narrative has no reachable ending — add a resolution beat.',
        checkId: 'narrativeGraph',
      });
    }

    return issues;
  },
};
