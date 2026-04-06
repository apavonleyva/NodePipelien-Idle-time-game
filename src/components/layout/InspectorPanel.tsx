/**
 * Inspector panel — shows editable fields for the selected node.
 * Uses the entity's schema to determine which fields exist and their types.
 *
 * Special cases:
 *  - quest nodes: the `objectives` array is rendered via QuestObjectiveEditor
 *    instead of the generic FieldEditor so users can add/remove objectives.
 *  - npc nodes: an extra "Generate Quest" button appears, which pre-fills the
 *    quest prompt template with the NPC's name and faction context.
 */

import { useStore } from '@/store';
import { entityTypeRegistry, promptTemplateRegistry } from '@/registries';
import { useCallback, useMemo } from 'react';
import { useLLMGeneration } from '@/hooks/useLLMGeneration';
import { QuestObjectiveEditor } from './QuestObjectiveEditor';
import type { Quest } from '@shared/quest';

type QuestObjective = Quest['objectives'][number];

/** Render a single editable field based on its value type. */
function FieldEditor({
  fieldKey,
  value,
  onChange,
  disabled,
}: {
  fieldKey: string;
  value: unknown;
  onChange: (val: unknown) => void;
  disabled: boolean;
}): JSX.Element {
  const inputStyle = {
    backgroundColor: 'var(--game-bg-elevated)',
    color: 'var(--game-text-primary)',
    border: '1px solid var(--game-border)',
  };

  // String array field (e.g., themes)
  if (Array.isArray(value) && (value.length === 0 || typeof value[0] === 'string')) {
    return (
      <div>
        <label className="block text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--game-text-muted)' }}>
          {fieldKey}
        </label>
        <input
          type="text"
          className="w-full px-2 py-1 text-xs rounded"
          style={inputStyle}
          value={(value as string[]).join(', ')}
          onChange={(e) => onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
          disabled={disabled}
        />
        <span className="text-[10px]" style={{ color: 'var(--game-text-muted)' }}>Comma-separated</span>
      </div>
    );
  }

  // Nested object (e.g., setting, relations) — render as sub-fields
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return (
      <div>
        <label className="block text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--game-text-muted)' }}>
          {fieldKey}
        </label>
        <div className="pl-2 border-l-2 flex flex-col gap-2" style={{ borderColor: 'var(--game-border)' }}>
          {Object.entries(value as Record<string, unknown>).map(([subKey, subVal]) => (
            <FieldEditor
              key={subKey}
              fieldKey={subKey}
              value={subVal}
              onChange={(newSubVal) => {
                onChange({ ...(value as Record<string, unknown>), [subKey]: newSubVal });
              }}
              disabled={disabled}
            />
          ))}
        </div>
      </div>
    );
  }

  // Long string field — textarea
  if (typeof value === 'string' && (value.length > 80 || fieldKey === 'premise' || fieldKey === 'description' || fieldKey === 'personality')) {
    return (
      <div>
        <label className="block text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--game-text-muted)' }}>
          {fieldKey}
        </label>
        <textarea
          className="w-full px-2 py-1 text-xs rounded resize-y min-h-[60px]"
          style={inputStyle}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          rows={3}
        />
      </div>
    );
  }

  // Short string or number
  return (
    <div>
      <label className="block text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--game-text-muted)' }}>
        {fieldKey}
      </label>
      <input
        type={typeof value === 'number' ? 'number' : 'text'}
        className="w-full px-2 py-1 text-xs rounded"
        style={inputStyle}
        value={String(value ?? '')}
        onChange={(e) => {
          onChange(typeof value === 'number' ? Number(e.target.value) : e.target.value);
        }}
        disabled={disabled}
      />
    </div>
  );
}

