import { create } from 'zustand';
import {
  CanvasAction,
  ComponentDef,
  FlowEdge,
  FlowEdgeStyle,
  FlowGroup,
  GroupColor,
  Locale,
  NoteItem,
  NoteStatus,
  NoteTargetType,
  Platform,
  Project,
  ProjectSummary,
  ProviderStatus,
  Screen,
  ScreenPlacement,
  ScreenPlatform,
  UIBlock,
  UIBlockType,
  applyCanvasActions,
  computeGroupMinBounds,
  syncFlowGroupBounds,
} from '@design-for-ai/shared';
import {
  createProjectApi,
  deleteProjectApi,
  fetchProject,
  fetchProjects,
  fetchProviders,
  saveProjectApi,
} from '../lib/api';
import { formatMessage, getDictionary } from '../i18n';

export type Selection =
  | { type: 'group'; id: string }
  | { type: 'placement'; id: string; screenId: string }
  | { type: 'block'; id: string; screenId: string; placementId: string }
  | { type: 'edge'; id: string }
  | { type: 'note'; id: string }
  | null;

export type LeftTab = 'blocks' | 'components' | 'questions';
export type RightTab = 'inspector' | 'ai';

export interface FocusRequest {
  x: number;
  y: number;
  zoom?: number;
  nonce: number;
}

interface AppState {
  projects: ProjectSummary[];
  activeProject: Project | null;
  providers: ProviderStatus[];
  loading: boolean;
  savingState: 'saved' | 'saving' | 'error';
  saveError: string | null;

  past: Project[];
  future: Project[];

  selection: Selection;
  highlightedComponentId: string | null;
  theme: 'light' | 'dark';
  locale: Locale;
  leftPanelOpen: boolean;
  leftTab: LeftTab;
  rightPanelOpen: boolean;
  rightTab: RightTab;
  focusRequest: FocusRequest | null;

  // Lifecycle
  bootstrap: () => Promise<void>;
  refreshProjects: () => Promise<void>;
  openProject: (slug: string) => Promise<void>;
  createNewProject: (input: {
    name: string;
    description?: string;
    platform?: Platform;
    starter?: boolean;
  }) => Promise<void>;
  removeProject: (slug: string) => Promise<void>;

  // UI controls
  setSelection: (sel: Selection) => void;
  setHighlightedComponentId: (id: string | null) => void;
  toggleTheme: () => void;
  setLocale: (locale: Locale) => void;
  setLeftPanelOpen: (open: boolean) => void;
  setLeftTab: (tab: LeftTab) => void;
  setRightPanelOpen: (open: boolean) => void;
  setRightTab: (tab: RightTab) => void;
  focusOnTarget: (targetType: NoteTargetType, targetId?: string | null, noteId?: string) => void;

  // History
  undo: () => void;
  redo: () => void;

  // Project metadata
  updateProjectMeta: (patch: Partial<Pick<Project, 'name' | 'description' | 'platform'>>) => void;

  // Flow groups
  addFlowGroup: (pos?: { x: number; y: number }) => void;
  updateFlowGroup: (id: string, patch: Partial<FlowGroup>) => void;
  moveFlowGroup: (id: string, x: number, y: number, recordHistory?: boolean) => void;
  resizeFlowGroup: (id: string, width: number, height: number) => void;
  deleteFlowGroup: (id: string) => void;

  // Screens & Placements
  addScreen: (
    platform: ScreenPlatform,
    pos?: { x: number; y: number; groupId?: string | null },
  ) => void;
  repeatScreenAsInstance: (placementId: string) => void;
  detachPlacement: (placementId: string) => void;
  updateScreen: (screenId: string, patch: Partial<Omit<Screen, 'id' | 'blocks'>>) => void;
  updatePlacement: (placementId: string, patch: Partial<ScreenPlacement>) => void;
  movePlacement: (
    placementId: string,
    x: number,
    y: number,
    groupId: string | null,
    recordHistory?: boolean,
  ) => void;
  deletePlacement: (placementId: string) => void;

