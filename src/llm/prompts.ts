/**
 * LLM prompt templates for each pipeline node.
 *
 * Each function returns { system, prompt } that gets sent to the LLM.
 * The system prompt sets context and format rules.
 * The user prompt contains the specific generation instructions.
 */

import type { PipelineContextData } from '@/types/pipeline'

const SYSTEM_BASE = `You are a game content generator for an idle RPG. You output strictly valid JSON — no markdown, no commentary, no explanation. Only output the JSON object/array requested.

ID CONVENTIONS — you MUST follow these prefixes:
- Stats: "stat_" (e.g. stat_health)
- Effects: "ef_" (e.g. ef_skill_health_boost)
- Factions: "fac_" (e.g. fac_the_order)
- Biomes: "bi_" (e.g. bi_dark_forest)
- Skills: "skill_" (e.g. skill_mining)
- Items: "item_" (e.g. item_iron_sword)
- NPCs: "npc_" (e.g. npc_elder_morath)
- Quests: "quest_" (e.g. quest_first_steps)
- Dungeons: "dun_" (e.g. dun_crypt)
- Buildings: "bu_" (e.g. bu_smithy)
- Narrative Graphs: "ng_" (e.g. ng_main_story)

Use snake_case for all IDs. Be creative but consistent.`

// ─── World Concept ───
export function worldConceptPrompt(userPrompt: string) {
  return {
    system: SYSTEM_BASE,
    prompt: `Generate a world concept for an idle RPG based on this theme: "${userPrompt || 'a unique fantasy world'}"

Output a JSON object with this exact structure:
{
  "name": "The Realm of ...",
  "theme": "short theme label",
  "description": "1-2 sentence world description",
  "setting": "The physical setting description",
  "tone": "grim|adventurous|mythic|hopeful|mysterious",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"]
}`,
  }
}

// ─── Stats ───
export function statsPrompt(ctx: PipelineContextData) {
  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}" — ${ctx.worldConcept?.description}
Theme: ${ctx.worldConcept?.theme}, Tone: ${ctx.worldConcept?.tone}

Generate 9-13 character stats for this world. Include standard RPG stats (health, attack, defense, speed, luck) plus 2-4 unique stats that fit the world theme.

Output a JSON array of stat objects:
[
  {
    "id": "stat_<snake_case>",
    "name": "Display Name",
    "description": "What this stat does",
    "baseValue": <number>,
    "category": "combat|resource|social|exploration"
  }
]

Make baseValue 100 for health, 5-15 for combat stats, 1 for multiplier stats.`,
  }
}

// ─── Effects ───
export function effectsPrompt(ctx: PipelineContextData) {
  const statIds = ctx.stats.map(s => s.id).join(', ')
  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}"
Available stats: ${statIds}

Generate 15-25 status effects for this idle RPG. Include:
- Skill passive effects (source: "skill") — permanent bonuses from training
- Equipment effects (source: "item") — bonuses from gear
- Timed buffs (source: "buff") — temporary boosts with durationSeconds
- Building effects (source: "building") — bonuses from constructed buildings
- 1 rebirth effect (source: "rebirth") — permanent bonus from new game+

Output a JSON array:
[
  {
    "id": "ef_<snake_case>",
    "name": "Display Name",
    "description": "What it does",
    "source": "skill|item|buff|pet|building|rebirth",
    "modifiers": [{"stat": "<stat_id>", "value": <number>, "type": "flat|percent|multiplier"}],
    "durationSeconds": <number or omit for permanent>,
    "displayCategory": "passive|buff|debuff"
  }
]`,
  }
}

// ─── Factions ───
export function factionsPrompt(ctx: PipelineContextData) {
  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}" — ${ctx.worldConcept?.description}
Theme: ${ctx.worldConcept?.theme}, Tone: ${ctx.worldConcept?.tone}

Generate 3-4 factions that exist in this world. Each should have a distinct philosophy, alignment, and stat bonuses. Include political tensions between them.

