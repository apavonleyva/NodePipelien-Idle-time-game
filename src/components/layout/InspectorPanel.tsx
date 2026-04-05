/**
 * Right inspector panel placeholder. Fully built in Phase 1.
 */

export function InspectorPanel(): JSX.Element {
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
      <div className="flex-1 p-3 overflow-y-auto">
        <p className="text-sm" style={{ color: 'var(--game-text-muted)' }}>
          Select a node on the canvas to inspect and edit its properties.
        </p>
      </div>
    </aside>
  );
}
