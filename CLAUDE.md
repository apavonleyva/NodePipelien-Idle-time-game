# CLAUDE.md — Idle Creator Node Mode Interactive

## Project Overview
Node-based visual editor that collaborates with local LLMs to author Idle-Game adventures.
Users provide an initial prompt; the LLM proposes 3 alternatives at each step; users pick/regenerate/edit.
Exports directly to the Idle Game's `adventureData/` folder for use in Data Editor + UI Editor.

## Technology Stack
- React 19 with TypeScript (strict mode)
- Vite 7 for build/dev
- Tailwind CSS v4 (utility-first, mobile-first)
- Zustand 5 for state management (slices pattern)
- React Flow (xyflow) v12 for node canvas
- Zod v4 for schema validation (single source of truth — types derived via z.infer)
- Vitest 4 for testing
- No backend — dev-server middleware via Vite plugins for LLM proxy + disk I/O

## Architecture Rules (MUST FOLLOW)

### Registry-Driven Extensibility
Every pluggable concept (entity types, LLM providers, validators, workflows) lives in a Registry.
Adding a new one = adding one descriptor file. No switch statements, no scattered enum updates.

### Entity Vertical Slices
Each entity type lives under `src/entities/<type>/` with co-located schema, entity descriptor,
defaults, serializer, validators, and tests. The engine has ZERO hard-coded entity references.

### Port Interfaces (Dependency Inversion)
Side effects are abstracted behind typed port interfaces in `src/core/ports/`:
LLMPort, VisionPort, ImagenPort, StoragePort, ClockPort.
The UI and engine depend only on port interfaces, never on concrete implementations.

### Event Bus for Cross-Cutting Concerns
`src/core/eventBus.ts` — subsystems observe events without importing each other.

### Four Validation Boundaries
Every piece of data passes through at least one of:
LLM output → User input → Store mutation → Export.
No mutation path skips all four.

### Zod as Single Source of Truth
`shared-schemas/` defines Zod schemas. TypeScript types are derived via `z.infer<>`.
Schemas use `.strict()` to reject unknown fields. No `any`, no type assertions.

### Entity ID Prefixes (shared with Idle Game)
| Entity | Prefix | Entity | Prefix |
|--------|--------|--------|--------|
| effect | `ef_` | faction | `fac_` |
| skill | `skill_` | location | `loc_` |
| item | `item_` | narrativeGraph | `ng_` |
| npc | `npc_` | narrativeBeat | `node_` |
| quest | `quest_` | dialogLine | `dl_` |
| worldBible | `wb_` | image | `img_` |

## Code Style
- Strict TypeScript: no `any`, no type assertions unless unavoidable (with comment)
- Functional components with hooks (no class components)
- Named exports (no default exports except lazy-loaded pages)
- Tailwind utility classes; theme tokens via CSS custom properties
- File names: PascalCase for components/pages, camelCase for everything else
- Path aliases: `@/` → `src/`, `@shared/` → `shared-schemas/`, `@config/` → `config/`

## Testing
- Tests in `tests/` directory mirroring `src/` structure
- Engine logic and validators MUST have unit tests
- Run: `npm test` (Vitest)

## Key Commands
- `npm run dev` — Start dev server
- `npm run build` — Production build (tsc + vite)
- `npm test` — Run tests
- `npm run lint` — Lint check