Output a JSON array:
[
  {
    "id": "fac_<snake_case>",
    "name": "Faction Name",
    "description": "Who they are and what they stand for",
    "alignment": "lawful|chaotic|neutral",
    "allies": ["fac_id"],
    "enemies": ["fac_id"],
    "bonuses": [{"stat": "<stat_id>", "value": <number>, "type": "flat|percent"}]
  }
]

Use stat IDs from: ${ctx.stats.map(s => s.id).join(', ')}`,
  }
}

// ─── Biomes ───
export function biomesPrompt(ctx: PipelineContextData) {
  const factionIds = ctx.factions.map(f => `${f.id} (${f.name})`).join(', ')
  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}" — ${ctx.worldConcept?.description}
Factions: ${factionIds}

Generate 5-7 locations/biomes for this world. Order them by progression tier (1=starter, 4=endgame). Connect them in a logical travel graph. Assign faction control.

Output a JSON array:
[
  {
    "id": "bi_<snake_case>",
    "name": "Location Name",
    "description": "Evocative description of this place",
    "connectedBiomes": ["bi_id"],
    "dominantFaction": "fac_id or omit",
    "tier": 1-4,
    "requirements": {"skills": [{"skillId": "skill_combat", "level": <number>}]} or omit for tier 1
  }
]

Tier 1 biomes should have no requirements. Higher tiers should require combat skill levels.`,
  }
}

// ─── Skills ───
export function skillsPrompt(ctx: PipelineContextData) {
  const effectIds = ctx.effects.filter(e => e.source === 'skill').map(e => e.id).join(', ')
  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}" — ${ctx.worldConcept?.theme}

Generate 8-10 trainable skills for this idle RPG. Include gathering skills, crafting skills, combat, and social/exploration skills.

Available skill passive effects to assign: ${effectIds}

Output a JSON array:
[
  {
    "id": "skill_<snake_case>",
    "name": "Skill Name",
    "description": "What training this skill involves",
    "xpCurve": {"baseXp": 40-80, "exponent": 1.25-1.45},
    "passiveEffects": ["ef_id"] or [],
    "category": "gathering|crafting|combat|social",
    "milestones": [
      {"level": 5, "label": "Milestone Name", "rewards": {"gold": <number>}},
      {"level": 10, "label": "...", "rewards": {"gold": <number>, "flags": ["skill_id_journeyman"]}},
      {"level": 25, "label": "...", "rewards": {"gold": <number>}},
      {"level": 50, "label": "...", "rewards": {"gold": <number>}}
    ]
  }
]`,
  }
}

// ─── Items ───
export function itemsPrompt(ctx: PipelineContextData) {
  const effectIds = ctx.effects.filter(e => e.source === 'item').map(e => e.id).join(', ')
  const buffIds = ctx.effects.filter(e => e.source === 'buff').map(e => e.id).join(', ')
  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}" — ${ctx.worldConcept?.theme}
Equipment effects: ${effectIds}
Buff effects: ${buffIds}

Generate 35-50 items for this idle RPG. Include:
- 1 currency item (id: "item_gold", category: "currency")
- 8-10 materials (category: "material", stackable: true)
- 15-20 equipment pieces across tiers and slots (category: "equipment")
- 4-6 consumables that apply buff effects (category: "consumable")

Equipment slots: head, chest, legs, feet, mainHand, offHand, ring, amulet
Rarities: common, uncommon, rare, epic, legendary

Output a JSON array:
[
  {
    "id": "item_<snake_case>",
    "name": "Item Name",
    "description": "Short description",
    "rarity": "common|uncommon|rare|epic|legendary",
    "category": "material|consumable|equipment|currency",
    "stackable": true/false,
    "maxStack": <number or omit>,
    "equipSlot": "<slot or omit>",
    "effects": ["ef_id"] or omit,
    "useEffects": ["ef_id"] or omit (for consumables),
    "value": <gold value number>
  }
]`,
  }
}

