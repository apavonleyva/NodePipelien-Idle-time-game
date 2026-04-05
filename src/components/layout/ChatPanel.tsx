/**
 * Left chat panel placeholder. Will be fully built in Phase 4.
 */

export function ChatPanel(): JSX.Element {
  return (
    <aside
      className="flex flex-col border-r"
      style={{
        width: 320,
        minWidth: 320,
        backgroundColor: 'var(--game-bg-surface)',
        borderColor: 'var(--game-border)',
      }}
    >
      <div className="p-3 border-b font-semibold text-sm"
        style={{ borderColor: 'var(--game-border)', color: 'var(--game-text-primary)' }}>
        Chat
      </div>
      <div className="flex-1 p-3 overflow-y-auto">
        <p className="text-sm" style={{ color: 'var(--game-text-muted)' }}>
          Chat panel will be available here. Use natural language to add, edit, or remove story elements.
        </p>
      </div>
      <div className="p-3 border-t" style={{ borderColor: 'var(--game-border)' }}>
        <input
          type="text"
          placeholder="Type a message..."
          disabled
          className="w-full px-3 py-2 rounded text-sm"
          style={{
            backgroundColor: 'var(--game-bg-elevated)',
            color: 'var(--game-text-primary)',
            border: '1px solid var(--game-border)',
          }}
        />
      </div>
    </aside>
  );
}