  // UI Blocks
  addBlockToScreen: (
    screenId: string,
    type: UIBlockType,
    extra?: Partial<Pick<UIBlock, 'label' | 'description' | 'componentId' | 'variant'>>,
  ) => void;
  updateBlock: (screenId: string, blockId: string, patch: Partial<UIBlock>) => void;
  reorderBlock: (screenId: string, blockId: string, direction: 'up' | 'down') => void;
  deleteBlock: (screenId: string, blockId: string) => void;
  promoteBlockToComponent: (screenId: string, blockId: string) => void;

  // Reusable Components
  addComponent: (input: Omit<ComponentDef, 'id'>) => void;
  updateComponent: (id: string, patch: Partial<ComponentDef>) => void;
  deleteComponent: (id: string) => void;
  addComponentToScreen: (screenId: string, componentId: string) => void;

  // Edges
  addEdge: (input: {
    sourcePlacementId: string;
    sourceBlockId?: string | null;
    targetPlacementId: string;
    label?: string;
    style?: FlowEdgeStyle;
  }) => void;
  updateEdge: (id: string, patch: Partial<FlowEdge>) => void;
  deleteEdge: (id: string) => void;

  // Notes & Open Questions
  addNote: (input: {
    title?: string;
    content: string;
    status: NoteStatus;
    targetType: NoteTargetType;
    targetId?: string | null;
    x?: number;
    y?: number;
  }) => void;
  updateNote: (id: string, patch: Partial<NoteItem>) => void;
  moveNote: (id: string, x: number, y: number, recordHistory?: boolean) => void;
  deleteNote: (id: string) => void;

  // AI Actions
  applyAiActions: (actions: CanvasAction[]) => string[];
}

function genId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let bootstrapPromise: Promise<void> | null = null;

function scheduleSave(get: () => AppState, set: (partial: Partial<AppState>) => void) {
  if (saveTimer) clearTimeout(saveTimer);
  set({ savingState: 'saving', saveError: null });

  saveTimer = setTimeout(async () => {
    const project = get().activeProject;
    if (!project) return;
    try {
      await saveProjectApi(project.slug, project);
      const projects = await fetchProjects();
      set({ savingState: 'saved', projects });
    } catch (err: unknown) {
      set({ savingState: 'error', saveError: (err as Error).message });
    }
  }, 500);
}

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const param = new URLSearchParams(window.location.search).get('theme');
  if (param === 'dark' || param === 'light') return param;
  const stored = window.localStorage.getItem('design-for-ai-theme');
  if (stored === 'dark' || stored === 'light') return stored;
  return 'light';
}

function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'en' || param === 'tr') return param;
  const stored = window.localStorage.getItem('design-for-ai-locale');
  if (stored === 'en' || stored === 'tr') return stored;
  return window.navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

