/**
 * Bootstrap — registers all entity types, layers, and validators at startup.
 * Called once from main.tsx before React renders.
 */

import { entityTypeRegistry, layerRegistry, promptTemplateRegistry } from '@/registries';
import { validatorRegistry } from '@/engine/validation/index';

// ─── Entity Types ────────────────────────────────────────────────────────────
import { worldBibleDescriptor } from '@/entities/worldBible/worldBible.entity';
import { factionDescriptor } from '@/entities/faction/faction.entity';
import { locationDescriptor } from '@/entities/location/location.entity';
import { imageDescriptor } from '@/entities/image/image.entity';
import { npcDescriptor } from '@/entities/npc/npc.entity';
import { narrativeBeatDescriptor } from '@/entities/narrativeBeat/narrativeBeat.entity';
import { questDescriptor } from '@/entities/quest/quest.entity';

entityTypeRegistry.register('worldBible', worldBibleDescriptor);
entityTypeRegistry.register('faction', factionDescriptor);
entityTypeRegistry.register('location', locationDescriptor);
entityTypeRegistry.register('image', imageDescriptor);
entityTypeRegistry.register('npc', npcDescriptor);
entityTypeRegistry.register('narrativeBeat', narrativeBeatDescriptor);
entityTypeRegistry.register('quest', questDescriptor);

// ─── Layers ──────────────────────────────────────────────────────────────────
layerRegistry.register('world', {
  id: 'world',
  displayName: 'World',
  color: '#6366f1',
  allowedEntityTypes: ['worldBible', 'faction', 'location', 'image'],
  sortOrder: 0,
});

layerRegistry.register('npc', {
  id: 'npc',
  displayName: 'NPCs',
  color: '#10b981',
  allowedEntityTypes: ['npc', 'image'],
  sortOrder: 1,
});

layerRegistry.register('narrative', {
  id: 'narrative',
  displayName: 'Narrative',
  color: '#f59e0b',
  allowedEntityTypes: ['narrativeBeat'],
  sortOrder: 2,
});

layerRegistry.register('quest', {
  id: 'quest',
  displayName: 'Quests',
  color: '#ef4444',
  allowedEntityTypes: ['quest'],
  sortOrder: 3,
});

// ─── Validation Checks ──────────────────────────────────────────────────────
import { schemaCheck } from '@/engine/validation/checks/schema.check';
import { idCheck } from '@/engine/validation/checks/id.check';
import { referenceCheck } from '@/engine/validation/checks/reference.check';
import { factionSemanticCheck } from '@/entities/faction/faction.validators';
import { locationSemanticCheck } from '@/entities/location/location.validators';
import { npcSemanticCheck } from '@/entities/npc/npc.validators';
import { narrativeBeatSemanticCheck } from '@/entities/narrativeBeat/narrativeBeat.validators';
import { questSemanticCheck } from '@/entities/quest/quest.validators';

validatorRegistry.register('schema', schemaCheck);
validatorRegistry.register('id', idCheck);
validatorRegistry.register('reference', referenceCheck);
validatorRegistry.register('faction-semantic', factionSemanticCheck);
validatorRegistry.register('location-semantic', locationSemanticCheck);
validatorRegistry.register('npc-semantic', npcSemanticCheck);
validatorRegistry.register('narrativeBeat-semantic', narrativeBeatSemanticCheck);
validatorRegistry.register('quest-semantic', questSemanticCheck);

// ─── Prompt Templates ──────────────────────────────────────────────────────
import { worldBiblePrompt } from '@/llm/promptTemplates/worldBible';
import { factionPrompt } from '@/llm/promptTemplates/faction';
import { locationPrompt } from '@/llm/promptTemplates/location';
import { visionEntityPrompt } from '@/llm/promptTemplates/visionEntity';
import { visionContextPrompt } from '@/llm/promptTemplates/visionContext';
import { imageToStoryPrompt } from '@/llm/promptTemplates/imageToStory';
import { npcPrompt } from '@/llm/promptTemplates/npc';
import { narrativeBeatPrompt } from '@/llm/promptTemplates/narrativeBeat';
import { questPrompt } from '@/llm/promptTemplates/quest';

promptTemplateRegistry.register('worldBible', worldBiblePrompt);
promptTemplateRegistry.register('faction', factionPrompt);
promptTemplateRegistry.register('location', locationPrompt);
promptTemplateRegistry.register('visionEntity', visionEntityPrompt);
promptTemplateRegistry.register('visionContext', visionContextPrompt);
promptTemplateRegistry.register('imageToStory', imageToStoryPrompt);
promptTemplateRegistry.register('npc', npcPrompt);
promptTemplateRegistry.register('narrativeBeat', narrativeBeatPrompt);
promptTemplateRegistry.register('quest', questPrompt);

export function bootstrapComplete(): boolean {
  console.log(
    `[Bootstrap] Registered ${entityTypeRegistry.size} entity types, ` +
    `${layerRegistry.size} layers, ${validatorRegistry.size} validators.`,
  );
  return true;
}
