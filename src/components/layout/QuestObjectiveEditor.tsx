/**
 * QuestObjectiveEditor — inline editor for quest objectives inside InspectorPanel.
 * Renders a list of objectives with add/remove and field-level editing:
 * description, type (enum), optional targetId, optional quantity.
 */

import { useCallback } from 'react';
import type { Quest } from '@shared/quest';

type QuestObjective = Quest['objectives'][number];
type ObjectiveType = QuestObjective['type'];

const OBJECTIVE_TYPES: readonly ObjectiveType[] = [
  'kill', 'collect', 'deliver', 'talk', 'explore', 'craft', 'custom',
];

interface Props {
  objectives: QuestObjective[];
  onChange: (objectives: QuestObjective[]) => void;
  disabled: boolean;
}

export function QuestObjectiveEditor({ objectives, onChange, disabled }: Props): JSX.Element {
  const inputStyle = {
    backgroundColor: 'var(--game-bg-elevated)',
    color: 'var(--game-text-primary)',
    border: '1px solid var(--game-border)',
  };

  const handleAdd = useCallback(() => {
    onChange([...objectives, { description: 'New objective', type: 'custom' as const }]);
  }, [objectives, onChange]);

  const handleRemove = useCallback((index: number) => {
    onChange(objectives.filter((_, i) => i !== index));
  }, [objectives, onChange]);

  const handleChange = useCallback(
    (index: number, patch: Partial<QuestObjective>) => {
      onChange(objectives.map((obj, i) => (i === index ? { ...obj, ...patch } : obj)));
    },
    [objectives, onChange],
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label
          className="text-[10px] uppercase tracking-wider"
          style={{ color: 'var(--game-text-muted)' }}
        >
          Objectives ({objectives.length})
        </label>
        <button
          className="px-2 py-0.5 text-[10px] rounded font-medium"
          style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}
          onClick={handleAdd}
          disabled={disabled}
        >
          + Add
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {objectives.map((obj, i) => (
          <div
            key={i}
            className="rounded p-2 flex flex-col gap-1.5"
            style={{ border: '1px solid var(--game-border)', backgroundColor: 'var(--game-bg-base)' }}
          >
            {/* Row header: index + remove */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold" style={{ color: 'var(--game-text-muted)' }}>
                #{i + 1}
              </span>
              <button
                className="text-[10px] px-1.5 py-0.5 rounded"
                style={{ color: '#ef4444' }}
                onClick={() => handleRemove(i)}
                disabled={disabled}
              >
                Remove
              </button>
            </div>

            {/* Description */}
            <textarea
              className="w-full px-2 py-1 text-xs rounded resize-none"
              style={inputStyle}
              placeholder="What must the player do?"
              value={obj.description}
              rows={2}
              onChange={(e) => handleChange(i, { description: e.target.value })}
              disabled={disabled}
            />

            {/* Type selector */}
            <select
              className="w-full px-2 py-1 text-xs rounded"
              style={inputStyle}
              value={obj.type}
              onChange={(e) => handleChange(i, { type: e.target.value as ObjectiveType })}
              disabled={disabled}
            >
              {OBJECTIVE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {/* Target ID (optional) */}
            <input
              type="text"
              className="w-full px-2 py-1 text-xs rounded"
              style={inputStyle}
              placeholder="Target ID (optional, e.g. npc_elder)"
              value={obj.targetId ?? ''}
              onChange={(e) =>
                handleChange(i, { targetId: e.target.value || undefined })
              }
              disabled={disabled}
            />

            {/* Quantity (optional) */}
            <input
              type="number"
              className="w-full px-2 py-1 text-xs rounded"
              style={inputStyle}
              placeholder="Quantity (optional)"
              value={obj.quantity ?? ''}
              min={1}
              onChange={(e) => {
                const raw = e.target.value;
                const val = raw !== '' ? parseInt(raw, 10) : undefined;
                handleChange(i, { quantity: val });
              }}
              disabled={disabled}
            />
          </div>
        ))}

        {objectives.length === 0 && (
          <p
            className="text-[11px] text-center py-3 italic"
            style={{ color: 'var(--game-text-muted)' }}
          >
            No objectives yet. Click "+ Add" to create one.
          </p>
        )}
      </div>
    </div>
  );
}
