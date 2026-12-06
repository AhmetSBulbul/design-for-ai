import { z } from 'zod';

export const PlatformSchema = z.enum(['web', 'mobile', 'both']);
export type Platform = z.infer<typeof PlatformSchema>;

export const ScreenPlatformSchema = z.enum(['web', 'mobile']);
export type ScreenPlatform = z.infer<typeof ScreenPlatformSchema>;

export const GroupColorSchema = z.enum([
  'slate',
  'blue',
  'emerald',
  'amber',
  'violet',
  'rose',
]);
export type GroupColor = z.infer<typeof GroupColorSchema>;

export const UIBlockTypeSchema = z.enum([
  'header',
  'nav',
  'sidebar',
  'button',
  'input',
  'card',
  'list',
  'modal',
  'text',
  'image',
  'badge',
  'state',
  'section',
]);
export type UIBlockType = z.infer<typeof UIBlockTypeSchema>;

export const UIBlockSchema = z.object({
  id: z.string().min(1),
  type: UIBlockTypeSchema,
  label: z.string().min(1),
  description: z.string().optional(),
  componentId: z.string().nullable().optional(),
  variant: z.string().optional(),
});
export type UIBlock = z.infer<typeof UIBlockSchema>;

export const ScreenSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  platform: ScreenPlatformSchema,
  route: z.string().optional(),
  description: z.string().optional(),
  blocks: z.array(UIBlockSchema).default([]),
});
export type Screen = z.infer<typeof ScreenSchema>;

export const FlowGroupSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  color: GroupColorSchema.default('blue'),
  x: z.number(),
  y: z.number(),
  width: z.number().min(200).default(760),
  height: z.number().min(180).default(460),
});
export type FlowGroup = z.infer<typeof FlowGroupSchema>;

export const ScreenPlacementSchema = z.object({
  id: z.string().min(1),
  screenId: z.string().min(1),
  groupId: z.string().nullable().optional(),
  x: z.number(),
  y: z.number(),
  stateLabel: z.string().optional(),
  instanceNote: z.string().optional(),
});
export type ScreenPlacement = z.infer<typeof ScreenPlacementSchema>;

export const FlowEdgeStyleSchema = z.enum(['solid', 'dashed']);
export type FlowEdgeStyle = z.infer<typeof FlowEdgeStyleSchema>;

export const FlowEdgeSchema = z.object({
  id: z.string().min(1),
  sourcePlacementId: z.string().min(1),
  sourceBlockId: z.string().nullable().optional(),
  targetPlacementId: z.string().min(1),
  label: z.string().optional(),
  condition: z.string().optional(),
  style: FlowEdgeStyleSchema.default('solid'),
});
export type FlowEdge = z.infer<typeof FlowEdgeSchema>;

export const ComponentDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  baseBlockType: UIBlockTypeSchema.default('card'),
  propsHint: z.string().optional(),
  color: GroupColorSchema.default('violet'),
});
export type ComponentDef = z.infer<typeof ComponentDefSchema>;

export const NoteStatusSchema = z.enum(['note', 'open_question', 'resolved']);
export type NoteStatus = z.infer<typeof NoteStatusSchema>;

export const NoteTargetTypeSchema = z.enum([
  'canvas',
  'group',
  'screen',
  'placement',
  'block',
  'edge',
]);
export type NoteTargetType = z.infer<typeof NoteTargetTypeSchema>;

export const NoteItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().optional(),
  content: z.string().min(1),
  status: NoteStatusSchema.default('note'),
  targetType: NoteTargetTypeSchema.default('canvas'),
  targetId: z.string().nullable().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  createdAt: z.string(),
});
export type NoteItem = z.infer<typeof NoteItemSchema>;

export const ProjectSchema = z.object({
  schemaVersion: z.literal('1.0').default('1.0'),
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  platform: PlatformSchema.default('both'),
  createdAt: z.string(),
  updatedAt: z.string(),
  flowGroups: z.array(FlowGroupSchema).default([]),
  screens: z.record(z.string(), ScreenSchema).default({}),
  placements: z.array(ScreenPlacementSchema).default([]),
  edges: z.array(FlowEdgeSchema).default([]),
  components: z.array(ComponentDefSchema).default([]),
  notes: z.array(NoteItemSchema).default([]),
});
export type Project = z.infer<typeof ProjectSchema>;

export const ProjectSummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  platform: PlatformSchema,
  updatedAt: z.string(),
  screenCount: z.number(),
  groupCount: z.number(),
  openQuestionCount: z.number(),
});
export type ProjectSummary = z.infer<typeof ProjectSummarySchema>;

export const AiProviderIdSchema = z.enum(['agy', 'claude', 'codex']);
export type AiProviderId = z.infer<typeof AiProviderIdSchema>;

export const ProviderStatusSchema = z.object({
  id: AiProviderIdSchema,
  name: z.string(),
  command: z.string(),
  available: z.boolean(),
  supportedInV1: z.boolean(),
  path: z.string().nullable().optional(),
});
export type ProviderStatus = z.infer<typeof ProviderStatusSchema>;

export const LocaleSchema = z.enum(['en', 'tr']);
export type Locale = z.infer<typeof LocaleSchema>;

export const UI_BLOCK_CATALOG: Array<{
  type: UIBlockType;
  label: string;
  defaultLabel: string;
  category: 'layout' | 'content';
}> = [
  { type: 'header', label: 'Header / AppBar', defaultLabel: 'Top Header', category: 'layout' },
  { type: 'nav', label: 'Tab Bar / Nav', defaultLabel: 'Bottom Navigation', category: 'layout' },
  { type: 'sidebar', label: 'Sidebar / Drawer', defaultLabel: 'Sidebar Menu', category: 'layout' },
  { type: 'section', label: 'Section / Box', defaultLabel: 'Section', category: 'layout' },
  { type: 'modal', label: 'Modal / Sheet', defaultLabel: 'Confirmation Modal', category: 'layout' },
  { type: 'button', label: 'Button', defaultLabel: 'Continue', category: 'content' },
  { type: 'input', label: 'Input / Form', defaultLabel: 'Text Input', category: 'content' },
  { type: 'card', label: 'Card', defaultLabel: 'Content Card', category: 'content' },
  { type: 'list', label: 'List / Table', defaultLabel: 'Item List', category: 'content' },
  { type: 'text', label: 'Text / Heading', defaultLabel: 'Description Text', category: 'content' },
  { type: 'image', label: 'Image / Media', defaultLabel: 'Media Placeholder', category: 'content' },
  { type: 'badge', label: 'Badge / Tag', defaultLabel: 'Status Badge', category: 'content' },
  { type: 'state', label: 'Empty / Loading', defaultLabel: 'Empty State', category: 'content' },
];
