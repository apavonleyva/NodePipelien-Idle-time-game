/**
 * ProposedOpsList — renders LLM-proposed graph operations as diff cards.
 * Each card shows what the op does and has Accept / Reject buttons.
 * An apply error (e.g. "node not found") is shown inline on the card.
 */

import type { ProposedOp } from '@/store/chatSlice';
import type { GraphOp } from '@/engine/ops/graphOps';

// ─── Op Description Helpers ──────────────────────────────────────────────────

function describeOp(op: GraphOp): { title: string; detail: string; color: string } {
  switch (op.op) {
    case 'addNode': {
      const name = (op.data['name'] ?? op.data['title'] ?? op.entityType) as string;
      return {
        title: `Add ${op.entityType}`,
        detail: `"${String(name).slice(0, 60)}" on the ${op.layer} layer`,
        color: '#10b981', // green
      };
    }
    case 'updateNode': {
      const fields = Object.keys(op.dataPatch).join(', ');
      return {
        title: 'Update node',
        detail: `${op.id} — fields: ${fields || '(none)'}`,
        color: '#6366f1', // indigo
      };
    }
    case 'deleteNode':
      return {
        title: 'Delete node',
        detail: op.id,
        color: '#ef4444', // red
      };
    case 'addEdge':
      return {
        title: 'Add connection',
        detail: `${op.from} → ${op.to}${op.label ? ` (${op.label})` : ''}`,
        color: '#f59e0b', // amber
      };
    case 'deleteEdge':
      return {
        title: 'Delete connection',
        detail: op.id,
        color: '#ef4444',
      };
  }
}

// ─── Individual Op Card ──────────────────────────────────────────────────────

interface OpCardProps {
  proposed: ProposedOp;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
}

function OpCard({ proposed, onAccept, onReject }: OpCardProps): JSX.Element {
  const { title, detail, color } = describeOp(proposed.op);
  const isPending = proposed.status === 'pending';
  const isAccepted = proposed.status === 'accepted';
  const isRejected = proposed.status === 'rejected';
  const hasError = !!proposed.applyError;

  return (
    <div
      style={{
        border: `1px solid ${hasError ? '#ef4444' : 'var(--game-border)'}`,
        borderLeft: `3px solid ${hasError ? '#ef4444' : color}`,
        borderRadius: 6,
        padding: '8px 10px',
        marginBottom: 6,
        backgroundColor: isRejected
          ? 'var(--game-bg-elevated)'
          : 'var(--game-bg-surface)',
        opacity: isRejected ? 0.5 : 1,
        transition: 'opacity 0.15s',
      }}
    >
      {/* Op title + status badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {title}
        </span>
        {isAccepted && (
          <span
            style={{
              fontSize: 10,
              color: '#10b981',
              fontWeight: 600,
              marginLeft: 'auto',
            }}
          >
            ✓ Applied
          </span>
        )}
        {isRejected && (
          <span
            style={{
              fontSize: 10,
              color: 'var(--game-text-muted)',
              fontWeight: 600,
              marginLeft: 'auto',
            }}
          >
            ✗ Rejected
          </span>
        )}
      </div>

      {/* Detail */}
      <p
        style={{
          fontSize: 12,
          color: 'var(--game-text-secondary)',
          margin: 0,
          wordBreak: 'break-word',
        }}
      >
        {detail}
      </p>

      {/* Apply error */}
      {hasError && (
        <p
          style={{
            fontSize: 11,
            color: '#ef4444',
            marginTop: 4,
            marginBottom: 0,
          }}
        >
          ⚠ {proposed.applyError}
        </p>
      )}

      {/* Accept / Reject buttons — only shown while pending */}
      {isPending && (
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
          <button
            onClick={() => onAccept(proposed.id)}
            style={{
              flex: 1,
              padding: '3px 0',
              fontSize: 11,
              fontWeight: 600,
              borderRadius: 4,
              border: '1px solid #10b981',
              backgroundColor: 'transparent',
              color: '#10b981',
              cursor: 'pointer',
            }}
          >
            Accept
          </button>
          <button
            onClick={() => onReject(proposed.id)}
            style={{
              flex: 1,
              padding: '3px 0',
              fontSize: 11,
              fontWeight: 600,
              borderRadius: 4,
              border: '1px solid var(--game-border)',
              backgroundColor: 'transparent',
              color: 'var(--game-text-muted)',
              cursor: 'pointer',
            }}
          >
            Reject
          </button>
        </div>
      )}
    </div>
  );
}

// ─── ProposedOpsList ─────────────────────────────────────────────────────────

interface ProposedOpsListProps {
  ops: ProposedOp[];
  explanation: string;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onAcceptAll: () => void;
  onRejectAll: () => void;
  onDismiss: () => void;
}

export function ProposedOpsList({
  ops,
  explanation,
  onAccept,
  onReject,
  onAcceptAll,
  onRejectAll,
  onDismiss,
}: ProposedOpsListProps): JSX.Element | null {
  if (ops.length === 0) return null;

  const pendingCount = ops.filter((p) => p.status === 'pending').length;
  const allResolved = pendingCount === 0;

  return (
    <div
      style={{
        borderTop: '1px solid var(--game-border)',
        padding: '10px 12px',
        backgroundColor: 'var(--game-bg-elevated)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          marginBottom: 6,
          gap: 8,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--game-text-primary)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            flex: 1,
          }}
        >
          Proposed Changes ({ops.length})
        </span>
        {allResolved && (
          <button
            onClick={onDismiss}
            style={{
              fontSize: 10,
              padding: '2px 6px',
              borderRadius: 4,
              border: '1px solid var(--game-border)',
              backgroundColor: 'transparent',
              color: 'var(--game-text-muted)',
              cursor: 'pointer',
            }}
          >
            Dismiss
          </button>
        )}
      </div>

      {/* Explanation */}
      {explanation && (
        <p
          style={{
            fontSize: 12,
            color: 'var(--game-text-secondary)',
            marginBottom: 8,
            lineHeight: 1.4,
          }}
        >
          {explanation}
        </p>
      )}

      {/* Op cards */}
      <div>
        {ops.map((proposed) => (
          <OpCard
            key={proposed.id}
            proposed={proposed}
            onAccept={onAccept}
            onReject={onReject}
          />
        ))}
      </div>

      {/* Accept-all / Reject-all — only while there are pending ops */}
      {pendingCount > 1 && (
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <button
            onClick={onAcceptAll}
            style={{
              flex: 1,
              padding: '5px 0',
              fontSize: 12,
              fontWeight: 700,
              borderRadius: 5,
              border: '1px solid #10b981',
              backgroundColor: '#10b981',
              color: '#fff',
              cursor: 'pointer',
            }}
          >
            Accept All
          </button>
          <button
            onClick={onRejectAll}
            style={{
              flex: 1,
              padding: '5px 0',
              fontSize: 12,
              fontWeight: 600,
              borderRadius: 5,
              border: '1px solid var(--game-border)',
              backgroundColor: 'transparent',
              color: 'var(--game-text-muted)',
              cursor: 'pointer',
            }}
          >
            Reject All
          </button>
        </div>
      )}
    </div>
  );
}
