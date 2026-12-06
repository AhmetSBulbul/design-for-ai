import { z } from 'zod';
import { syncFlowGroupBounds } from './layout.js';
import {
  FlowEdgeStyleSchema,
  GroupColorSchema,
  Locale,
  NoteStatusSchema,
  NoteTargetTypeSchema,
  Project,
  ScreenPlatformSchema,
  UIBlockTypeSchema,
} from './schema.js';

const ActionBlockInputSchema = z.object({
  id: z.string().optional(),
  type: UIBlockTypeSchema,
  label: z.string().min(1),
  description: z.string().optional(),
  componentId: z.string().nullable().optional(),
  variant: z.string().optional(),
});

export const CanvasActionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('add_flow_group'),
    id: z.string().optional(),
    title: z.string().min(1),
    description: z.string().optional(),
    color: GroupColorSchema.optional(),
    x: z.number().optional(),
    y: z.number().optional(),
    width: z.number().optional(),
    height: z.number().optional(),
  }),
  z.object({
    type: z.literal('add_screen'),
    screenId: z.string().optional(),
    placementId: z.string().optional(),
    name: z.string().min(1),
    platform: ScreenPlatformSchema.default('mobile'),
    route: z.string().optional(),
    description: z.string().optional(),
    groupId: z.string().nullable().optional(),
    stateLabel: z.string().optional(),
    x: z.number().optional(),
    y: z.number().optional(),
    blocks: z.array(ActionBlockInputSchema).optional(),
  }),
  z.object({
    type: z.literal('add_screen_instance'),
    placementId: z.string().optional(),
    screenId: z.string().min(1),
    groupId: z.string().nullable().optional(),
    stateLabel: z.string().optional(),
    instanceNote: z.string().optional(),
    x: z.number().optional(),
    y: z.number().optional(),
  }),
  z.object({
    type: z.literal('update_screen'),
    screenId: z.string().min(1),
    name: z.string().optional(),
    route: z.string().optional(),
    description: z.string().optional(),
    platform: ScreenPlatformSchema.optional(),
  }),
  z.object({
    type: z.literal('add_block'),
    screenId: z.string().min(1),
    blockId: z.string().optional(),
    blockType: UIBlockTypeSchema,
    label: z.string().min(1),
    description: z.string().optional(),
    componentId: z.string().nullable().optional(),
    variant: z.string().optional(),
  }),
  z.object({
    type: z.literal('connect_flow'),
    id: z.string().optional(),
    sourcePlacementId: z.string().min(1),
    sourceBlockId: z.string().nullable().optional(),
    targetPlacementId: z.string().min(1),
    label: z.string().optional(),
    condition: z.string().optional(),
    style: FlowEdgeStyleSchema.optional(),
  }),
  z.object({
    type: z.literal('add_component'),
    id: z.string().optional(),
    name: z.string().min(1),
    description: z.string().optional(),
    baseBlockType: UIBlockTypeSchema.default('card'),
    propsHint: z.string().optional(),
    color: GroupColorSchema.optional(),
  }),
  z.object({
    type: z.literal('add_note'),
    id: z.string().optional(),
    title: z.string().optional(),
    content: z.string().min(1),
    status: NoteStatusSchema.default('open_question'),
    targetType: NoteTargetTypeSchema.default('canvas'),
    targetId: z.string().nullable().optional(),
    x: z.number().optional(),
    y: z.number().optional(),
  }),
  z.object({
    type: z.literal('resolve_note'),
    noteId: z.string().min(1),
    resolution: z.string().optional(),
  }),
]);

export type CanvasAction = z.infer<typeof CanvasActionSchema>;

export const CanvasActionBatchSchema = z.object({
  actions: z.array(CanvasActionSchema),
});

