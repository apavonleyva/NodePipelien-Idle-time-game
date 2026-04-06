/**
 * Main React Flow canvas — renders graph nodes/edges with layer filtering,
 * minimap, keyboard shortcuts (undo/redo/delete), and context-menu node creation.
 */

import {
  ReactFlow,
  MiniMap,
  Background,
  BackgroundVariant,
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  type NodeTypes,
  type EdgeTypes,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  type Connection,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@/store';
import { entityTypeRegistry } from '@/registries';
import { generateId } from '@/engine/idGenerator';
import type { GraphNode, GraphEdge } from '@/types/nodeTypes';
import type { BaseNodeData } from './nodes/BaseNode';
import { WorldBibleNode } from './nodes/WorldBibleNode';
import { FactionNode } from './nodes/FactionNode';
import { LocationNode } from './nodes/LocationNode';
import { ImageNode } from './nodes/ImageNode';
import { NarrativeBeatNode } from './nodes/NarrativeBeatNode';
import { NPCNode } from './nodes/NPCNode';
import { QuestNode } from './nodes/QuestNode';
import { ConditionEdge } from './edges/ConditionEdge';
import { NodePalette } from './NodePalette';
import { autoLayout } from './autoLayout';
import { appConfig } from '@config/app.config';
import type { ImageAsset } from '@shared/image';
import { DialogSubGraphEditor } from '@/components/dialog/DialogSubGraphEditor';

const NODE_TYPE_MAP: NodeTypes = {
  worldBible: WorldBibleNode,
  faction: FactionNode,
  location: LocationNode,
  image: ImageNode,
  narrativeBeat: NarrativeBeatNode,
  npc: NPCNode,
  quest: QuestNode,
};

const EDGE_TYPE_MAP: EdgeTypes = {
  conditionEdge: ConditionEdge,
};

/** Convert our GraphNode to a React Flow Node. */
function toFlowNode(gn: GraphNode): Node<BaseNodeData> {
  const descriptor = entityTypeRegistry.tryGet(gn.entityType);
  return {
    id: gn.id,
    type: gn.entityType,
    position: gn.position,
    selected: false,
    data: {
      entityType: gn.entityType,
      label: (gn.data as Record<string, unknown>).title as string
        ?? (gn.data as Record<string, unknown>).name as string
        ?? gn.id,
      color: descriptor?.color ?? '#6366f1',
      icon: descriptor?.icon ?? '📦',
      locked: gn.locked,
      fields: gn.data as Record<string, unknown>,
    },
  };
}

/** Convert our GraphEdge to a React Flow Edge.
 *  Uses 'conditionEdge' type when both endpoints are narrativeBeat nodes.
 */
function toFlowEdge(ge: GraphEdge, nodeEntityTypes: Map<string, string>): Edge {
  const srcType = nodeEntityTypes.get(ge.from);
  const tgtType = nodeEntityTypes.get(ge.to);
  const isNarrativeEdge = srcType === 'narrativeBeat' && tgtType === 'narrativeBeat';
  return {
    id: ge.id,
    source: ge.from,
    target: ge.to,
    type: isNarrativeEdge ? 'conditionEdge' : undefined,
    label: isNarrativeEdge ? undefined : ge.label,
    data: isNarrativeEdge ? { condition: ge.condition } : undefined,
    style: { stroke: 'var(--game-text-muted)', strokeWidth: 2 },
    labelStyle: { fill: 'var(--game-text-secondary)', fontSize: 11 },
  };
}

function NodeCanvasInner(): JSX.Element {
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);
  const activeLayer = useStore((s) => s.activeLayer);
  const visibleLayers = useStore((s) => s.visibleLayers);
  const addNode = useStore((s) => s.addNode);
  const updateNode = useStore((s) => s.updateNode);
  const removeNode = useStore((s) => s.removeNode);
  const addEdgeStore = useStore((s) => s.addEdge);
  const removeEdge = useStore((s) => s.removeEdge);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const selectNode = useStore((s) => s.selectNode);
  const openDialogEditor = useStore((s) => s.openDialogEditor);

  const addImageToStore = useStore((s) => s.addImage);

  const reactFlow = useReactFlow();
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; flowPos: { x: number; y: number } } | null>(null);

  // Build a map from nodeId → entityType for dynamic edge type derivation
  const nodeEntityTypeMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const n of nodes) {
      map.set(n.id, n.entityType);
    }
    return map;
  }, [nodes]);

  // Filter nodes by visible layers
  const filteredNodes = useMemo(() => {
    if (activeLayer === 'all') {
      return nodes.filter((n) => visibleLayers.has(n.layer as 'world' | 'npc' | 'narrative' | 'quest'));
    }
    return nodes.filter((n) => n.layer === activeLayer);
  }, [nodes, activeLayer, visibleLayers]);

  const filteredEdges = useMemo(() => {
    const nodeIds = new Set(filteredNodes.map((n) => n.id));
    return edges.filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to));
  }, [edges, filteredNodes]);

  // Convert to React Flow format
  const flowNodes = useMemo(() => filteredNodes.map(toFlowNode), [filteredNodes]);
  const flowEdges = useMemo(
    () => filteredEdges.map((e) => toFlowEdge(e, nodeEntityTypeMap)),
    [filteredEdges, nodeEntityTypeMap],
  );

  const onNodesChange: OnNodesChange = useCallback((changes) => {
    // Handle position changes by syncing back to store
    const applied = applyNodeChanges(changes, flowNodes);
    for (const change of changes) {
      if (change.type === 'position' && change.position) {
        updateNode(change.id, { position: change.position });
      }
      if (change.type === 'remove') {
        removeNode(change.id);
      }
      if (change.type === 'select') {
        selectNode(change.selected ? change.id : null);
      }
    }
    // Let React Flow handle its own rendering via the flowNodes memo
    void applied;
  }, [flowNodes, updateNode, removeNode, selectNode]);

  const onEdgesChange: OnEdgesChange = useCallback((changes) => {
    const applied = applyEdgeChanges(changes, flowEdges);
    for (const change of changes) {
      if (change.type === 'remove') {
        removeEdge(change.id);
      }
    }
    void applied;
  }, [flowEdges, removeEdge]);

  const onConnect: OnConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return;
    const edge: GraphEdge = {
      id: `edge_${connection.source}_${connection.target}`,
      from: connection.source,
      to: connection.target,
    };
    addEdgeStore(edge);
    void addEdge(connection, flowEdges);
  }, [addEdgeStore, flowEdges]);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent): void {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if (ctrl && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  // Paste image from clipboard (Ctrl+V)
  useEffect(() => {
    function handlePaste(e: ClipboardEvent): void {
      const items = e.clipboardData?.items;
      if (!items) return;

      const supportedTypes = appConfig.imagen.supportedFormats as readonly string[];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && supportedTypes.includes(item.type)) {
          e.preventDefault();
          const file = item.getAsFile();
          if (!file) continue;

          const reader = new FileReader();
          reader.onload = () => {
            const base64 = reader.result as string;
            const img = new window.Image();
            img.onload = () => {
              const existingIds = new Set(Object.keys(useStore.getState().images));
              const id = generateId('image', 'pasted', existingIds);
              const imageAsset: ImageAsset = {
                id,
                filename: `pasted_${Date.now()}.${item.type.split('/')[1]}`,
                mimeType: item.type as 'image/png' | 'image/jpeg' | 'image/webp',
                width: img.naturalWidth,
                height: img.naturalHeight,
                sizeBytes: file.size,
                sourceType: 'clipboard',
                attachedNodeIds: [],
              };
              addImageToStore(imageAsset);

              // Create an ImageNode at the center of the viewport
              const center = reactFlow.screenToFlowPosition({
                x: (wrapperRef.current?.clientWidth ?? 800) / 2,
                y: (wrapperRef.current?.clientHeight ?? 600) / 2,
              });
              const graphNode: GraphNode = {
                id,
                entityType: 'image',
                layer: 'world',
                position: center,
                data: imageAsset as unknown as Record<string, unknown>,
                locked: false,
                source: 'user',
              };
              addNode(graphNode);
            };
            img.src = base64;
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addNode, addImageToStore, reactFlow]);

  // Canvas-level drop handler for image files
  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    const supportedTypes = appConfig.imagen.supportedFormats as readonly string[];
    const files: File[] = [];
    for (let i = 0; i < event.dataTransfer.files.length; i++) {
      const file = event.dataTransfer.files[i];
      if (supportedTypes.includes(file.type)) {
        files.push(file);
      }
    }
    if (files.length === 0) return;

    const flowPos = reactFlow.screenToFlowPosition({ x: event.clientX, y: event.clientY });

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        const img = new window.Image();
        img.onload = () => {
          const existingIds = new Set(Object.keys(useStore.getState().images));
          const id = generateId('image', file.name.replace(/\.[^.]+$/, ''), existingIds);
          const imageAsset: ImageAsset = {
            id,
            filename: file.name,
            mimeType: file.type as 'image/png' | 'image/jpeg' | 'image/webp',
            width: img.naturalWidth,
            height: img.naturalHeight,
            sizeBytes: file.size,
            sourceType: 'upload',
            attachedNodeIds: [],
          };
          addImageToStore(imageAsset);

          const position = { x: flowPos.x + i * 30, y: flowPos.y + i * 30 };
          const graphNode: GraphNode = {
            id,
            entityType: 'image',
            layer: 'world',
            position,
            data: imageAsset as unknown as Record<string, unknown>,
            locked: false,
            source: 'user',
          };
          addNode(graphNode);
        };
        img.src = base64;
      };
      reader.readAsDataURL(file);
    }
  }, [addNode, addImageToStore, reactFlow]);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }, []);

  // Right-click context menu
  const onPaneContextMenu = useCallback((event: MouseEvent | React.MouseEvent) => {
    event.preventDefault();
    const bounds = wrapperRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const flowPos = reactFlow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
    setContextMenu({ x: event.clientX - bounds.left, y: event.clientY - bounds.top, flowPos });
  }, [reactFlow]);

  const onPaneClick = useCallback(() => {
    setContextMenu(null);
    selectNode(null);
  }, [selectNode]);

  /** Add a node of a given entity type at a position. */
  const handleAddNode = useCallback((entityType: string, position: { x: number; y: number }) => {
    const descriptor = entityTypeRegistry.tryGet(entityType);
    if (!descriptor) return;

    const existingIds = new Set(nodes.map((n) => (n.data as Record<string, unknown>).id as string));
    const id = generateId(entityType as import('@shared/common').EntityType, entityType, existingIds);
    const defaults = descriptor.createDefaults(id);

    const graphNode: GraphNode = {
      id,
      entityType,
      layer: descriptor.layer,
      position,
      data: defaults as Record<string, unknown>,
      locked: false,
      source: 'user',
    };
    addNode(graphNode);
    setContextMenu(null);
  }, [nodes, addNode]);

  // Double-click NPC node → open dialog editor
  const onNodeDoubleClick = useCallback((_event: React.MouseEvent, node: Node) => {
    const graphNode = nodes.find((n) => n.id === node.id);
    if (graphNode?.entityType === 'npc') {
      openDialogEditor(graphNode.id);
    }
  }, [nodes, openDialogEditor]);

  // Auto-layout handler
  const handleAutoLayout = useCallback(() => {
    const positioned = autoLayout(filteredNodes, filteredEdges);
    for (const node of positioned) {
      updateNode(node.id, { position: node.position });
    }
  }, [filteredNodes, filteredEdges, updateNode]);

  // Get allowed entity types for the active layer
  const allowedTypes = useMemo(() => {
    const types: Array<{ type: string; displayName: string; icon: string; color: string }> = [];
    for (const [key, desc] of entityTypeRegistry.entries()) {
      if (activeLayer === 'all' || desc.layer === activeLayer) {
        types.push({ type: key, displayName: desc.displayName, icon: desc.icon, color: desc.color });
      }
    }
    return types;
  }, [activeLayer]);

  return (
    <div ref={wrapperRef} className="flex-1 relative" onDrop={onDrop} onDragOver={onDragOver}>
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={NODE_TYPE_MAP}
        edgeTypes={EDGE_TYPE_MAP}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDoubleClick={onNodeDoubleClick}
        onPaneContextMenu={onPaneContextMenu}
        onPaneClick={onPaneClick}
        fitView
        proOptions={{ hideAttribution: true }}
        style={{ backgroundColor: 'var(--game-bg-base)' }}
        defaultEdgeOptions={{ style: { stroke: 'var(--game-text-muted)', strokeWidth: 2 } }}
      >
        <Background variant={BackgroundVariant.Dots} color="var(--game-text-muted)" gap={24} size={1} style={{ opacity: 0.3 }} />
        <MiniMap
          style={{
            backgroundColor: 'var(--game-bg-surface)',
            border: '1px solid var(--game-border)',
          }}
          maskColor="rgba(15, 23, 42, 0.7)"
          nodeColor={(n) => {
            const data = n.data as BaseNodeData | undefined;
            return data?.color ?? '#6366f1';
          }}
        />
      </ReactFlow>

      {/* Node Palette (top-left) */}
      <NodePalette
        allowedTypes={allowedTypes}
        onAddNode={(entityType) => {
          const center = reactFlow.screenToFlowPosition({
            x: (wrapperRef.current?.clientWidth ?? 800) / 2,
            y: (wrapperRef.current?.clientHeight ?? 600) / 2,
          });
          handleAddNode(entityType, center);
        }}
        onAutoLayout={handleAutoLayout}
      />

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="absolute z-50 rounded-lg shadow-xl py-1 min-w-[180px]"
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
            backgroundColor: 'var(--game-bg-elevated)',
            border: '1px solid var(--game-border)',
          }}
        >
          <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider" style={{ color: 'var(--game-text-muted)' }}>
            Add Node
          </div>
          {allowedTypes.map(({ type, displayName, icon, color }) => (
            <button
              key={type}
              className="w-full text-left px-3 py-1.5 text-sm flex items-center gap-2 hover:opacity-80 transition-opacity"
              style={{ color: 'var(--game-text-primary)' }}
              onClick={() => handleAddNode(type, contextMenu.flowPos)}
              onMouseEnter={(e) => { (e.currentTarget.style.backgroundColor) = color + '22'; }}
              onMouseLeave={(e) => { (e.currentTarget.style.backgroundColor) = 'transparent'; }}
            >
              <span>{icon}</span>
              <span>{displayName}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function NodeCanvas(): JSX.Element {
  return (
    <>
      <ReactFlowProvider>
        <NodeCanvasInner />
      </ReactFlowProvider>
      {/* Dialog sub-graph editor renders as a portal overlay */}
      <DialogSubGraphEditor />
    </>
  );
}
