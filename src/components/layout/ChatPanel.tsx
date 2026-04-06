/**
 * ChatPanel — the left side panel for Phase 4 Chat Mode.
 *
 * Layout (top → bottom):
 *   ┌─ Header ───────────────────────────────────┐
 *   │ Chat                                        │
 *   ├─ Message history (flex-1, scrollable) ──────┤
 *   │  user/assistant bubbles                      │
 *   │  streaming bubble (live tokens)              │
 *   ├─ ProposedOpsList (collapsible diff cards) ───┤
 *   ├─ Error banner ─────────────────────────────── │
 *   └─ Input bar ──────────────────────────────────┘
 */

import { useRef, useEffect, useState, type KeyboardEvent } from 'react';
import { useStore } from '@/store';
import { useChatStream } from '@/hooks/useChatStream';
import { ProposedOpsList } from '@/components/chat/ProposedOpsList';
import type { ChatMessage } from '@/store/chatSlice';

// ─── Message bubble ──────────────────────────────────────────────────────────

interface MessageBubbleProps {
  message: ChatMessage;
}

function MessageBubble({ message }: MessageBubbleProps): JSX.Element {
  const isUser = message.role === 'user';
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isUser ? 'flex-end' : 'flex-start',
        marginBottom: 8,
      }}
    >
      <span
        style={{
          fontSize: 10,
          color: 'var(--game-text-muted)',
          marginBottom: 2,
          paddingInline: 2,
        }}
      >
        {isUser ? 'You' : 'Assistant'}
      </span>
      <div
        style={{
          maxWidth: '85%',
          padding: '7px 10px',
          borderRadius: isUser ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
          backgroundColor: isUser ? '#6366f1' : 'var(--game-bg-elevated)',
          color: isUser ? '#fff' : 'var(--game-text-primary)',
          fontSize: 13,
          lineHeight: 1.45,
          wordBreak: 'break-word',
          whiteSpace: 'pre-wrap',
        }}
      >
        {message.content}
      </div>
    </div>
  );
}

// ─── Streaming bubble ────────────────────────────────────────────────────────

interface StreamingBubbleProps {
  text: string;
}

function StreamingBubble({ text }: StreamingBubbleProps): JSX.Element {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginBottom: 8 }}>
      <span style={{ fontSize: 10, color: 'var(--game-text-muted)', marginBottom: 2, paddingInline: 2 }}>
        Assistant
      </span>
      <div
        style={{
          maxWidth: '85%',
          padding: '7px 10px',
          borderRadius: '12px 12px 12px 4px',
          backgroundColor: 'var(--game-bg-elevated)',
          color: 'var(--game-text-secondary)',
          fontSize: 12,
          lineHeight: 1.45,
          wordBreak: 'break-word',
          whiteSpace: 'pre-wrap',
          fontFamily: 'monospace',
          opacity: 0.9,
        }}
      >
        {text || <span style={{ opacity: 0.5 }}>Thinking…</span>}
        <span
          style={{
            display: 'inline-block',
            width: 6,
            height: 13,
            backgroundColor: 'var(--game-text-secondary)',
            marginLeft: 2,
            verticalAlign: 'text-bottom',
            animation: 'blink 1s step-end infinite',
          }}
        />
      </div>
    </div>
  );
}

// ─── ChatPanel ───────────────────────────────────────────────────────────────

