import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  MarkerType,
  MiniMap,
  Node,
  NodeChange,
  ReactFlow,
  ReactFlowProvider,
  applyNodeChanges,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Hand,
  Layers,
  Maximize2,
  Monitor,
  MousePointer2,
  Smartphone,
  StickyNote,
} from 'lucide-react';
import { computeGroupMinBounds, GROUP_HEADER_SAFE_TOP } from '@design-for-ai/shared';
import { useI18n } from '../../i18n';
import { useAppStore } from '../../store/useAppStore';
import { FlowGroupNode } from './FlowGroupNode';
import { ScreenNode } from './ScreenNode';
import { StickyNoteNode } from './StickyNoteNode';

const nodeTypes = {
  flowGroup: FlowGroupNode,
  screenNode: ScreenNode,
  stickyNote: StickyNoteNode,
};

function CanvasInner() {
  const { dict } = useI18n();
  const project = useAppStore((s) => s.activeProject);
  const selection = useAppStore((s) => s.selection);
  const setSelection = useAppStore((s) => s.setSelection);
  const setRightTab = useAppStore((s) => s.setRightTab);
  const highlightedComponentId = useAppStore((s) => s.highlightedComponentId);
  const theme = useAppStore((s) => s.theme);
  const focusRequest = useAppStore((s) => s.focusRequest);

  const addFlowGroup = useAppStore((s) => s.addFlowGroup);
  const addScreen = useAppStore((s) => s.addScreen);
  const addNote = useAppStore((s) => s.addNote);
  const moveFlowGroup = useAppStore((s) => s.moveFlowGroup);
  const movePlacement = useAppStore((s) => s.movePlacement);
  const moveNote = useAppStore((s) => s.moveNote);
  const addEdge = useAppStore((s) => s.addEdge);
  const undo = useAppStore((s) => s.undo);
  const redo = useAppStore((s) => s.redo);
  const deleteFlowGroup = useAppStore((s) => s.deleteFlowGroup);
  const deletePlacement = useAppStore((s) => s.deletePlacement);
  const deleteEdge = useAppStore((s) => s.deleteEdge);
  const deleteNote = useAppStore((s) => s.deleteNote);

  const [interactionMode, setInteractionMode] = useState<'select' | 'pan'>('select');
  const [measuredSizes, setMeasuredSizes] = useState<Map<string, { width: number; height: number }>>(
    () => new Map(),
  );
  const { setCenter, fitView } = useReactFlow();

  useEffect(() => {
    setMeasuredSizes(new Map());
  }, [project?.id]);

  const groupBoundsMap = useMemo(() => {
    const map = new Map<string, { width: number; height: number; minWidth: number; minHeight: number }>();
    if (!project) return map;
    for (const group of project.flowGroups) {
      const { minWidth, minHeight } = computeGroupMinBounds(project, group.id, measuredSizes);
      map.set(group.id, {
        width: Math.max(group.width, minWidth),
        height: Math.max(group.height, minHeight),
        minWidth,
        minHeight,
      });
    }
    return map;
  }, [project, measuredSizes]);

  const derivedNodes = useMemo<Node[]>(() => {
    if (!project) return [];

    const repeatCounts = new Map<string, number>();
    for (const p of project.placements) {
      repeatCounts.set(p.screenId, (repeatCounts.get(p.screenId) ?? 0) + 1);
    }

    const groupNodes: Node[] = project.flowGroups.map((group) => {
      const openQuestionCount = project.notes.filter(
        (n) => n.status === 'open_question' && n.targetType === 'group' && n.targetId === group.id,
      ).length;
      const bounds = groupBoundsMap.get(group.id) ?? {
        width: group.width,
        height: group.height,
        minWidth: 260,
        minHeight: 220,
      };

      return {
        id: `group:${group.id}`,
        type: 'flowGroup',
        position: { x: group.x, y: group.y },
        style: { width: bounds.width, height: bounds.height },
        selected: selection?.type === 'group' && selection.id === group.id,
        zIndex: 0,
        data: {
          group,
          openQuestionCount,
          minWidth: bounds.minWidth,
          minHeight: bounds.minHeight,
        },
      };
    });

    const screenNodes: Node[] = project.placements
      .filter((pl) => Boolean(project.screens[pl.screenId]))
      .map((pl) => {
        const screen = project.screens[pl.screenId];
        const hasValidParent =
          Boolean(pl.groupId) && project.flowGroups.some((g) => g.id === pl.groupId);

        const openQuestionCount = project.notes.filter(
          (n) =>
            n.status === 'open_question' &&
            ((n.targetType === 'screen' && n.targetId === screen.id) ||
              (n.targetType === 'placement' && n.targetId === pl.id)),
        ).length;

        const isComponentHighlighted = Boolean(
          highlightedComponentId &&
            screen.blocks.some((b) => b.componentId === highlightedComponentId),
        );

        return {
          id: `pl:${pl.id}`,
          type: 'screenNode',
          position: { x: pl.x, y: pl.y },
          parentId: hasValidParent ? `group:${pl.groupId}` : undefined,
          selected:
            (selection?.type === 'placement' && selection.id === pl.id) ||
            (selection?.type === 'block' && selection.placementId === pl.id),
          zIndex: 10,
          data: {
            placement: pl,
            screen,
            components: project.components,
            repeatCount: repeatCounts.get(screen.id) ?? 1,
            openQuestionCount,
            isComponentHighlighted,
          },
        };
      });

    const stickyNodes: Node[] = project.notes
      .filter((n) => n.targetType === 'canvas')
      .map((note, idx) => ({
        id: `note:${note.id}`,
        type: 'stickyNote',
        position: { x: note.x ?? 100 + idx * 240, y: note.y ?? 580 },
        selected: selection?.type === 'note' && selection.id === note.id,
        zIndex: 20,
        data: { note },
      }));

    return [...groupNodes, ...screenNodes, ...stickyNodes];
  }, [project, selection, highlightedComponentId, groupBoundsMap]);

  const [nodes, setNodes] = useState<Node[]>(derivedNodes);

  useEffect(() => {
    setNodes(derivedNodes);
  }, [derivedNodes]);

  const edges = useMemo<Edge[]>(() => {
    if (!project) return [];
    return project.edges.map((e) => {
      const isSelected = selection?.type === 'edge' && selection.id === e.id;
      const isDashed = e.style === 'dashed';
      const stroke = isSelected
        ? '#4f46e5'
        : isDashed
          ? theme === 'dark'
            ? '#f59e0b'
            : '#d97706'
          : theme === 'dark'
            ? '#818cf8'
            : '#4f46e5';

      const labelParts = [e.label, e.condition ? `[${e.condition}]` : ''].filter(Boolean);

      return {
        id: e.id,
        source: `pl:${e.sourcePlacementId}`,
        sourceHandle: e.sourceBlockId ? `block:${e.sourceBlockId}` : 'screen:out',
        target: `pl:${e.targetPlacementId}`,
        targetHandle: 'screen:in',
        type: 'smoothstep',
        animated: isDashed,
        selected: isSelected,
        label: labelParts.join(' '),
        style: {
          stroke,
          strokeWidth: isSelected ? 2.6 : 1.9,
          strokeDasharray: isDashed ? '6 4' : undefined,
        },
        labelStyle: {
          fontSize: 11,
          fontWeight: 500,
          fill: theme === 'dark' ? '#e2e8f0' : '#1e293b',
        },
        labelBgStyle: {
          fill: theme === 'dark' ? '#1e293b' : '#ffffff',
          fillOpacity: 0.94,
          stroke: theme === 'dark' ? '#334155' : '#e2e8f0',
        },
        labelBgPadding: [6, 3],
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: stroke,
          width: 18,
          height: 18,
        },
      };
    });
  }, [project, selection, theme]);

  useEffect(() => {
    if (!focusRequest) return;
    void setCenter(focusRequest.x, focusRequest.y, {
      zoom: focusRequest.zoom ?? 1,
      duration: 450,
    });
  }, [focusRequest, setCenter]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!selection) return;
        e.preventDefault();
        if (selection.type === 'group') deleteFlowGroup(selection.id);
        else if (selection.type === 'placement') deletePlacement(selection.id);
        else if (selection.type === 'edge') deleteEdge(selection.id);
        else if (selection.type === 'note') deleteNote(selection.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selection, undo, redo, deleteFlowGroup, deletePlacement, deleteEdge, deleteNote]);

  const handleNodesChange = useCallback((changes: NodeChange[]) => {
    setNodes((nds) => applyNodeChanges(changes, nds));

    const dimUpdates: Array<{ id: string; width: number; height: number }> = [];
    for (const ch of changes) {
      if (
        ch.type === 'dimensions' &&
        ch.id.startsWith('pl:') &&
        ch.dimensions &&
        ch.dimensions.width > 0 &&
        ch.dimensions.height > 0
      ) {
        dimUpdates.push({
          id: ch.id,
          width: Math.ceil(ch.dimensions.width),
          height: Math.ceil(ch.dimensions.height),
        });
      }
    }

    if (dimUpdates.length > 0) {
      setMeasuredSizes((prev) => {
        let changed = false;
        const next = new Map(prev);
        for (const u of dimUpdates) {
          const existing = prev.get(u.id);
          if (!existing || existing.width !== u.width || existing.height !== u.height) {
            next.set(u.id, { width: u.width, height: u.height });
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
  }, []);

  const handleNodeDragStop = useCallback(
    (_event: unknown, node: Node) => {
      if (!project) return;
      if (node.id.startsWith('group:')) {
        const groupId = node.id.slice(6);
        moveFlowGroup(groupId, node.position.x, node.position.y, true);
        return;
      }

      if (node.id.startsWith('note:')) {
        const noteId = node.id.slice(5);
        moveNote(noteId, node.position.x, node.position.y, true);
        return;
      }

      if (node.id.startsWith('pl:')) {
        const placementId = node.id.slice(3);
        const currentPl = project.placements.find((p) => p.id === placementId);
        if (!currentPl) return;

        let absX = node.position.x;
        let absY = node.position.y;
        if (currentPl.groupId) {
          const oldGroup = project.flowGroups.find((g) => g.id === currentPl.groupId);
          if (oldGroup) {
            absX += oldGroup.x;
            absY += oldGroup.y;
          }
        }

        const centerX = absX + 130;
        const centerY = absY + 120;
        const matchedGroup = project.flowGroups.find((g) => {
          const bounds = groupBoundsMap.get(g.id);
          const gw = bounds?.width ?? g.width;
          const gh = bounds?.height ?? g.height;
          return centerX >= g.x && centerX <= g.x + gw && centerY >= g.y && centerY <= g.y + gh;
        });

        if (matchedGroup) {
          movePlacement(
            placementId,
            Math.max(24, absX - matchedGroup.x),
            Math.max(GROUP_HEADER_SAFE_TOP, absY - matchedGroup.y),
            matchedGroup.id,
            true,
          );
        } else {
          movePlacement(placementId, absX, absY, null, true);
        }
      }
    },
    [project, groupBoundsMap, moveFlowGroup, moveNote, movePlacement],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      if (!connection.source.startsWith('pl:') || !connection.target.startsWith('pl:')) return;
      const sourcePlacementId = connection.source.slice(3);
      const targetPlacementId = connection.target.slice(3);
      if (sourcePlacementId === targetPlacementId) return;

      const sourceBlockId = connection.sourceHandle?.startsWith('block:')
        ? connection.sourceHandle.slice(6)
        : null;

      addEdge({
        sourcePlacementId,
        sourceBlockId,
        targetPlacementId,
        label: '',
        style: 'solid',
      });
    },
    [addEdge],
  );

  const handleNodeClick = useCallback(
    (_event: unknown, node: Node) => {
      if (node.id.startsWith('group:')) {
        setSelection({ type: 'group', id: node.id.slice(6) });
        setRightTab('inspector');
      } else if (node.id.startsWith('pl:')) {
        const placementId = node.id.slice(3);
        const pl = project?.placements.find((p) => p.id === placementId);
        if (pl) {
          setSelection({ type: 'placement', id: placementId, screenId: pl.screenId });
          setRightTab('inspector');
        }
      } else if (node.id.startsWith('note:')) {
        setSelection({ type: 'note', id: node.id.slice(5) });
        setRightTab('inspector');
      }
    },
    [project, setSelection, setRightTab],
  );

  const handleEdgeClick = useCallback(
    (_event: unknown, edge: Edge) => {
      setSelection({ type: 'edge', id: edge.id });
      setRightTab('inspector');
    },
    [setSelection, setRightTab],
  );

  if (!project) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        {dict.app.noProjectSelected}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-[#f8f9fb] dark:bg-slate-950">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onNodeDragStop={handleNodeDragStop}
        onConnect={handleConnect}
        onNodeClick={handleNodeClick}
        onEdgeClick={handleEdgeClick}
        onPaneClick={() => setSelection(null)}
        panOnDrag={interactionMode === 'pan' ? true : [1, 2]}
        selectionOnDrag={interactionMode === 'select'}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={2}
        deleteKeyCode={null}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1.2}
          color={theme === 'dark' ? '#1e293b' : '#cbd5e1'}
        />
        <Controls position="bottom-left" showInteractive={false} />
        <MiniMap
          position="bottom-right"
          pannable
          zoomable
          nodeColor={(n) => {
            if (n.type === 'flowGroup') return theme === 'dark' ? '#1e3a5f' : '#dbeafe';
            if (n.type === 'stickyNote') return '#fbbf24';
            return theme === 'dark' ? '#6366f1' : '#818cf8';
          }}
          className="!rounded-xl !border !border-slate-200/80 !shadow-sm dark:!border-slate-800"
        />
      </ReactFlow>

      {/* Floating Bottom Quick Toolbar */}
      <div className="pointer-events-auto absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-lg backdrop-blur dark:border-slate-700/80 dark:bg-slate-900/95">
        <button
          type="button"
          onClick={() => setInteractionMode('select')}
          title={dict.toolbar.selectTool}
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
            interactionMode === 'select'
              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <MousePointer2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setInteractionMode('pan')}
          title={dict.toolbar.panTool}
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
            interactionMode === 'pan'
              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Hand className="h-3.5 w-3.5" />
        </button>

        <div className="mx-1 h-5 w-px bg-slate-200 dark:bg-slate-700" />

        <button
          type="button"
          onClick={() => addFlowGroup()}
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Layers className="h-3.5 w-3.5 text-blue-500" />
          <span>{dict.toolbar.flowGroup}</span>
        </button>

        <button
          type="button"
          onClick={() => addScreen('mobile')}
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Smartphone className="h-3.5 w-3.5 text-indigo-500" />
          <span>{dict.toolbar.mobileScreen}</span>
        </button>

        <button
          type="button"
          onClick={() => addScreen('web')}
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Monitor className="h-3.5 w-3.5 text-emerald-500" />
          <span>{dict.toolbar.webScreen}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            addNote({
              title: dict.canvas.defaultNoteTitle,
              content: dict.canvas.defaultNoteContent,
              status: 'open_question',
              targetType: 'canvas',
            })
          }
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <StickyNote className="h-3.5 w-3.5 text-amber-500" />
          <span>{dict.toolbar.noteOrQuestion}</span>
        </button>

        <div className="mx-1 h-5 w-px bg-slate-200 dark:bg-slate-700" />

        <button
          type="button"
          onClick={() => void fitView({ padding: 0.2, duration: 350 })}
          title={dict.toolbar.fitView}
          className="flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function FlowCanvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
