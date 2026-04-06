/**
 * ConditionEdge — custom React Flow edge used between NarrativeBeat nodes.
 * Renders a clickable badge in the middle of the edge that opens an inline
 * editor for the edge's Requirements condition (flags, quests, level gate).
 */

import { memo, useState } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react';
import { useStore } from '@/store';
import type { Requirements } from '@shared/common';

interface ConditionEdgeData {
  condition?: Requirements;
}

function ConditionEdgeInner({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  data,
}: EdgeProps): JSX.Element {
  const [showEditor, setShowEditor] = useState(false);
  const edgeData = (data ?? {}) as ConditionEdgeData;
  const condition = edgeData.condition;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const hasCondition = condition != null && Object.keys(condition).length > 0;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{ stroke: '#f59e0b', strokeWidth: 2 }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className="nodrag nopan"
        >
          <button
            className="px-2 py-0.5 rounded border text-[10px] transition-all"
            style={{
              backgroundColor: hasCondition ? '#f59e0b22' : 'var(--game-bg-elevated)',
              borderColor: hasCondition ? '#f59e0b88' : 'var(--game-border)',
              color: hasCondition ? '#f59e0b' : 'var(--game-text-muted)',
            }}
            onClick={(e) => {
              e.stopPropagation();
              setShowEditor((v) => !v);
            }}
            title="Edit edge condition"
          >
            {hasCondition ? '⚡ condition' : '+ condition'}
          </button>

          {showEditor && (
            <ConditionEditorPopup
              edgeId={id}
              condition={condition}
              onClose={() => setShowEditor(false)}
            />
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

interface ConditionEditorPopupProps {
  edgeId: string;
  condition: Requirements | undefined;
  onClose: () => void;
}

function ConditionEditorPopup({ edgeId, condition, onClose }: ConditionEditorPopupProps): JSX.Element {
  const updateEdge = useStore((s) => s.updateEdge);

  const [level, setLevel] = useState(condition?.level != null ? String(condition.level) : '');
  const [questsCompleted, setQuestsCompleted] = useState(
    (condition?.questsCompleted ?? []).join(', '),
  );
  const [flagsSet, setFlagsSet] = useState((condition?.flagsSet ?? []).join(', '));
  const [flagsNotSet, setFlagsNotSet] = useState((condition?.flagsNotSet ?? []).join(', '));

  function handleSave(): void {
    const newCondition: Requirements = {};

    const lvl = parseInt(level, 10);
    if (!isNaN(lvl) && lvl > 0) newCondition.level = lvl;

    const quests = questsCompleted.split(',').map((s) => s.trim()).filter(Boolean);
    if (quests.length > 0) newCondition.questsCompleted = quests;

    const flags = flagsSet.split(',').map((s) => s.trim()).filter(Boolean);
    if (flags.length > 0) newCondition.flagsSet = flags;

    const noFlags = flagsNotSet.split(',').map((s) => s.trim()).filter(Boolean);
    if (noFlags.length > 0) newCondition.flagsNotSet = noFlags;

    updateEdge(edgeId, {
      condition: Object.keys(newCondition).length > 0 ? newCondition : undefined,
    });
    onClose();
  }

  function handleClear(): void {
    updateEdge(edgeId, { condition: undefined });
    onClose();
  }

  return (
    <div
      className="absolute z-50 mt-1 p-3 rounded-lg shadow-xl w-64"
      style={{
        top: '100%',
        left: '50%',
        transform: 'translateX(-50%)',
        backgroundColor: 'var(--game-bg-elevated)',
        border: '1px solid var(--game-border)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <p
        className="text-xs font-semibold mb-2"
        style={{ color: 'var(--game-text-primary)' }}
      >
        Edge Condition
      </p>

      {/* Min level */}
      <label className="block mb-2">
        <span
          className="block text-[10px] mb-0.5"
          style={{ color: 'var(--game-text-muted)' }}
        >
          Min level
        </span>
        <input
          type="number"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="w-full px-2 py-1 rounded text-xs"
          style={{
            backgroundColor: 'var(--game-bg-surface)',
            border: '1px solid var(--game-border)',
            color: 'var(--game-text-primary)',
          }}
          placeholder="none"
        />
      </label>

      {/* Quests completed */}
      <label className="block mb-2">
        <span
          className="block text-[10px] mb-0.5"
          style={{ color: 'var(--game-text-muted)' }}
        >
          Quests completed (IDs, comma-separated)
        </span>
        <input
          type="text"
          value={questsCompleted}
          onChange={(e) => setQuestsCompleted(e.target.value)}
          className="w-full px-2 py-1 rounded text-xs"
          style={{
            backgroundColor: 'var(--game-bg-surface)',
            border: '1px solid var(--game-border)',
            color: 'var(--game-text-primary)',
          }}
          placeholder="quest_intro, quest_main"
        />
      </label>

      {/* Flags set */}
      <label className="block mb-2">
        <span
          className="block text-[10px] mb-0.5"
          style={{ color: 'var(--game-text-muted)' }}
        >
          Flags set (comma-separated)
        </span>
        <input
          type="text"
          value={flagsSet}
          onChange={(e) => setFlagsSet(e.target.value)}
          className="w-full px-2 py-1 rounded text-xs"
          style={{
            backgroundColor: 'var(--game-bg-surface)',
            border: '1px solid var(--game-border)',
            color: 'var(--game-text-primary)',
          }}
          placeholder="met_elder, found_key"
        />
      </label>

      {/* Flags not set */}
      <label className="block mb-3">
        <span
          className="block text-[10px] mb-0.5"
          style={{ color: 'var(--game-text-muted)' }}
        >
          Flags NOT set (comma-separated)
        </span>
        <input
          type="text"
          value={flagsNotSet}
          onChange={(e) => setFlagsNotSet(e.target.value)}
          className="w-full px-2 py-1 rounded text-xs"
          style={{
            backgroundColor: 'var(--game-bg-surface)',
            border: '1px solid var(--game-border)',
            color: 'var(--game-text-primary)',
          }}
          placeholder="quest_failed"
        />
      </label>

      <div className="flex gap-2">
        <button
          onClick={handleSave}
          className="flex-1 px-2 py-1 rounded text-xs font-medium"
          style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}
        >
          Save
        </button>
        <button
          onClick={handleClear}
          className="px-2 py-1 rounded text-xs"
          style={{
            backgroundColor: 'var(--game-bg-surface)',
            border: '1px solid var(--game-border)',
            color: 'var(--game-text-muted)',
          }}
        >
          Clear
        </button>
        <button
          onClick={onClose}
          className="px-2 py-1 rounded text-xs"
          style={{
            backgroundColor: 'var(--game-bg-surface)',
            border: '1px solid var(--game-border)',
            color: 'var(--game-text-secondary)',
          }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}

export const ConditionEdge = memo(ConditionEdgeInner);
