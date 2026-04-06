---
name: Project test patterns
description: vitest config, path aliases, key interface shapes, and validator patterns for this project
type: project
---

## Path aliases (vitest.config.ts)
- `@/` → `src/`
- `@shared` → `shared-schemas/`
- `@config` → `config/`

## Test directory layout
- Tests live in `tests/` mirroring `src/` structure
- `tests/entities/`, `tests/engine/`, `tests/core/`, `tests/components/` (created on demand)
- Import from shared-schemas with relative path OR `@shared` alias

## ValidationContext shape (src/engine/validation/types.ts)
```ts
interface ValidationContext {
  nodes: Array<{ id: string; entityType: string; data: Record<string, unknown> }>;
  edges: Array<{ id: string; from: string; to: string; condition?: Record<string, unknown> }>;
  allIds: ReadonlySet<string>;
}
```
Semantic check validators (factionSemanticCheck, locationSemanticCheck) use `.run(context)` on this interface.
They are NOT simple functions — they are ValidationCheck objects with `.id`, `.displayName`, `.scope`, `.run`.

## GraphNode shape (src/types/nodeTypes.ts)
```ts
interface GraphNode {
  id: string; entityType: string; layer: string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
  locked: boolean;
  source: 'user' | 'llm' | 'wizard' | 'import';
  imageId?: string;
}
```

## autoLayout (src/components/canvas/autoLayout.ts)
- Uses dagre, NODE_WIDTH=260, NODE_HEIGHT=120
- Does NOT mutate input arrays (spreads node objects)
- Default direction 'TB'; supports 'LR'
- Empty input → returns [] immediately (no dagre call)

## Faction entity IDs use `fac_` prefix (NOT `faction_`)
- Schema: `z.string().startsWith('fac_')`
- Location IDs use `loc_` prefix

## Common test factory pattern
```ts
function makeNode(id: string, entityType = 'npc'): GraphNode {
  return { id, entityType, layer: 'default', position: { x: 0, y: 0 },
           data: { id }, locked: false, source: 'user' };
}
function makeEdge(from: string, to: string): GraphEdge {
  return { id: `${from}->${to}`, from, to };
}
```
