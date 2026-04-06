/**
 * DialogSubGraphEditor — modal canvas for authoring an NPC's dialog tree.
 * Opens when the user double-clicks an NPC node on the main canvas.
 * Contains its own React Flow instance with DialogLineNode nodes and
 * labeled edges representing player response options.
 */

import { useCallback, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  MiniMap,
  type Node,
  type Edge,
  type NodeTypes,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge as rfAddEdge,
  type Connection,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useStore } from '@/store';
import { DialogLineNode, type DialogLineNodeData } from './DialogLineNode';
import type { DialogGraphNode, DialogGraphEdge } from '@/store/dialogSlice';

const DIALOG_NODE_TYPES: NodeTypes = {
  dialogLine: DialogLineNode,
};

let _lineCounter = 0;
function nextLineId(): string {
  _lineCounter += 1;
  return `dl_line${_lineCounter}`;
}

// ─── Inner canvas (must be inside ReactFlowProvider) ─────────────────────────

interface DialogCanvasProps {
  npcId: string;
  npcName: string;
}

function DialogCanvas({ npcId, npcName }: DialogCanvasProps): JSX.Element {
  const tree = useStore((s) => s.dialogTrees[npcId]);
  const addDialogLine = useStore((s) => s.addDialogLine);
  const updateDialogNode = useStore((s) => s.updateDialogNode);
  const removeDialogLine = useStore((s) => s.removeDialogLine);
  const addDialogResponse = useStore((s) => s.addDialogResponse);
  const removeDialogResponse = useStore((s) => s.removeDialogResponse);
  const setDialogEntryLine = useStore((s) => s.setDialogEntryLine);

  const entryLineId = tree?.entryLineId;

  // Response-text prompt shown when a new connection is drawn
  const [pendingConnection, setPendingConnection] = useState<Connection | null>(null);
  const [responseText, setResponseText] = useState('');

  // Edit panel for a selected dialog line
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);

  // Convert store nodes to React Flow nodes
  const flowNodes = useMemo<Node[]>(() => {
    if (!tree) return [];
    return tree.nodes.map((n): Node => ({
      id: n.id,
      type: 'dialogLine',
      position: n.position,
      selected: n.id === selectedLineId,
      data: {
        npcName,
        text: n.data.text,
        setsFlag: n.data.setsFlag,
        triggersQuest: n.data.triggersQuest,
        isEntry: n.id === entryLineId,
      } satisfies DialogLineNodeData,
    }));
  }, [tree, npcName, entryLineId, selectedLineId]);

  // Convert store edges to React Flow edges
  const flowEdges = useMemo<Edge[]>(() => {
    if (!tree) return [];
    return tree.edges.map((e): Edge => ({
      id: e.id,
      source: e.from,
      target: e.to,
      label: e.responseText || '…',
      style: { stroke: 'var(--game-text-muted)', strokeWidth: 1.5 },
      labelStyle: { fill: 'var(--game-text-secondary)', fontSize: 10 },
    }));
  }, [tree]);

  const onNodesChange: OnNodesChange = useCallback((changes) => {
    const applied = applyNodeChanges(changes, flowNodes);
    for (const change of changes) {
      if (change.type === 'position' && change.position) {
        updateDialogNode(npcId, change.id, { position: change.position });
      }
      if (change.type === 'remove') {
        removeDialogLine(npcId, change.id);
        if (selectedLineId === change.id) setSelectedLineId(null);
      }
      if (change.type === 'select') {
        setSelectedLineId(change.selected ? change.id : null);
      }
    }
    void applied;
  }, [flowNodes, npcId, updateDialogNode, removeDialogLine, selectedLineId]);

  const onEdgesChange: OnEdgesChange = useCallback((changes) => {
    const applied = applyEdgeChanges(changes, flowEdges);
    for (const change of changes) {
      if (change.type === 'remove') {
        removeDialogResponse(npcId, change.id);
      }
    }
    void applied;
  }, [flowEdges, npcId, removeDialogResponse]);

  // When user connects two dialog lines → prompt for response text
  const onConnect: OnConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return;
    setPendingConnection(connection);
    setResponseText('');
    void rfAddEdge(connection, flowEdges);
  }, [flowEdges]);

  function confirmConnection(): void {
    if (!pendingConnection?.source || !pendingConnection?.target) return;
    const edgeId = `dlr_${pendingConnection.source}_${pendingConnection.target}_${Date.now()}`;
    const edge: DialogGraphEdge = {
      id: edgeId,
      from: pendingConnection.source,
      to: pendingConnection.target,
      responseText: responseText.trim() || '[Player response]',
    };
    addDialogResponse(npcId, edge);
    setPendingConnection(null);
    setResponseText('');
  }

  function cancelConnection(): void {
    setPendingConnection(null);
    setResponseText('');
  }

  function handleAddLine(): void {
    const id = nextLineId();
    const offset = (tree?.nodes.length ?? 0) * 30;
    const node: DialogGraphNode = {
      id,
      position: { x: 80 + offset, y: 80 + offset },
      data: { npcId, text: '', reveals: [] },
    };
    addDialogLine(npcId, node);
    setSelectedLineId(id);
  }

  // Selected line data for the side editor
  const selectedLine = useMemo(
    () => tree?.nodes.find((n) => n.id === selectedLineId) ?? null,
    [tree, selectedLineId],
  );

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div
        className="flex items-center gap-2 px-3 py-2 border-b shrink-0"
        style={{ borderColor: 'var(--game-border)' }}
      >
        <button
          onClick={handleAddLine}
          className="px-3 py-1 rounded text-xs font-medium"
          style={{ backgroundColor: '#10b98133', color: '#10b981', border: '1px solid #10b981' }}
        >
          + Add Line
        </button>
        {selectedLineId && selectedLineId !== entryLineId && (
          <button
            onClick={() => setDialogEntryLine(npcId, selectedLineId)}
            className="px-3 py-1 rounded text-xs"
            style={{ backgroundColor: 'var(--game-bg-surface)', border: '1px solid var(--game-border)', color: 'var(--game-text-secondary)' }}
          >
            Set as Entry
          </button>
        )}
        <span className="text-[11px] ml-auto" style={{ color: 'var(--game-text-muted)' }}>
          {tree?.nodes.length ?? 0} lines · {tree?.edges.length ?? 0} responses
        </span>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* React Flow canvas */}
        <div className="flex-1 relative">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={DIALOG_NODE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            fitView
            proOptions={{ hideAttribution: true }}
            style={{ backgroundColor: 'var(--game-bg-base)' }}
            defaultEdgeOptions={{
              style: { stroke: 'var(--game-text-muted)', strokeWidth: 1.5 },
            }}
          >
            <Background variant={BackgroundVariant.Dots} color="var(--game-text-muted)" gap={20} size={1} style={{ opacity: 0.3 }} />
            <MiniMap
              style={{
                backgroundColor: 'var(--game-bg-surface)',
                border: '1px solid var(--game-border)',
              }}
              maskColor="rgba(15,23,42,0.7)"
              nodeColor="#3b82f6"
            />
          </ReactFlow>

          {/* Response-text prompt overlay */}
          {pendingConnection && (
            <div
              className="absolute inset-0 z-50 flex items-center justify-center"
              style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
            >
              <div
                className="p-4 rounded-xl shadow-2xl w-80"
                style={{ backgroundColor: 'var(--game-bg-elevated)', border: '1px solid var(--game-border)' }}
              >
                <p className="text-sm font-semibold mb-2" style={{ color: 'var(--game-text-primary)' }}>
                  Player response text
                </p>
                <input
                  autoFocus
                  type="text"
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') confirmConnection();
                    if (e.key === 'Escape') cancelConnection();
                  }}
                  className="w-full px-2 py-1.5 rounded mb-3 text-sm"
                  style={{
                    backgroundColor: 'var(--game-bg-surface)',
                    border: '1px solid var(--game-border)',
                    color: 'var(--game-text-primary)',
                  }}
                  placeholder="What does the player say?"
                />
                <div className="flex gap-2">
                  <button
                    onClick={confirmConnection}
                    className="flex-1 py-1 rounded text-xs font-medium"
                    style={{ backgroundColor: 'var(--game-accent)', color: 'var(--game-bg-base)' }}
                  >
                    Add Response
                  </button>
                  <button
                    onClick={cancelConnection}
                    className="px-3 py-1 rounded text-xs"
                    style={{ backgroundColor: 'var(--game-bg-surface)', border: '1px solid var(--game-border)', color: 'var(--game-text-secondary)' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Side editor for selected line */}
        {selectedLine && (
          <div
            className="w-64 shrink-0 border-l p-3 overflow-y-auto"
            style={{ borderColor: 'var(--game-border)', backgroundColor: 'var(--game-bg-surface)' }}
          >
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--game-text-primary)' }}>
              Edit Line
            </p>

            <label className="block mb-2">
              <span className="block text-[10px] mb-0.5" style={{ color: 'var(--game-text-muted)' }}>
                Dialog text
              </span>
              <textarea
                value={selectedLine.data.text}
                onChange={(e) =>
                  updateDialogNode(npcId, selectedLine.id, {
                    data: { ...selectedLine.data, text: e.target.value },
                  })
                }
                rows={4}
                className="w-full px-2 py-1 rounded text-xs resize-none"
                style={{
                  backgroundColor: 'var(--game-bg-elevated)',
                  border: '1px solid var(--game-border)',
                  color: 'var(--game-text-primary)',
                }}
                placeholder="What does the NPC say?"
              />
            </label>

            <label className="block mb-2">
              <span className="block text-[10px] mb-0.5" style={{ color: 'var(--game-text-muted)' }}>
                Sets flag (optional)
              </span>
              <input
                type="text"
                value={selectedLine.data.setsFlag ?? ''}
                onChange={(e) =>
                  updateDialogNode(npcId, selectedLine.id, {
                    data: { ...selectedLine.data, setsFlag: e.target.value || undefined },
                  })
                }
                className="w-full px-2 py-1 rounded text-xs"
                style={{
                  backgroundColor: 'var(--game-bg-elevated)',
                  border: '1px solid var(--game-border)',
                  color: 'var(--game-text-primary)',
                }}
                placeholder="met_npc_alice"
              />
            </label>

            <label className="block mb-3">
              <span className="block text-[10px] mb-0.5" style={{ color: 'var(--game-text-muted)' }}>
                Triggers quest (ID, optional)
              </span>
              <input
                type="text"
                value={selectedLine.data.triggersQuest ?? ''}
                onChange={(e) =>
                  updateDialogNode(npcId, selectedLine.id, {
                    data: { ...selectedLine.data, triggersQuest: e.target.value || undefined },
                  })
                }
                className="w-full px-2 py-1 rounded text-xs"
                style={{
                  backgroundColor: 'var(--game-bg-elevated)',
                  border: '1px solid var(--game-border)',
                  color: 'var(--game-text-primary)',
                }}
                placeholder="quest_intro"
              />
            </label>

            <button
              onClick={() => {
                removeDialogLine(npcId, selectedLine.id);
                setSelectedLineId(null);
              }}
              className="w-full py-1 rounded text-xs"
              style={{
                backgroundColor: '#ef444422',
                border: '1px solid #ef444466',
                color: '#ef4444',
              }}
            >
              Delete Line
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Modal wrapper ─────────────────────────────────────────────────────────────

export function DialogSubGraphEditor(): JSX.Element | null {
  const openNpcId = useStore((s) => s.openDialogNpcId);
  const closeDialogEditor = useStore((s) => s.closeDialogEditor);
  const nodes = useStore((s) => s.nodes);

  if (!openNpcId) return null;

  // Look up the NPC name from the main graph
  const npcNode = nodes.find((n) => n.id === openNpcId);
  const npcName =
    (npcNode?.data as Record<string, unknown> | undefined)?.name as string | undefined
    ?? openNpcId;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDialogEditor();
      }}
    >
      <div
        className="flex flex-col rounded-xl shadow-2xl overflow-hidden"
        style={{
          width: 'min(90vw, 1000px)',
          height: 'min(85vh, 700px)',
          backgroundColor: 'var(--game-bg-elevated)',
          border: '1px solid var(--game-border)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b shrink-0"
          style={{
            borderColor: 'var(--game-border)',
            backgroundColor: '#10b98122',
          }}
        >
          <div>
            <p className="text-sm font-semibold" style={{ color: '#10b981' }}>
              👤 Dialog Tree — {npcName}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--game-text-muted)' }}>
              Add lines and connect them with player responses. Double-click a node to select it.
            </p>
          </div>
          <button
            onClick={closeDialogEditor}
            className="w-7 h-7 flex items-center justify-center rounded hover:opacity-70 transition-opacity text-lg"
            style={{ color: 'var(--game-text-secondary)' }}
            aria-label="Close dialog editor"
          >
            ✕
          </button>
        </div>

        {/* Canvas (wrapped in its own ReactFlowProvider to isolate from main canvas) */}
        <div className="flex-1 min-h-0">
          <ReactFlowProvider>
            <DialogCanvas npcId={openNpcId} npcName={npcName} />
          </ReactFlowProvider>
        </div>
      </div>
    </div>
  );
}
