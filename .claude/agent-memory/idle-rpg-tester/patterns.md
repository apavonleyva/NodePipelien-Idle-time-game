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

## LLM pipeline tests (tests/llm/)

### LLMPort mock pattern
Build typed mocks with explicit generic signatures so TypeScript doesn't widen to `unknown`:
```ts
function makeSequenceProvider(responses: string[]): LLMPort {
  let index = 0;
  return {
    id: 'mock-seq', name: 'Mock', 
    healthCheck: vi.fn<() => Promise<boolean>>().mockResolvedValue(true),
    listModels: vi.fn<() => Promise<string[]>>().mockResolvedValue([]),
    generate: vi.fn<(r: LLMRequest) => Promise<LLMResponse>>().mockImplementation(
      async (): Promise<LLMResponse> => {
        const text = responses[Math.min(index, responses.length - 1)];
        index++;
        return { text, model: 'test-model' };
      },
    ),
  };
}
```

### WorldBible minimal valid fixture
```ts
const VALID_WORLD_BIBLE: WorldBible = {
  id: 'wb_test', title: 'Test World',
  premise: 'A world created specifically for testing the validation pipeline.',
  themes: ['testing'], tone: 'Systematic and thorough.',
  setting: { timePeriod: 'Modern', geography: 'A vast testing landscape.' },
};
```

### Sanitizer behavior (schemaValidators.ts)
- Strips HTML tags with `/<[^>]*>/g` — tag content (inner text) SURVIVES
- `<script>alert(1)</script>Modern` → `alert(1)Modern` (not `Modern`)
- `<b>Modern</b>` → `Modern` (inner text kept)
- Also normalizes whitespace and trims

### repairPassMaxRetries = 2 (from appConfig)
Total attempts when all fail = maxRetries + 1 = 3. Tests that rely on attempt counts
must pass explicit `maxRetries` to be independent of the config default.

### generateOptions temperature variation
Injects temperature offsets per option even when BASE_REQUEST has no temperature set.
Tests should not assert on the temperature value passed to providers.