// ─── NPCs ───
export function npcsPrompt(ctx: PipelineContextData) {
  const biomeList = ctx.biomes.map(b => `${b.id} (${b.name})`).join(', ')
  const factionList = ctx.factions.map(f => `${f.id} (${f.name})`).join(', ')
  const shopItems = ctx.items.filter(i => i.category === 'consumable' || i.category === 'material').map(i => `${i.id} (${i.name}, ${i.value}g)`).join(', ')

  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}" — ${ctx.worldConcept?.description}
Biomes: ${biomeList}
Factions: ${factionList}
Available shop items: ${shopItems}

Generate 5-7 NPCs spread across the biomes. Give each a unique personality, at least one dialogue tree with branching choices, and friendship milestones. At least one NPC should be a merchant with a shop.

Output a JSON array:
[
  {
    "id": "npc_<snake_case>",
    "name": "NPC Name",
    "description": "Character description",
    "biomeId": "<bi_id>",
    "factionId": "<fac_id or omit>",
    "friendshipXpPerInteraction": 10-30,
    "friendshipMilestones": [
      {"level": 3, "description": "Milestone text", "rewards": {"gold": <number>}},
      {"level": 7, "description": "...", "rewards": {"gold": <number>, "flags": ["npc_id_trusted"]}},
      {"level": 10, "description": "...", "rewards": {"gold": <number>, "flags": ["npc_id_ally"]}}
    ],
    "dialogueTrees": [{
      "treeId": "npc_id_intro",
      "startNodeId": "start",
      "repeatable": false,
      "nodes": [
        {"nodeId": "start", "text": "Greeting dialogue", "choices": [
          {"text": "Choice 1", "nextNodeId": "node2"},
          {"text": "Choice 2", "nextNodeId": "node3"}
        ]},
        {"nodeId": "node2", "text": "Response text"},
        {"nodeId": "node3", "text": "Response text"}
      ]
    }],
    "shop": [{"itemId": "<item_id>", "price": <number>, "stock": <number>}] or omit
  }
]`,
  }
}

// ─── Quests ───
export function questsPrompt(ctx: PipelineContextData) {
  const biomeList = ctx.biomes.map(b => b.id).join(', ')
  const skillList = ctx.skills.map(s => s.id).join(', ')
  const materialList = ctx.items.filter(i => i.category === 'material').map(i => `${i.id} (${i.name})`).join(', ')

  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}"
Biomes: ${biomeList}
Skills: ${skillList}
Materials: ${materialList}

Generate 10-15 quests. Include:
- A tutorial chain (3 quests linked by nextQuests)
- Per-biome exploration quests
- 2-3 repeatable daily quests (repeatable: true, cooldownSeconds: 3600)

Requirements can use: skills (skillId + level), quests (completed quest IDs), resources (itemId + amount), biomes (unlocked biome IDs)

Output a JSON array:
[
  {
    "id": "quest_<snake_case>",
    "name": "Quest Name",
    "description": "Quest description",
    "requirements": {<Requirements object or omit>},
    "objectives": [
      {"id": "obj_<id>", "description": "Objective text", "requirement": {<Requirements>}}
    ],
    "rewards": {"gold": <number>, "skillXp": [{"skillId": "<id>", "amount": <number>}], "unlockBiomes": ["bi_id"], "items": [{"itemId": "<id>", "amount": <number>}]},
    "nextQuests": ["quest_id"] or omit,
    "repeatable": false,
    "cooldownSeconds": <number or omit>
  }
]

First quest should have id "quest_first_steps" with no requirements.`,
  }
}

// ─── Dungeons ───
export function dungeonsPrompt(ctx: PipelineContextData) {
  const biomeList = ctx.biomes.map(b => `${b.id} (${b.name})`).join(', ')
  const lootItems = ctx.items.filter(i => i.category === 'material' || i.category === 'equipment').map(i => `${i.id} (${i.name}, ${i.rarity})`).join(', ')

  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}"
Biomes: ${biomeList}
Loot items: ${lootItems}

