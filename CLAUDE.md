# Pipeline Idle RPG

## Architecture

This project uses a **Pipeline Node System** to generate game worlds procedurally, then runs them as an idle RPG.

### Pipeline System (`src/pipeline/`)
- **PipelineNode** — Abstract base class for all generation nodes
- **PipelineRunner** — Executes the node graph in dependency order with parallel support
- **PipelineContext** — Shared mutable context that nodes read/write
- **PipelineCache** — Caches node results in localStorage to avoid re-running

### Node Dependency Graph
```
WorldConcept
  ├─ Stats ── Effects ── Skills
  ├─ Factions ── Biomes ── NPCs ── Quests
  │                │                 └─ Narrative
  │                ├─ Dungeons
  │                └─ SpritePrompts
  └─ Items ── Buildings
                └─ Config
```

### Game Engine (`src/engine/`)
- **GameEngine** — Core tick loop (1s intervals)
- **RegistryManager** — Central registry loaded from pipeline output
- **EffectResolver** — Stat calculation: base → flat → percent → multiplier
- **RequirementsChecker** — Universal prerequisite validation
- **SaveManager** — localStorage persistence

### Types (`src/types/`)
- **common.ts** — Requirements, Rewards (universal patterns)
- **game.ts** — All entity definitions
- **state.ts** — PlayerState, WorldState
- **pipeline.ts** — Pipeline-specific types

### Store (`src/store/`)
- Zustand store combining pipeline state + game state

### Conventions
- Entity ID prefixes: stat_, ef_, fac_, bi_, skill_, item_, npc_, quest_, dun_, bu_, ng_
- Path alias: `@/` → `src/`
- Strict TypeScript, no `any`
- Functional React components only

### Tech Stack
- React 19, TypeScript, Vite 6, Tailwind CSS 3, Zustand 5

### Commands
- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run typecheck` — Type check only