function genId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${rand}`;
}

export function applyCanvasActions(
  current: Project,
  actions: CanvasAction[],
  locale: Locale = 'en',
): { project: Project; summary: string[] } {
  const next: Project = structuredClone(current);
  const summary: string[] = [];
  const isTr = locale === 'tr';

  const screenToPlacement = new Map<string, string>();
  for (const p of next.placements) {
    if (!screenToPlacement.has(p.screenId)) {
      screenToPlacement.set(p.screenId, p.id);
    }
  }

  const nextGroupY = () => {
    if (next.flowGroups.length === 0) return 60;
    const maxBottom = Math.max(...next.flowGroups.map((g) => g.y + g.height));
    return maxBottom + 80;
  };

  const placeInsideGroup = (groupId: string | null | undefined, platform: 'web' | 'mobile') => {
    const cardWidth = platform === 'web' ? 320 : 248;
    const gap = 120;
    if (groupId) {
      const group = next.flowGroups.find((g) => g.id === groupId);
      if (group) {
        const siblings = next.placements.filter((p) => p.groupId === groupId);
        const x = 40 + siblings.length * (cardWidth + gap);
        const y = 76;
        const neededWidth = x + cardWidth + 50;
        if (neededWidth > group.width) {
          group.width = neededWidth;
        }
        if (group.height < 480) {
          group.height = 480;
        }
        return { x, y };
      }
    }
    const ungrouped = next.placements.filter((p) => !p.groupId);
    return {
      x: 80 + ungrouped.length * (cardWidth + gap),
      y: nextGroupY(),
    };
  };

  const resolvePlacementId = (idOrScreenId: string): string | null => {
    if (next.placements.some((p) => p.id === idOrScreenId)) {
      return idOrScreenId;
    }
    const mapped = screenToPlacement.get(idOrScreenId);
    if (mapped) return mapped;
    const byName = Object.values(next.screens).find(
      (s) => s.name.toLowerCase() === idOrScreenId.toLowerCase(),
    );
    if (byName) {
      return screenToPlacement.get(byName.id) ?? null;
    }
    return null;
  };

  for (const action of actions) {
    switch (action.type) {
      case 'add_flow_group': {
        const id = action.id || genId('grp');
        const exists = next.flowGroups.find((g) => g.id === id);
        if (exists) {
          exists.title = action.title;
          if (action.description !== undefined) exists.description = action.description;
          summary.push(
            isTr ? `Akış grubu güncellendi: ${action.title}` : `Updated flow group: ${action.title}`,
          );
          break;
        }
        const y = action.y ?? nextGroupY();
        const x = action.x ?? 60;
        next.flowGroups.push({
          id,
          title: action.title,
          description: action.description,
          color: action.color ?? 'blue',
          x,
          y,
          width: action.width ?? 820,
          height: action.height ?? 500,
        });
        summary.push(isTr ? `Akış grubu eklendi: ${action.title}` : `Added flow group: ${action.title}`);
        break;
      }

      case 'add_screen': {
        const screenId = action.screenId || genId('scr');
        const placementId = action.placementId || genId('pl');
        const blocks = (action.blocks ?? []).map((b) => ({
          id: b.id || genId('blk'),
          type: b.type,
          label: b.label,
          description: b.description,
          componentId: b.componentId ?? null,
          variant: b.variant,
        }));

        next.screens[screenId] = {
          id: screenId,
          name: action.name,
          platform: action.platform,
          route: action.route,
          description: action.description,
          blocks,
        };

        const validGroupId =
          action.groupId && next.flowGroups.some((g) => g.id === action.groupId)
            ? action.groupId
            : null;

        const autoPos = placeInsideGroup(validGroupId, action.platform);
        next.placements.push({
          id: placementId,
          screenId,
          groupId: validGroupId,
          x: action.x ?? autoPos.x,
          y: action.y ?? autoPos.y,
          stateLabel: action.stateLabel,
        });
        screenToPlacement.set(screenId, placementId);
        summary.push(
          isTr
            ? `Ekran eklendi: ${action.name} (${action.platform})`
            : `Added screen: ${action.name} (${action.platform})`,
        );
        break;
      }

      case 'add_screen_instance': {
        const screen = next.screens[action.screenId];
        if (!screen) break;
        const placementId = action.placementId || genId('pl');
        const validGroupId =
          action.groupId && next.flowGroups.some((g) => g.id === action.groupId)
            ? action.groupId
            : null;
        const autoPos = placeInsideGroup(validGroupId, screen.platform);
        next.placements.push({
          id: placementId,
          screenId: screen.id,
          groupId: validGroupId,
          x: action.x ?? autoPos.x,
          y: action.y ?? autoPos.y,
          stateLabel: action.stateLabel,
          instanceNote: action.instanceNote,
        });
        summary.push(
          isTr ? `Ekran referansı eklendi: ${screen.name}` : `Added screen instance: ${screen.name}`,
        );
        break;
      }

      case 'update_screen': {
        const screen = next.screens[action.screenId];
        if (!screen) break;
        if (action.name) screen.name = action.name;
        if (action.route !== undefined) screen.route = action.route;
        if (action.description !== undefined) screen.description = action.description;
        if (action.platform) screen.platform = action.platform;
        summary.push(isTr ? `Ekran güncellendi: ${screen.name}` : `Updated screen: ${screen.name}`);
        break;
      }

      case 'add_block': {
        const screen = next.screens[action.screenId];
        if (!screen) break;
        screen.blocks.push({
          id: action.blockId || genId('blk'),
          type: action.blockType,
          label: action.label,
          description: action.description,
          componentId: action.componentId ?? null,
          variant: action.variant,
        });
        summary.push(
          isTr
            ? `Blok eklendi (${screen.name}): ${action.label}`
            : `Added block (${screen.name}): ${action.label}`,
        );
        break;
      }

      case 'connect_flow': {
        const sourceId = resolvePlacementId(action.sourcePlacementId);
        const targetId = resolvePlacementId(action.targetPlacementId);
        if (!sourceId || !targetId) break;
        const id = action.id || genId('edge');
        next.edges.push({
          id,
          sourcePlacementId: sourceId,
          sourceBlockId: action.sourceBlockId ?? null,
          targetPlacementId: targetId,
          label: action.label,
          condition: action.condition,
          style: action.style ?? 'solid',
        });
        const srcScreen =
          next.screens[next.placements.find((p) => p.id === sourceId)?.screenId ?? ''];
        const tgtScreen =
          next.screens[next.placements.find((p) => p.id === targetId)?.screenId ?? ''];
        summary.push(
          isTr
            ? `Akış bağlandı: ${srcScreen?.name ?? sourceId} → ${tgtScreen?.name ?? targetId}`
            : `Connected flow: ${srcScreen?.name ?? sourceId} → ${tgtScreen?.name ?? targetId}`,
        );
        break;
      }

      case 'add_component': {
        const id = action.id || genId('cmp');
        if (next.components.some((c) => c.id === id)) break;
        next.components.push({
          id,
          name: action.name,
          description: action.description,
          baseBlockType: action.baseBlockType,
          propsHint: action.propsHint,
          color: action.color ?? 'violet',
        });
        summary.push(
          isTr ? `Komponent eklendi: ${action.name}` : `Added component: ${action.name}`,
        );
        break;
      }

      case 'add_note': {
        const id = action.id || genId('note');
        const stickyCount = next.notes.filter((n) => n.targetType === 'canvas').length;
        next.notes.push({
          id,
          title: action.title,
          content: action.content,
          status: action.status,
          targetType: action.targetType,
          targetId: action.targetId ?? null,
          x: action.targetType === 'canvas' ? (action.x ?? 80 + stickyCount * 240) : action.x,
          y: action.targetType === 'canvas' ? (action.y ?? nextGroupY()) : action.y,
          createdAt: new Date().toISOString(),
        });
        const label = action.title ?? action.content.slice(0, 40);
        summary.push(
          action.status === 'open_question'
            ? isTr
              ? `Açık soru eklendi: ${label}`
              : `Added open question: ${label}`
            : isTr
              ? `Not eklendi: ${label}`
              : `Added note: ${label}`,
        );
        break;
      }

      case 'resolve_note': {
        const note = next.notes.find((n) => n.id === action.noteId);
        if (!note) break;
        note.status = 'resolved';
        if (action.resolution) {
          note.content = `${note.content}\n[${isTr ? 'Karar' : 'Decision'}]: ${action.resolution}`;
        }
        summary.push(
          isTr ? `Not çözüldü: ${note.title ?? note.id}` : `Resolved note: ${note.title ?? note.id}`,
        );
        break;
      }
    }
  }

  syncFlowGroupBounds(next);
  next.updatedAt = new Date().toISOString();
  return { project: next, summary };
}
