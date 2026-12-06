import { useState } from 'react';
import {
  GroupColor,
  NoteStatus,
  ScreenPlatform,
  UIBlockType,
  UI_BLOCK_CATALOG,
} from '@design-for-ai/shared';
import {
  ArrowDown,
  ArrowUp,
  Component,
  CopyPlus,
  HelpCircle,
  Trash2,
  Unlink,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { useAppStore } from '../../store/useAppStore';

const GROUP_COLOR_DOTS: Array<{ id: GroupColor; dot: string }> = [
  { id: 'blue', dot: 'bg-blue-500' },
  { id: 'emerald', dot: 'bg-emerald-500' },
  { id: 'violet', dot: 'bg-violet-500' },
  { id: 'amber', dot: 'bg-amber-500' },
  { id: 'rose', dot: 'bg-rose-500' },
  { id: 'slate', dot: 'bg-slate-500' },
];

export function InspectorPanel() {
  const { dict, fmt } = useI18n();
  const project = useAppStore((s) => s.activeProject);
  const selection = useAppStore((s) => s.selection);

  const updateProjectMeta = useAppStore((s) => s.updateProjectMeta);
  const updateFlowGroup = useAppStore((s) => s.updateFlowGroup);
  const deleteFlowGroup = useAppStore((s) => s.deleteFlowGroup);

  const updateScreen = useAppStore((s) => s.updateScreen);
  const updatePlacement = useAppStore((s) => s.updatePlacement);
  const repeatScreenAsInstance = useAppStore((s) => s.repeatScreenAsInstance);
  const detachPlacement = useAppStore((s) => s.detachPlacement);
  const deletePlacement = useAppStore((s) => s.deletePlacement);

  const updateBlock = useAppStore((s) => s.updateBlock);
  const reorderBlock = useAppStore((s) => s.reorderBlock);
  const deleteBlock = useAppStore((s) => s.deleteBlock);
  const promoteBlockToComponent = useAppStore((s) => s.promoteBlockToComponent);

  const updateEdge = useAppStore((s) => s.updateEdge);
  const deleteEdge = useAppStore((s) => s.deleteEdge);

  const addNote = useAppStore((s) => s.addNote);
  const updateNote = useAppStore((s) => s.updateNote);
  const deleteNote = useAppStore((s) => s.deleteNote);

  const [quickNote, setQuickNote] = useState('');

  if (!project) return null;

  const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
  const labelClass = 'block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1';

  if (!selection) {
    return (
      <div className="space-y-4 p-3.5">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {dict.inspector.projectSettings}
          </h3>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {dict.inspector.projectSettingsHint}
          </p>
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.projectName}</label>
          <input
            value={project.name}
            onChange={(e) => updateProjectMeta({ name: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.projectDescription}</label>
          <textarea
            rows={4}
            value={project.description}
            onChange={(e) => updateProjectMeta({ description: e.target.value })}
            placeholder={dict.inspector.projectDescriptionPlaceholder}
            className={`${inputClass} resize-none`}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center dark:bg-slate-800/60">
          <div>
            <div className="text-base font-bold text-slate-800 dark:text-slate-100">
              {project.flowGroups.length}
            </div>
            <div className="text-[10px] text-slate-400">{dict.inspector.statsGroups}</div>
          </div>
          <div>
            <div className="text-base font-bold text-slate-800 dark:text-slate-100">
              {Object.keys(project.screens).length}
            </div>
            <div className="text-[10px] text-slate-400">{dict.inspector.statsScreens}</div>
          </div>
          <div>
            <div className="text-base font-bold text-amber-600 dark:text-amber-400">
              {project.notes.filter((n) => n.status === 'open_question').length}
            </div>
            <div className="text-[10px] text-slate-400">{dict.inspector.statsOpenQuestions}</div>
          </div>
        </div>
      </div>
    );
  }

  if (selection.type === 'group') {
    const group = project.flowGroups.find((g) => g.id === selection.id);
    if (!group) return null;

    return (
      <div className="space-y-4 p-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            {dict.inspector.flowGroup}
          </h3>
          <button
            type="button"
            onClick={() => deleteFlowGroup(group.id)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {dict.inspector.delete}
          </button>
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.groupTitle}</label>
          <input
            value={group.title}
            onChange={(e) => updateFlowGroup(group.id, { title: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.groupDescription}</label>
          <textarea
            rows={3}
            value={group.description ?? ''}
            onChange={(e) => updateFlowGroup(group.id, { description: e.target.value })}
            placeholder={dict.inspector.groupDescriptionPlaceholder}
            className={`${inputClass} resize-none`}
          />
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.color}</label>
          <div className="flex flex-wrap gap-1.5">
            {GROUP_COLOR_DOTS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => updateFlowGroup(group.id, { color: c.id })}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium ${
                  group.color === c.id
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
                {dict.colors[c.id]}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (selection.type === 'placement') {
    const placement = project.placements.find((p) => p.id === selection.id);
    const screen = placement ? project.screens[placement.screenId] : null;
    if (!placement || !screen) return null;

    const repeatCount = project.placements.filter((p) => p.screenId === screen.id).length;
    const screenNotes = project.notes.filter(
      (n) =>
        (n.targetType === 'screen' && n.targetId === screen.id) ||
        (n.targetType === 'placement' && n.targetId === placement.id),
    );

    return (
      <div className="space-y-4 p-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {dict.inspector.screenSettings}
          </h3>
          <button
            type="button"
            onClick={() => deletePlacement(placement.id)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {dict.inspector.delete}
          </button>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => repeatScreenAsInstance(placement.id)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
          >
            <CopyPlus className="h-3.5 w-3.5" />
            {dict.inspector.repeatInFlow}
          </button>
          {repeatCount > 1 && (
            <button
              type="button"
              onClick={() => detachPlacement(placement.id)}
              title={dict.inspector.detachInstanceTitle}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
            >
              <Unlink className="h-3.5 w-3.5" />
              {dict.inspector.detachInstance}
            </button>
          )}
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.screenName}</label>
          <input
            value={screen.name}
            onChange={(e) => updateScreen(screen.id, { name: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelClass}>{dict.inspector.platform}</label>
            <select
              value={screen.platform}
              onChange={(e) =>
                updateScreen(screen.id, { platform: e.target.value as ScreenPlatform })
              }
              className={inputClass}
            >
              <option value="mobile">{dict.inspector.platformMobile}</option>
              <option value="web">{dict.inspector.platformWeb}</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>{dict.inspector.routePath}</label>
            <input
              value={screen.route ?? ''}
              onChange={(e) => updateScreen(screen.id, { route: e.target.value })}
              placeholder="/login"
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.stateLabel}</label>
          <input
            value={placement.stateLabel ?? ''}
            onChange={(e) => updatePlacement(placement.id, { stateLabel: e.target.value })}
            placeholder={dict.inspector.stateLabelPlaceholder}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.screenAiNote}</label>
          <textarea
            rows={3}
            value={screen.description ?? ''}
            onChange={(e) => updateScreen(screen.id, { description: e.target.value })}
            placeholder={dict.inspector.screenAiNotePlaceholder}
            className={`${inputClass} resize-none`}
          />
        </div>

        <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <HelpCircle className="h-3.5 w-3.5 text-amber-500" />
            <span>{fmt(dict.inspector.screenNotesHeading, { count: screenNotes.length })}</span>
          </div>

          {screenNotes.map((n) => (
            <div
              key={n.id}
              className="flex items-start justify-between gap-2 rounded-lg border border-amber-200/80 bg-amber-50/60 p-2 text-[11px] dark:border-amber-800/50 dark:bg-amber-950/30"
            >
              <span className="text-slate-700 dark:text-slate-200">{n.content}</span>
              <button
                type="button"
                onClick={() => deleteNote(n.id)}
                className="text-slate-400 hover:text-rose-500"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}

          <div className="flex gap-1.5">
            <input
              value={quickNote}
              onChange={(e) => setQuickNote(e.target.value)}
              placeholder={dict.inspector.addNotePlaceholder}
              className={inputClass}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && quickNote.trim()) {
                  addNote({
                    title: screen.name,
                    content: quickNote.trim(),
                    status: 'open_question',
                    targetType: 'screen',
                    targetId: screen.id,
                  });
                  setQuickNote('');
                }
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (!quickNote.trim()) return;
                addNote({
                  title: screen.name,
                  content: quickNote.trim(),
                  status: 'open_question',
                  targetType: 'screen',
                  targetId: screen.id,
                });
                setQuickNote('');
              }}
              className="shrink-0 rounded-lg bg-amber-500 px-2.5 text-xs font-semibold text-white hover:bg-amber-600"
            >
              {dict.leftPanel.addButton}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (selection.type === 'block') {
    const screen = project.screens[selection.screenId];
    const block = screen?.blocks.find((b) => b.id === selection.id);
    if (!screen || !block) return null;

    return (
      <div className="space-y-4 p-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {fmt(dict.inspector.uiBlockHeading, { screen: screen.name })}
          </h3>
          <button
            type="button"
            onClick={() => deleteBlock(screen.id, block.id)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {dict.inspector.delete}
          </button>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => reorderBlock(screen.id, block.id, 'up')}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1 text-[11px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
          >
            <ArrowUp className="h-3 w-3" /> {dict.inspector.moveUp}
          </button>
          <button
            type="button"
            onClick={() => reorderBlock(screen.id, block.id, 'down')}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1 text-[11px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
          >
            <ArrowDown className="h-3 w-3" /> {dict.inspector.moveDown}
          </button>
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.blockLabel}</label>
          <input
            value={block.label}
            onChange={(e) => updateBlock(screen.id, block.id, { label: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.blockType}</label>
          <select
            value={block.type}
            onChange={(e) =>
              updateBlock(screen.id, block.id, { type: e.target.value as UIBlockType })
            }
            className={inputClass}
          >
            {UI_BLOCK_CATALOG.map((item) => (
              <option key={item.type} value={item.type}>
                {dict.blocks[item.type].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.blockAiNote}</label>
          <textarea
            rows={3}
            value={block.description ?? ''}
            onChange={(e) => updateBlock(screen.id, block.id, { description: e.target.value })}
            placeholder={dict.inspector.blockAiNotePlaceholder}
            className={`${inputClass} resize-none`}
          />
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.componentLink}</label>
          <select
            value={block.componentId ?? ''}
            onChange={(e) =>
              updateBlock(screen.id, block.id, { componentId: e.target.value || null })
            }
            className={inputClass}
          >
            <option value="">{dict.inspector.noComponentLink}</option>
            {project.components.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {!block.componentId && (
          <button
            type="button"
            onClick={() => promoteBlockToComponent(screen.id, block.id)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-violet-600 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
          >
            <Component className="h-3.5 w-3.5" />
            {dict.inspector.makeReusableComponent}
          </button>
        )}
      </div>
    );
  }

  if (selection.type === 'edge') {
    const edge = project.edges.find((e) => e.id === selection.id);
    if (!edge) return null;

    return (
      <div className="space-y-4 p-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {dict.inspector.flowEdgeHeading}
          </h3>
          <button
            type="button"
            onClick={() => deleteEdge(edge.id)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {dict.inspector.delete}
          </button>
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.edgeLabel}</label>
          <input
            value={edge.label ?? ''}
            onChange={(e) => updateEdge(edge.id, { label: e.target.value })}
            placeholder={dict.inspector.edgeLabelPlaceholder}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.edgeCondition}</label>
          <input
            value={edge.condition ?? ''}
            onChange={(e) => updateEdge(edge.id, { condition: e.target.value })}
            placeholder={dict.inspector.edgeConditionPlaceholder}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.edgeType}</label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateEdge(edge.id, { style: 'solid' })}
              className={`rounded-lg border py-1.5 text-xs font-medium ${
                edge.style === 'solid'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {dict.inspector.edgeSolid}
            </button>
            <button
              type="button"
              onClick={() => updateEdge(edge.id, { style: 'dashed' })}
              className={`rounded-lg border py-1.5 text-xs font-medium ${
                edge.style === 'dashed'
                  ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {dict.inspector.edgeDashed}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (selection.type === 'note') {
    const note = project.notes.find((n) => n.id === selection.id);
    if (!note) return null;

    return (
      <div className="space-y-4 p-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            {dict.inspector.noteHeading}
          </h3>
          <button
            type="button"
            onClick={() => deleteNote(note.id)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {dict.inspector.delete}
          </button>
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.status}</label>
          <select
            value={note.status}
            onChange={(e) => updateNote(note.id, { status: e.target.value as NoteStatus })}
            className={inputClass}
          >
            <option value="open_question">{dict.inspector.statusOpenQuestion}</option>
            <option value="note">{dict.inspector.statusNote}</option>
            <option value="resolved">{dict.inspector.statusResolved}</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.title}</label>
          <input
            value={note.title ?? ''}
            onChange={(e) => updateNote(note.id, { title: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>{dict.inspector.content}</label>
          <textarea
            rows={5}
            value={note.content}
            onChange={(e) => updateNote(note.id, { content: e.target.value })}
            className={`${inputClass} resize-none`}
          />
        </div>
      </div>
    );
  }

  return null;
}
