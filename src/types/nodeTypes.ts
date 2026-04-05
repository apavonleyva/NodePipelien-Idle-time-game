/**
 * Graph node and edge types for React Flow canvas.
 */

/** A node in our graph, wrapping any entity type. */
export interface GraphNode {
  id: string;
  entityType: string;
  layer: string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
  locked: boolean;
  /** Source attribution: 'user' | 'llm' | 'wizard' | 'import' */
  source: 'user' | 'llm' | 'wizard' | 'import';
  /** Attached image ID, if any. */
  imageId?: string;
}

/** An edge in our graph, connecting two nodes. */
export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  /** Condition requirements to traverse this edge. */
  condition?: Record<string, unknown>;
}

/** The complete graph state for one adventure. */
export interface GraphState {
  nodes: GraphNode[];
  edges: GraphEdge[];
}