Generate 3-4 dungeons with increasing difficulty. Each has multiple floors with loot tables and skill checks. First dungeon should have id "dun_first_dungeon".

Output a JSON array:
[
  {
    "id": "dun_<snake_case>",
    "name": "Dungeon Name",
    "description": "Dungeon lore",
    "biomeId": "<bi_id>",
    "requirements": {"skills": [{"skillId": "skill_combat", "level": <number>}]} or omit for first,
    "cooldownSeconds": 1800-7200,
    "rewards": {"gold": <number>},
    "floors": [
      {
        "floor": 1,
        "name": "Floor Name",
        "durationSeconds": 30-120,
        "skillChecks": [{"skillId": "skill_combat", "threshold": <number>}] or omit for floor 1,
        "loot": {
          "guaranteed": [{"itemId": "item_gold", "amount": <number>}],
          "random": {"rolls": 1-3, "entries": [{"itemId": "<item_id>", "weight": 10-50, "minAmount": 1, "maxAmount": 1-5}]}
        },
        "enemyDescription": "Enemy flavor text"
      }
    ]
  }
]`,
  }
}

// ─── Buildings ───
export function buildingsPrompt(ctx: PipelineContextData) {
  const materialList = ctx.items.filter(i => i.category === 'material' || i.category === 'currency').map(i => `${i.id} (${i.name})`).join(', ')
  const buildingEffects = ctx.effects.filter(e => e.source === 'building').map(e => e.id).join(', ')
  const skillList = ctx.skills.map(s => s.id).join(', ')

  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}"
Materials: ${materialList}
Building effects: ${buildingEffects}
Skills: ${skillList}

Generate 5-8 buildings the player can construct. Each should produce items on a cycle, cost materials to build, and have upgrade tiers.

Output a JSON array:
[
  {
    "id": "bu_<snake_case>",
    "name": "Building Name",
    "description": "What it does",
    "cost": [{"itemId": "<item_id>", "amount": <number>}],
    "constructionSeconds": 120-600,
    "production": {
      "inputs": [{"itemId": "<item_id>", "amount": <number>}] or omit,
      "outputs": [{"itemId": "<item_id>", "amount": <number>}],
      "cycleDurationSeconds": 30-180
    },
    "effects": ["ef_id"] or [],
    "requirements": {"skills": [{"skillId": "<id>", "level": <number>}]} or omit,
    "upgrades": [
      {"level": 2, "cost": [{"itemId": "<id>", "amount": <number>}], "productionBonus": 50}
    ],
    "persistsOnRebirth": false
  }
]`,
  }
}

// ─── Narrative ───
export function narrativePrompt(ctx: PipelineContextData) {
  const factionList = ctx.factions.map(f => `${f.id} (${f.name}: ${f.description})`).join('\n')
  const biomeList = ctx.biomes.map(b => `${b.id} (${b.name})`).join(', ')

  return {
    system: SYSTEM_BASE,
    prompt: `World: "${ctx.worldConcept?.name}" — ${ctx.worldConcept?.description}
Tone: ${ctx.worldConcept?.tone}

Factions:
${factionList}

Biomes: ${biomeList}

Generate 1 main narrative graph — a branching story with 6-8 nodes. Include a faction choice that branches the path.

Node types: problem, investigation, discovery, choice, consequence, resolution

Output a JSON array with 1 narrative graph:
[
  {
    "id": "ng_main_story",
    "name": "Story Title",
    "description": "Story summary",
    "startNodeId": "<first node id>",
    "nodes": [
      {"id": "nn_<id>", "type": "<type>", "title": "Node Title", "text": "Narrative text", "rewards": {"gold": <number>, "flags": ["flag_name"]} or omit}
    ],
    "edges": [
      {"from": "nn_<id>", "to": "nn_<id>", "requirements": {<Requirements or omit>}, "label": "Edge label or omit"}
    ]
  }
]

Edge requirements can use: quests (completed quest IDs), skills (skillId + level), dungeons (cleared dungeon IDs), flags.`,
  }
}
