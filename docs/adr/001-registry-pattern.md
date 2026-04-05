# ADR-001: Registry Pattern for Extensibility

## Status
Accepted

## Context
The editor must support many entity types (WorldBible, NPC, Faction, Quest, NarrativeBeat, DialogLine, Image, etc.), each with its own schema, UI component, validator, serializer, and prompt templates. Without a structure, adding a new entity type requires editing 10+ scattered files — a maintenance burden and a source of bugs.

## Decision
Every pluggable concept uses a typed `Registry<K, V>` map. Entity types are self-contained vertical slices under `src/entities/<type>/` with a descriptor object registered at startup. The core engine has zero hard-coded entity references — it only knows about `EntityTypeDescriptor`.

## Consequences
- **Adding a new entity type** = 1 new folder with ~8 co-located files.
- **Removing an entity type** = deleting its folder.
- **CI enforces completeness** — every registered entity must have schema, defaults, node, inspector, serializer, and validator.
- Trade-off: slightly more indirection to follow compared to direct imports. Mitigated by consistent naming conventions and the descriptor interface acting as documentation.