export function ChatPanel(): JSX.Element {
  const chatHistory = useStore((s) => s.chatHistory);
  const chatStreaming = useStore((s) => s.chatStreaming);
  const streamingText = useStore((s) => s.streamingText);
  const pendingOps = useStore((s) => s.pendingOps);
  const pendingExplanation = useStore((s) => s.pendingExplanation);
  const chatError = useStore((s) => s.chatError);

  const {
    sendMessage,
    handleAcceptOp,
    handleAcceptAll,
    handleRejectOp,
    handleRejectAll,
    clearPendingOps,
  } = useChatStream();

  const [inputValue, setInputValue] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom on new messages or streaming chunks
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory.length, streamingText]);

  const handleSend = () => {
    const trimmed = inputValue.trim();
    if (!trimmed || chatStreaming) return;
    void sendMessage(trimmed);
    setInputValue('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasOps = pendingOps.length > 0;
  const isDisabled = chatStreaming;

  return (
    <aside
      className="flex flex-col"
      style={{
        width: 320,
        minWidth: 280,
        maxWidth: 400,
        backgroundColor: 'var(--game-bg-surface)',
        borderRight: '1px solid var(--game-border)',
        flexShrink: 0,
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          padding: '10px 14px',
          borderBottom: '1px solid var(--game-border)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--game-text-primary)', flex: 1 }}>
          Chat
        </span>
        {chatStreaming && (
          <span style={{ fontSize: 10, color: '#6366f1', fontWeight: 600 }}>
            ● Generating…
          </span>
        )}
      </div>

      {/* ── Message history ── */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '12px 12px 4px',
          minHeight: 0,
        }}
      >
        {chatHistory.length === 0 && !chatStreaming && (
          <p
            style={{
              fontSize: 12,
              color: 'var(--game-text-muted)',
              lineHeight: 1.5,
              textAlign: 'center',
              marginTop: 24,
            }}
          >
            Describe changes you want to make to your adventure — add NPCs, factions, narrative beats, and more.
          </p>
        )}

        {chatHistory.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {chatStreaming && <StreamingBubble text={streamingText} />}

        <div ref={bottomRef} />
      </div>

      {/* ── Proposed ops list ── */}
      {hasOps && (
        <ProposedOpsList
          ops={pendingOps}
          explanation={pendingExplanation}
          onAccept={handleAcceptOp}
          onReject={handleRejectOp}
          onAcceptAll={handleAcceptAll}
          onRejectAll={handleRejectAll}
          onDismiss={clearPendingOps}
        />
      )}

      {/* ── Error banner ── */}
      {chatError && (
        <div
          style={{
            padding: '8px 12px',
            backgroundColor: 'rgba(239,68,68,0.12)',
            borderTop: '1px solid rgba(239,68,68,0.3)',
            fontSize: 12,
            color: '#ef4444',
            lineHeight: 1.4,
          }}
        >
          <strong>Error:</strong> {chatError}
        </div>
      )}

      {/* ── Input bar ── */}
      <div
        style={{
          padding: '8px 10px',
          borderTop: '1px solid var(--game-border)',
          display: 'flex',
          gap: 6,
          alignItems: 'flex-end',
        }}
      >
        <textarea
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isDisabled}
          placeholder={isDisabled ? 'Generating…' : 'Describe a change… (Enter to send)'}
          rows={2}
          style={{
            flex: 1,
            resize: 'none',
            padding: '7px 10px',
            borderRadius: 8,
            border: '1px solid var(--game-border)',
            backgroundColor: 'var(--game-bg-elevated)',
            color: 'var(--game-text-primary)',
            fontSize: 12,
            lineHeight: 1.4,
            fontFamily: 'inherit',
            outline: 'none',
            opacity: isDisabled ? 0.6 : 1,
          }}
        />
        <button
          onClick={handleSend}
          disabled={isDisabled || !inputValue.trim()}
          style={{
            padding: '7px 12px',
            borderRadius: 8,
            border: 'none',
            backgroundColor: isDisabled || !inputValue.trim() ? 'var(--game-bg-elevated)' : '#6366f1',
            color: isDisabled || !inputValue.trim() ? 'var(--game-text-muted)' : '#fff',
            fontSize: 12,
            fontWeight: 700,
            cursor: isDisabled || !inputValue.trim() ? 'default' : 'pointer',
            transition: 'background-color 0.15s',
            alignSelf: 'flex-end',
            height: 36,
          }}
        >
          Send
        </button>
      </div>

      {/* Blinking cursor CSS */}
      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>
    </aside>
  );
}
