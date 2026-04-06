export { PipelineNode } from './PipelineNode'
export { PipelineRunner } from './PipelineRunner'
export { PipelineCache } from './PipelineCache'
export { createEmptyContext, mergeContextUpdate, snapshotContext, restoreContext } from './PipelineContext'
export * from './nodes'

import { PipelineRunner } from './PipelineRunner'
import {
  WorldConceptNode,
  StatsNode,
  EffectsNode,
  FactionsNode,
  BiomesNode,
  SkillsNode,
  ItemsNode,
  NpcsNode,
  QuestsNode,
  DungeonsNode,
  BuildingsNode,
  NarrativeNode,
  SpritePromptNode,
  ConfigNode,
} from './nodes'

/**
 * Creates the default pipeline with all generation nodes wired up.
 *
 * Dependency graph:
 *
 * WorldConcept
 *   ├─ Stats ─── Effects ─── Skills
 *   ├─ Factions ─── Biomes ─── NPCs ─── Quests
 *   │                 │                    │
 *   │                 ├─ Dungeons          └─ Narrative
 *   │                 │
 *   │                 └─ SpritePrompts
 *   └─ Items
 *       └─ Buildings
 *           └─ Config
 */
export function createDefaultPipeline(): PipelineRunner {
  const runner = new PipelineRunner()

  runner.addNode(new WorldConceptNode())
  runner.addNode(new StatsNode())
  runner.addNode(new EffectsNode())
  runner.addNode(new FactionsNode())
  runner.addNode(new SkillsNode())
  runner.addNode(new ItemsNode())
  runner.addNode(new BiomesNode())
  runner.addNode(new NpcsNode())
  runner.addNode(new QuestsNode())
  runner.addNode(new DungeonsNode())
  runner.addNode(new BuildingsNode())
  runner.addNode(new NarrativeNode())
  runner.addNode(new SpritePromptNode())
  runner.addNode(new ConfigNode())

  return runner
}