export const useAppStore = create<AppState>((set, get) => {
  const mutateProject = (
    updater: (draft: Project) => void,
    options: { recordHistory?: boolean } = { recordHistory: true },
  ) => {
    const current = get().activeProject;
    if (!current) return;
    const next = structuredClone(current);
    updater(next);
    syncFlowGroupBounds(next);
    next.updatedAt = new Date().toISOString();

    if (options.recordHistory !== false) {
      const past = [...get().past.slice(-49), current];
      set({ activeProject: next, past, future: [] });
    } else {
      set({ activeProject: next });
    }
    scheduleSave(get, set);
  };

  return {
    projects: [],
    activeProject: null,
    providers: [],
    loading: true,
    savingState: 'saved',
    saveError: null,

    past: [],
    future: [],

    selection: null,
    highlightedComponentId: null,
    theme: getInitialTheme(),
    locale: getInitialLocale(),
    leftPanelOpen: true,
    leftTab: 'blocks',
    rightPanelOpen: true,
    rightTab: 'ai',
    focusRequest: null,

    bootstrap: async () => {
      if (bootstrapPromise) return bootstrapPromise;
      bootstrapPromise = (async () => {
        set({ loading: true });
        try {
          const [providers, projects] = await Promise.all([fetchProviders(), fetchProjects()]);
          set({ providers, projects });

          if (projects.length > 0) {
            const first = await fetchProject(projects[0].slug);
            set({ activeProject: first, past: [], future: [], selection: null });
          } else {
            const locale = get().locale;
            const dict = getDictionary(locale);
            const starter = await createProjectApi({
              name: dict.app.starterProjectName,
              description: dict.app.starterProjectDescription,
              platform: 'mobile',
              starter: true,
              locale,
            });
            const refreshed = await fetchProjects();
            set({
              activeProject: starter,
              projects: refreshed,
              past: [],
              future: [],
              selection: null,
            });
          }
        } finally {
          set({ loading: false });
        }
      })();
      return bootstrapPromise;
    },

    refreshProjects: async () => {
      const projects = await fetchProjects();
      set({ projects });
    },

    openProject: async (slug) => {
      set({ loading: true });
      try {
        const project = await fetchProject(slug);
        set({
          activeProject: project,
          past: [],
          future: [],
          selection: null,
          highlightedComponentId: null,
          savingState: 'saved',
        });
      } finally {
        set({ loading: false });
      }
    },

    createNewProject: async (input) => {
      set({ loading: true });
      try {
        const project = await createProjectApi({ ...input, locale: get().locale });
        const projects = await fetchProjects();
        set({
          activeProject: project,
          projects,
          past: [],
          future: [],
          selection: null,
          highlightedComponentId: null,
          savingState: 'saved',
        });
      } finally {
        set({ loading: false });
      }
    },

    removeProject: async (slug) => {
      await deleteProjectApi(slug);
      const projects = await fetchProjects();
      const current = get().activeProject;
      if (current?.slug === slug) {
        if (projects.length > 0) {
          const next = await fetchProject(projects[0].slug);
          set({ projects, activeProject: next, past: [], future: [], selection: null });
        } else {
          set({ projects, activeProject: null, past: [], future: [], selection: null });
        }
      } else {
        set({ projects });
      }
    },

    setSelection: (selection) => set({ selection }),
    setHighlightedComponentId: (id) =>
      set((s) => ({ highlightedComponentId: s.highlightedComponentId === id ? null : id })),

    toggleTheme: () =>
      set((s) => {
        const next = s.theme === 'light' ? 'dark' : 'light';
        window.localStorage.setItem('design-for-ai-theme', next);
        return { theme: next };
      }),

    setLocale: (locale) => {
      window.localStorage.setItem('design-for-ai-locale', locale);
      document.documentElement.lang = locale;
      set({ locale });
    },

    setLeftPanelOpen: (open) => set({ leftPanelOpen: open }),
    setLeftTab: (tab) => set({ leftTab: tab, leftPanelOpen: true }),
    setRightPanelOpen: (open) => set({ rightPanelOpen: open }),
    setRightTab: (tab) => set({ rightTab: tab, rightPanelOpen: true }),

    focusOnTarget: (targetType, targetId, noteId) => {
      const project = get().activeProject;
      if (!project) return;

      const getAbsolutePlacementPos = (pl: ScreenPlacement) => {
        if (pl.groupId) {
          const g = project.flowGroups.find((fg) => fg.id === pl.groupId);
          if (g) return { x: g.x + pl.x + 130, y: g.y + pl.y + 140 };
        }
        return { x: pl.x + 130, y: pl.y + 140 };
      };

      if (targetType === 'canvas' && noteId) {
        const note = project.notes.find((n) => n.id === noteId);
        if (note && typeof note.x === 'number' && typeof note.y === 'number') {
          set({
            selection: { type: 'note', id: note.id },
            rightTab: 'inspector',
            rightPanelOpen: true,
            focusRequest: { x: note.x + 110, y: note.y + 60, zoom: 1.05, nonce: Date.now() },
          });
        }
        return;
      }

      if (targetType === 'group' && targetId) {
        const g = project.flowGroups.find((fg) => fg.id === targetId);
        if (g) {
          set({
            selection: { type: 'group', id: g.id },
            rightTab: 'inspector',
            rightPanelOpen: true,
            focusRequest: {
              x: g.x + g.width / 2,
              y: g.y + g.height / 2,
              zoom: 0.85,
              nonce: Date.now(),
            },
          });
        }
        return;
      }

      if (targetType === 'placement' && targetId) {
        const pl = project.placements.find((p) => p.id === targetId);
        if (pl) {
          const pos = getAbsolutePlacementPos(pl);
          set({
            selection: { type: 'placement', id: pl.id, screenId: pl.screenId },
            rightTab: 'inspector',
            rightPanelOpen: true,
            focusRequest: { x: pos.x, y: pos.y, zoom: 1.05, nonce: Date.now() },
          });
        }
        return;
      }

      if (targetType === 'screen' && targetId) {
        const pl = project.placements.find((p) => p.screenId === targetId);
        if (pl) {
          const pos = getAbsolutePlacementPos(pl);
          set({
            selection: { type: 'placement', id: pl.id, screenId: pl.screenId },
            rightTab: 'inspector',
            rightPanelOpen: true,
            focusRequest: { x: pos.x, y: pos.y, zoom: 1.05, nonce: Date.now() },
          });
        }
      }
    },

    undo: () => {
      const { past, activeProject, future } = get();
      if (past.length === 0 || !activeProject) return;
      const previous = past[past.length - 1];
      set({
        activeProject: previous,
        past: past.slice(0, -1),
        future: [activeProject, ...future.slice(0, 49)],
      });
      scheduleSave(get, set);
    },

    redo: () => {
      const { past, activeProject, future } = get();
      if (future.length === 0 || !activeProject) return;
      const next = future[0];
      set({
        activeProject: next,
        past: [...past, activeProject],
        future: future.slice(1),
      });
      scheduleSave(get, set);
    },

    updateProjectMeta: (patch) =>
      mutateProject((d) => {
        Object.assign(d, patch);
      }),

    addFlowGroup: (pos) => {
      const id = genId('grp');
      const dict = getDictionary(get().locale);
      const colors: GroupColor[] = ['blue', 'emerald', 'violet', 'amber', 'rose', 'slate'];
      const currentCount = get().activeProject?.flowGroups.length ?? 0;
      const nextY =
        pos?.y ??
        (currentCount === 0
          ? 60
          : Math.max(...(get().activeProject?.flowGroups.map((g) => g.y + g.height) ?? [0])) + 70);

      mutateProject((d) => {
        d.flowGroups.push({
          id,
          title: formatMessage(dict.canvas.defaultGroupTitle, { n: currentCount + 1 }),
          description: '',
          color: colors[currentCount % colors.length],
          x: pos?.x ?? 60,
          y: nextY,
          width: 780,
          height: 460,
        });
      });
      set({ selection: { type: 'group', id }, rightTab: 'inspector', rightPanelOpen: true });
    },

    updateFlowGroup: (id, patch) =>
      mutateProject((d) => {
        const g = d.flowGroups.find((fg) => fg.id === id);
        if (g) Object.assign(g, patch);
      }),

    moveFlowGroup: (id, x, y, recordHistory = false) =>
      mutateProject(
        (d) => {
          const g = d.flowGroups.find((fg) => fg.id === id);
          if (g) {
            g.x = Math.round(x);
            g.y = Math.round(y);
          }
        },
        { recordHistory },
      ),

    resizeFlowGroup: (id, width, height) =>
      mutateProject(
        (d) => {
          const g = d.flowGroups.find((fg) => fg.id === id);
          if (g) {
            const { minWidth, minHeight } = computeGroupMinBounds(d, id);
            g.width = Math.max(minWidth, Math.round(width));
            g.height = Math.max(minHeight, Math.round(height));
          }
        },
        { recordHistory: true },
      ),

    deleteFlowGroup: (id) => {
      mutateProject((d) => {
        const group = d.flowGroups.find((fg) => fg.id === id);
        if (group) {
          for (const pl of d.placements) {
            if (pl.groupId === id) {
              pl.x += group.x;
              pl.y += group.y;
              pl.groupId = null;
            }
          }
        }
        d.flowGroups = d.flowGroups.filter((fg) => fg.id !== id);
        d.notes = d.notes.filter((n) => !(n.targetType === 'group' && n.targetId === id));
      });
      set({ selection: null });
    },

    addScreen: (platform, pos) => {
      const screenId = genId('scr');
      const placementId = genId('pl');
      const dict = getDictionary(get().locale);
      const existingCount = Object.keys(get().activeProject?.screens ?? {}).length;

      mutateProject((d) => {
        let groupId = pos?.groupId ?? null;
        if (groupId === undefined) groupId = null;
        if (!groupId && get().selection?.type === 'group') {
          groupId = get().selection!.id;
        }

        let x = pos?.x ?? 120 + existingCount * 40;
        let y = pos?.y ?? 140 + existingCount * 24;

        if (groupId) {
          const group = d.flowGroups.find((g) => g.id === groupId);
          if (group) {
            const siblings = d.placements.filter((p) => p.groupId === groupId);
            const widthStep = platform === 'web' ? 420 : 368;
            x = pos?.x ?? 40 + siblings.length * widthStep;
            y = pos?.y ?? 76;
            const neededW = x + (platform === 'web' ? 340 : 270) + 40;
            if (neededW > group.width) group.width = neededW;
          }
        }

        const nameTemplate =
          platform === 'mobile'
            ? dict.canvas.defaultMobileScreen
            : dict.canvas.defaultWebScreen;

        d.screens[screenId] = {
          id: screenId,
          name: formatMessage(nameTemplate, { n: existingCount + 1 }),
          platform,
          route: `/screen-${existingCount + 1}`,
          description: '',
          blocks: [
            { id: genId('blk'), type: 'header', label: dict.canvas.defaultHeaderBlock },
            { id: genId('blk'), type: 'card', label: dict.canvas.defaultContentBlock },
            { id: genId('blk'), type: 'button', label: dict.canvas.defaultButtonBlock },
          ],
        };

        d.placements.push({
          id: placementId,
          screenId,
          groupId,
          x,
          y,
        });
      });

      set({
        selection: { type: 'placement', id: placementId, screenId },
        rightTab: 'inspector',
        rightPanelOpen: true,
      });
    },

    repeatScreenAsInstance: (placementId) => {
      const project = get().activeProject;
      if (!project) return;
      const sourcePl = project.placements.find((p) => p.id === placementId);
      if (!sourcePl) return;
      const newPlacementId = genId('pl');
      const dict = getDictionary(get().locale);

      mutateProject((d) => {
        d.placements.push({
          id: newPlacementId,
          screenId: sourcePl.screenId,
          groupId: sourcePl.groupId ?? null,
          x: sourcePl.x + 310,
          y: sourcePl.y + 30,
          stateLabel: dict.canvas.defaultRepeatState,
        });
      });
      set({
        selection: { type: 'placement', id: newPlacementId, screenId: sourcePl.screenId },
        rightTab: 'inspector',
      });
    },

    detachPlacement: (placementId) => {
      const project = get().activeProject;
      if (!project) return;
      const pl = project.placements.find((p) => p.id === placementId);
      if (!pl) return;
      const origScreen = project.screens[pl.screenId];
      if (!origScreen) return;
      const newScreenId = genId('scr');
      const dict = getDictionary(get().locale);

      mutateProject((d) => {
        const clonedScreen = structuredClone(origScreen);
        clonedScreen.id = newScreenId;
        clonedScreen.name = `${origScreen.name} ${dict.canvas.defaultCopySuffix}`;
        clonedScreen.blocks = clonedScreen.blocks.map((b) => ({ ...b, id: genId('blk') }));
        d.screens[newScreenId] = clonedScreen;
        const targetPl = d.placements.find((p) => p.id === placementId);
        if (targetPl) targetPl.screenId = newScreenId;
      });
      set({
        selection: { type: 'placement', id: placementId, screenId: newScreenId },
      });
    },

    updateScreen: (screenId, patch) =>
      mutateProject((d) => {
        const s = d.screens[screenId];
        if (s) Object.assign(s, patch);
      }),

    updatePlacement: (placementId, patch) =>
      mutateProject((d) => {
        const pl = d.placements.find((p) => p.id === placementId);
        if (pl) Object.assign(pl, patch);
      }),

    movePlacement: (placementId, x, y, groupId, recordHistory = false) =>
      mutateProject(
        (d) => {
          const pl = d.placements.find((p) => p.id === placementId);
          if (pl) {
            pl.x = Math.round(x);
            pl.y = Math.round(y);
            pl.groupId = groupId;
          }
        },
        { recordHistory },
      ),

    deletePlacement: (placementId) => {
      mutateProject((d) => {
        const pl = d.placements.find((p) => p.id === placementId);
        if (!pl) return;
        d.placements = d.placements.filter((p) => p.id !== placementId);
        d.edges = d.edges.filter(
          (e) => e.sourcePlacementId !== placementId && e.targetPlacementId !== placementId,
        );
        const stillUsed = d.placements.some((p) => p.screenId === pl.screenId);
        if (!stillUsed) {
          delete d.screens[pl.screenId];
          d.notes = d.notes.filter(
            (n) => !(n.targetType === 'screen' && n.targetId === pl.screenId),
          );
        }
      });
      set({ selection: null });
    },

    addBlockToScreen: (screenId, type, extra) => {
      const dict = getDictionary(get().locale);
      const blockId = genId('blk');
      mutateProject((d) => {
        const s = d.screens[screenId];
        if (!s) return;
        s.blocks.push({
          id: blockId,
          type,
          label: extra?.label ?? dict.blocks[type]?.defaultLabel ?? type,
          description: extra?.description,
          componentId: extra?.componentId ?? null,
          variant: extra?.variant,
        });
      });
      const sel = get().selection;
      const placementId =
        sel && (sel.type === 'placement' || sel.type === 'block')
          ? sel.type === 'placement'
            ? sel.id
            : sel.placementId
          : get().activeProject?.placements.find((p) => p.screenId === screenId)?.id;
      if (placementId) {
        set({
          selection: { type: 'block', id: blockId, screenId, placementId },
          rightTab: 'inspector',
          rightPanelOpen: true,
        });
      }
    },

    updateBlock: (screenId, blockId, patch) =>
      mutateProject((d) => {
        const blk = d.screens[screenId]?.blocks.find((b) => b.id === blockId);
        if (blk) Object.assign(blk, patch);
      }),

    reorderBlock: (screenId, blockId, direction) =>
      mutateProject((d) => {
        const blocks = d.screens[screenId]?.blocks;
        if (!blocks) return;
        const idx = blocks.findIndex((b) => b.id === blockId);
        if (idx === -1) return;
        const swapWith = direction === 'up' ? idx - 1 : idx + 1;
        if (swapWith < 0 || swapWith >= blocks.length) return;
        [blocks[idx], blocks[swapWith]] = [blocks[swapWith], blocks[idx]];
      }),

    deleteBlock: (screenId, blockId) => {
      mutateProject((d) => {
        const s = d.screens[screenId];
        if (!s) return;
        s.blocks = s.blocks.filter((b) => b.id !== blockId);
        d.edges = d.edges.filter((e) => e.sourceBlockId !== blockId);
      });
      const sel = get().selection;
      if (sel?.type === 'block' && sel.id === blockId) {
        set({ selection: { type: 'placement', id: sel.placementId, screenId } });
      }
    },

    promoteBlockToComponent: (screenId, blockId) => {
      const project = get().activeProject;
      const blk = project?.screens[screenId]?.blocks.find((b) => b.id === blockId);
      if (!blk) return;
      const compId = genId('cmp');
      const dict = getDictionary(get().locale);
      mutateProject((d) => {
        d.components.push({
          id: compId,
          name: blk.label.replace(/\s+/g, '') || 'CustomComponent',
          description:
            blk.description ??
            formatMessage(dict.canvas.defaultComponentDescription, { type: blk.type }),
          baseBlockType: blk.type,
          propsHint: '',
          color: 'violet',
        });
        const target = d.screens[screenId]?.blocks.find((b) => b.id === blockId);
        if (target) target.componentId = compId;
      });
      set({ leftTab: 'components', leftPanelOpen: true });
    },

    addComponent: (input) =>
      mutateProject((d) => {
        d.components.push({
          id: genId('cmp'),
          ...input,
        });
      }),

    updateComponent: (id, patch) =>
      mutateProject((d) => {
        const comp = d.components.find((c) => c.id === id);
        if (comp) Object.assign(comp, patch);
      }),

    deleteComponent: (id) =>
      mutateProject((d) => {
        d.components = d.components.filter((c) => c.id !== id);
        for (const s of Object.values(d.screens)) {
          for (const b of s.blocks) {
            if (b.componentId === id) b.componentId = null;
          }
        }
      }),

    addComponentToScreen: (screenId, componentId) => {
      const comp = get().activeProject?.components.find((c) => c.id === componentId);
      if (!comp) return;
      get().addBlockToScreen(screenId, comp.baseBlockType, {
        label: comp.name,
        description: comp.description,
        componentId: comp.id,
      });
    },

    addEdge: (input) => {
      const id = genId('edge');
      mutateProject((d) => {
        d.edges.push({
          id,
          sourcePlacementId: input.sourcePlacementId,
          sourceBlockId: input.sourceBlockId ?? null,
          targetPlacementId: input.targetPlacementId,
          label: input.label ?? '',
          style: input.style ?? 'solid',
        });
      });
      set({ selection: { type: 'edge', id }, rightTab: 'inspector', rightPanelOpen: true });
    },

    updateEdge: (id, patch) =>
      mutateProject((d) => {
        const edge = d.edges.find((e) => e.id === id);
        if (edge) Object.assign(edge, patch);
      }),

    deleteEdge: (id) => {
      mutateProject((d) => {
        d.edges = d.edges.filter((e) => e.id !== id);
      });
      set({ selection: null });
    },

    addNote: (input) => {
      const id = genId('note');
      mutateProject((d) => {
        const stickyCount = d.notes.filter((n) => n.targetType === 'canvas').length;
        d.notes.push({
          id,
          title: input.title,
          content: input.content,
          status: input.status,
          targetType: input.targetType,
          targetId: input.targetId ?? null,
          x: input.targetType === 'canvas' ? (input.x ?? 120 + stickyCount * 240) : input.x,
          y: input.targetType === 'canvas' ? (input.y ?? 580) : input.y,
          createdAt: new Date().toISOString(),
        });
      });
      if (input.targetType === 'canvas') {
        set({ selection: { type: 'note', id }, rightTab: 'inspector', rightPanelOpen: true });
      }
    },

    updateNote: (id, patch) =>
      mutateProject((d) => {
        const note = d.notes.find((n) => n.id === id);
        if (note) Object.assign(note, patch);
      }),

    moveNote: (id, x, y, recordHistory = false) =>
      mutateProject(
        (d) => {
          const note = d.notes.find((n) => n.id === id);
          if (note) {
            note.x = Math.round(x);
            note.y = Math.round(y);
          }
        },
        { recordHistory },
      ),

    deleteNote: (id) => {
      mutateProject((d) => {
        d.notes = d.notes.filter((n) => n.id !== id);
      });
      const sel = get().selection;
      if (sel?.type === 'note' && sel.id === id) {
        set({ selection: null });
      }
    },

    applyAiActions: (actions) => {
      const current = get().activeProject;
      if (!current || actions.length === 0) return [];
      const { project: next, summary } = applyCanvasActions(current, actions, get().locale);
      const past = [...get().past.slice(-49), current];
      set({ activeProject: next, past, future: [] });
      scheduleSave(get, set);
      return summary;
    },
  };
});