export function InspectorPanel(): JSX.Element {
  const selectedNodeId = useStore((s) => s.selectedNodeId);
  const nodes = useStore((s) => s.nodes);
  const updateNode = useStore((s) => s.updateNode);
  const removeNode = useStore((s) => s.removeNode);
  const selectNode = useStore((s) => s.selectNode);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  const descriptor = useMemo(
    () => selectedNode ? entityTypeRegistry.tryGet(selectedNode.entityType) : null,
    [selectedNode],
  );

  const handleFieldChange = useCallback((fieldKey: string, value: unknown) => {
    if (!selectedNode) return;
    const newData = { ...selectedNode.data, [fieldKey]: value };
    updateNode(selectedNode.id, { data: newData });
  }, [selectedNode, updateNode]);

  const handleToggleLock = useCallback(() => {
    if (!selectedNode) return;
    updateNode(selectedNode.id, { locked: !selectedNode.locked });
  }, [selectedNode, updateNode]);

  const handleDelete = useCallback(() => {
    if (!selectedNode) return;
    removeNode(selectedNode.id);
    selectNode(null);
  }, [selectedNode, removeNode, selectNode]);

  const openImageGen = useStore((s) => s.openImageGen);
  const comfyuiEnabled = useStore((s) => s.comfyuiConfig.enabled);

  const { generate, isGenerating } = useLLMGeneration();

  const hasPromptTemplate = useMemo(
    () => selectedNode ? promptTemplateRegistry.has(selectedNode.entityType) : false,
    [selectedNode],
  );

  const handleGenerate = useCallback(() => {
    if (!selectedNode) return;
    generate({
      entityType: selectedNode.entityType,
      position: selectedNode.position,
    });
  }, [selectedNode, generate]);

  /**
   * "Generate Quest" button shown when an NPC node is selected.
   * Passes the NPC's name, factionId, and canvas context into the quest prompt.
   */
  const handleOpenImageGen = useCallback(() => {
    if (!selectedNode) return;
    openImageGen(selectedNode.id);
  }, [selectedNode, openImageGen]);

  const handleGenerateQuestFromNPC = useCallback(() => {
    if (!selectedNode || selectedNode.entityType !== 'npc') return;
    const fields = selectedNode.data as Record<string, unknown>;
    const npcName = (fields.name as string | undefined) ?? '';
    const factionName = (fields.factionId as string | undefined) ?? '';

    // Collect existing quest titles for the "create something different" hint
    const existingQuests = nodes
      .filter((n) => n.entityType === 'quest')
      .map((n) => (n.data as Record<string, unknown>).title as string | undefined)
      .filter((t): t is string => Boolean(t));

    // Place the generated quest to the right of the NPC node
    const position = {
      x: selectedNode.position.x + 340,
      y: selectedNode.position.y,
    };

    generate({
      entityType: 'quest',
      context: { npcName, factionName, existingQuests },
      position,
    });
  }, [selectedNode, nodes, generate]);

  // Fields to skip in the generic editor (shown in header or handled specially)
  const SKIP_FIELDS = new Set(['id']);

  // For quest nodes: also skip `objectives` — rendered by QuestObjectiveEditor
  const isQuestNode = selectedNode?.entityType === 'quest';
  const isNpcNode = selectedNode?.entityType === 'npc';

  const currentObjectives = useMemo((): QuestObjective[] => {
    if (!isQuestNode || !selectedNode) return [];
    // Type assertion: validated by zod schema on ingestion
    return (selectedNode.data.objectives as QuestObjective[] | undefined) ?? [];
  }, [isQuestNode, selectedNode]);

  return (
    <aside
      className="flex flex-col border-l"
      style={{
        width: 360,
        minWidth: 360,
        backgroundColor: 'var(--game-bg-surface)',
        borderColor: 'var(--game-border)',
      }}
    >
      <div className="p-3 border-b font-semibold text-sm"
        style={{ borderColor: 'var(--game-border)', color: 'var(--game-text-primary)' }}>
        Inspector
      </div>

      {!selectedNode ? (
        <div className="flex-1 p-3">
          <p className="text-sm" style={{ color: 'var(--game-text-muted)' }}>
            Select a node on the canvas to inspect and edit its properties.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          {/* Node header */}
          <div className="p-3 border-b" style={{ borderColor: 'var(--game-border)' }}>
            <div className="flex items-center gap-2 mb-1">
              <span>{descriptor?.icon ?? '📦'}</span>
              <span className="font-semibold text-sm" style={{ color: descriptor?.color ?? 'var(--game-text-primary)' }}>
                {descriptor?.displayName ?? selectedNode.entityType}
              </span>
            </div>
            <p className="text-[10px] font-mono" style={{ color: 'var(--game-text-muted)' }}>
              {selectedNode.id}
            </p>
            <div className="flex items-center gap-2 mt-2 text-[10px]" style={{ color: 'var(--game-text-muted)' }}>
              <span>Layer: {selectedNode.layer}</span>
              <span>|</span>
              <span>Source: {selectedNode.source}</span>
            </div>
          </div>

          {/* Editable fields */}
          <div className="p-3 flex flex-col gap-3">
            {Object.entries(selectedNode.data as Record<string, unknown>)
              .filter(([key]) => {
                if (SKIP_FIELDS.has(key)) return false;
                // Objectives rendered separately for quest nodes
                if (isQuestNode && key === 'objectives') return false;
                return true;
              })
              .map(([key, value]) => (
                <FieldEditor
                  key={key}
                  fieldKey={key}
                  value={value}
                  onChange={(val) => handleFieldChange(key, val)}
                  disabled={selectedNode.locked}
                />
              ))}

            {/* ── Quest-specific: objectives editor ── */}
            {isQuestNode && (
              <QuestObjectiveEditor
                objectives={currentObjectives}
                onChange={(updated) => handleFieldChange('objectives', updated)}
                disabled={selectedNode.locked}
              />
            )}
          </div>

          {/* ── NPC-specific: generate quest button ── */}
          {isNpcNode && (
            <div className="px-3 py-2 border-t" style={{ borderColor: 'var(--game-border)' }}>
              <p className="text-[10px] mb-1.5" style={{ color: 'var(--game-text-muted)' }}>
                Generate a quest for this NPC:
              </p>
              <button
                className="w-full px-3 py-1.5 text-xs rounded font-medium transition-colors"
                style={{ backgroundColor: '#ef4444', color: 'white' }}
                onClick={handleGenerateQuestFromNPC}
                disabled={isGenerating || selectedNode.locked}
              >
                {isGenerating ? 'Generating...' : '⚔️ Generate Quest from NPC'}
              </button>
            </div>
          )}

          {/* LLM Regenerate (entity's own type) */}
          {hasPromptTemplate && (
            <div className="px-3 py-2 border-t" style={{ borderColor: 'var(--game-border)' }}>
              <button
                className="w-full px-3 py-1.5 text-xs rounded font-medium transition-colors"
                style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}
                onClick={handleGenerate}
                disabled={isGenerating || selectedNode.locked}
              >
                {isGenerating ? 'Generating...' : '✨ Regenerate with LLM'}
              </button>
            </div>
          )}

          {/* Generate Image button — shown when ComfyUI is enabled */}
          {comfyuiEnabled && (
            <div className="px-3 py-2 border-t" style={{ borderColor: 'var(--game-border)' }}>
              <button
                className="w-full px-3 py-1.5 text-xs rounded font-medium transition-colors"
                style={{ backgroundColor: '#f472b6', color: 'white' }}
                onClick={handleOpenImageGen}
                disabled={selectedNode.locked}
              >
                Generate Image
              </button>
            </div>
          )}

          {/* Actions */}
          <div className="p-3 border-t flex gap-2" style={{ borderColor: 'var(--game-border)' }}>
            <button
              className="flex-1 px-3 py-1.5 text-xs rounded transition-colors"
              style={{
                backgroundColor: selectedNode.locked ? 'var(--game-warning)' : 'var(--game-bg-elevated)',
                color: selectedNode.locked ? 'var(--game-bg-base)' : 'var(--game-text-primary)',
              }}
              onClick={handleToggleLock}
            >
              {selectedNode.locked ? '🔓 Unlock' : '🔒 Lock'}
            </button>
            <button
              className="px-3 py-1.5 text-xs rounded transition-colors"
              style={{ backgroundColor: 'var(--game-error)', color: 'white' }}
              onClick={handleDelete}
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
