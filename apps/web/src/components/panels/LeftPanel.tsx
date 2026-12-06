import { useState } from 'react';
import { UIBlockType, UI_BLOCK_CATALOG } from '@design-for-ai/shared';
import {
  Box,
  CheckCircle2,
  Component,
  Eye,
  HelpCircle,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { useAppStore } from '../../store/useAppStore';

export function LeftPanel() {
  const { dict, fmt } = useI18n();
  const project = useAppStore((s) => s.activeProject);
  const leftPanelOpen = useAppStore((s) => s.leftPanelOpen);
  const leftTab = useAppStore((s) => s.leftTab);
  const setLeftTab = useAppStore((s) => s.setLeftTab);
  const selection = useAppStore((s) => s.selection);

  const addBlockToScreen = useAppStore((s) => s.addBlockToScreen);
  const addComponent = useAppStore((s) => s.addComponent);
  const addComponentToScreen = useAppStore((s) => s.addComponentToScreen);
  const deleteComponent = useAppStore((s) => s.deleteComponent);
  const highlightedComponentId = useAppStore((s) => s.highlightedComponentId);
  const setHighlightedComponentId = useAppStore((s) => s.setHighlightedComponentId);

  const updateNote = useAppStore((s) => s.updateNote);
  const addNote = useAppStore((s) => s.addNote);
  const focusOnTarget = useAppStore((s) => s.focusOnTarget);

  const [newCompName, setNewCompName] = useState('');
  const [newCompType, setNewCompType] = useState<UIBlockType>('card');
  const [newQTitle, setNewQTitle] = useState('');
  const [newQContent, setNewQContent] = useState('');

  if (!leftPanelOpen || !project) return null;

  const activeScreenId =
    selection?.type === 'placement' || selection?.type === 'block' ? selection.screenId : null;

  const openQuestions = project.notes.filter((n) => n.status === 'open_question');
  const otherNotes = project.notes.filter((n) => n.status !== 'open_question');

  const countComponentUsage = (compId: string) =>
    Object.values(project.screens).filter((s) => s.blocks.some((b) => b.componentId === compId))
      .length;

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1 border-b border-slate-200/80 p-1.5 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setLeftTab('blocks')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            leftTab === 'blocks'
              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-200'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Box className="h-3.5 w-3.5" />
          <span>{dict.leftPanel.tabs.blocks}</span>
        </button>

        <button
          type="button"
          onClick={() => setLeftTab('components')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            leftTab === 'components'
              ? 'bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-200'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Component className="h-3.5 w-3.5" />
          <span>{dict.leftPanel.tabs.components}</span>
        </button>

        <button
          type="button"
          onClick={() => setLeftTab('questions')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            leftTab === 'questions'
              ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>{dict.leftPanel.tabs.questions}</span>
          {openQuestions.length > 0 && (
            <span className="rounded-full bg-amber-200 px-1.5 text-[10px] font-bold text-amber-900 dark:bg-amber-800 dark:text-amber-100">
              {openQuestions.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {leftTab === 'blocks' && (
          <div className="space-y-4">
            <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] leading-relaxed text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              {dict.leftPanel.blocksHintPrefix}
            </p>

            {(['layout', 'content'] as const).map((cat) => (
              <div key={cat} className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {cat === 'layout' ? dict.leftPanel.layoutBlocks : dict.leftPanel.contentBlocks}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {UI_BLOCK_CATALOG.filter((b) => b.category === cat).map((item) => (
                    <div
                      key={item.type}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/design-for-ai-block', item.type);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => {
                        if (activeScreenId) {
                          addBlockToScreen(activeScreenId, item.type);
                        }
                      }}
                      className="flex cursor-grab items-center justify-between rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 active:cursor-grabbing dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-indigo-500/60"
                    >
                      <span>{dict.blocks[item.type].label}</span>
                      <span className="font-mono text-[10px] text-slate-400">{item.type}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {leftTab === 'components' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCompName.trim()) return;
                addComponent({
                  name: newCompName.trim(),
                  baseBlockType: newCompType,
                  description: '',
                  propsHint: '',
                  color: 'violet',
                });
                setNewCompName('');
              }}
              className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-700/80 dark:bg-slate-800/60"
            >
              <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                {dict.leftPanel.newComponentHeading}
              </div>
              <input
                value={newCompName}
                onChange={(e) => setNewCompName(e.target.value)}
                placeholder={dict.leftPanel.componentPlaceholder}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <div className="flex gap-1.5">
                <select
                  value={newCompType}
                  onChange={(e) => setNewCompType(e.target.value as UIBlockType)}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {UI_BLOCK_CATALOG.map((b) => (
                    <option key={b.type} value={b.type}>
                      {b.type}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-violet-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {dict.leftPanel.addButton}
                </button>
              </div>
            </form>

            {project.components.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                {dict.leftPanel.noComponents}
              </p>
            ) : (
              <div className="space-y-2">
                {project.components.map((comp) => {
                  const usedCount = countComponentUsage(comp.id);
                  const isHighlighted = highlightedComponentId === comp.id;

                  return (
                    <div
                      key={comp.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/design-for-ai-component', comp.id);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      className={`rounded-xl border p-2.5 transition ${
                        isHighlighted
                          ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/50'
                          : 'border-slate-200/90 bg-white hover:border-violet-300 dark:border-slate-700/80 dark:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {comp.name}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {fmt(dict.leftPanel.usedInScreens, {
                              type: comp.baseBlockType,
                              count: usedCount,
                            })}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setHighlightedComponentId(comp.id)}
                            title={dict.leftPanel.highlightScreensTitle}
                            className={`rounded p-1 transition ${
                              isHighlighted
                                ? 'bg-violet-600 text-white'
                                : 'text-slate-400 hover:bg-violet-100 hover:text-violet-700 dark:hover:bg-violet-900/60'
                            }`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteComponent(comp.id)}
                            title={dict.leftPanel.deleteComponentTitle}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {activeScreenId && (
                        <button
                          type="button"
                          onClick={() => addComponentToScreen(activeScreenId, comp.id)}
                          className="mt-2 w-full rounded-md bg-violet-50 py-1 text-[11px] font-medium text-violet-700 hover:bg-violet-100 dark:bg-violet-900/40 dark:text-violet-200"
                        >
                          {dict.leftPanel.addToSelectedScreen}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {leftTab === 'questions' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newQContent.trim()) return;
                addNote({
                  title: newQTitle.trim() || dict.canvas.stickyOpenQuestion,
                  content: newQContent.trim(),
                  status: 'open_question',
                  targetType: activeScreenId ? 'screen' : 'canvas',
                  targetId: activeScreenId,
                });
                setNewQTitle('');
                setNewQContent('');
              }}
              className="space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/60 p-2.5 dark:border-amber-800/50 dark:bg-amber-950/30"
            >
              <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                {dict.leftPanel.quickQuestionHeading}
              </div>
              <input
                value={newQTitle}
                onChange={(e) => setNewQTitle(e.target.value)}
                placeholder={dict.leftPanel.titleOptionalPlaceholder}
                className="w-full rounded-lg border border-amber-200 bg-white px-2 py-1 text-xs outline-none focus:border-amber-500 dark:border-amber-800 dark:bg-slate-900 dark:text-slate-100"
              />
              <textarea
                rows={2}
                value={newQContent}
                onChange={(e) => setNewQContent(e.target.value)}
                placeholder={dict.leftPanel.questionPlaceholder}
                className="w-full resize-none rounded-lg border border-amber-200 bg-white px-2 py-1 text-xs outline-none focus:border-amber-500 dark:border-amber-800 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-amber-500 py-1 text-xs font-semibold text-white hover:bg-amber-600"
              >
                {activeScreenId ? dict.leftPanel.addToScreen : dict.leftPanel.addToCanvas}
              </button>
            </form>

            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                {fmt(dict.leftPanel.openQuestionsHeading, { count: openQuestions.length })}
              </div>
              {openQuestions.length === 0 ? (
                <p className="text-xs text-slate-400">{dict.leftPanel.noOpenQuestions}</p>
              ) : (
                openQuestions.map((note) => (
                  <div
                    key={note.id}
                    onClick={() => focusOnTarget(note.targetType, note.targetId, note.id)}
                    className="cursor-pointer rounded-xl border border-amber-200/90 bg-amber-50/70 p-2.5 transition hover:border-amber-400 dark:border-amber-800/60 dark:bg-amber-950/30"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-amber-950 dark:text-amber-100">
                        {note.title || dict.canvas.stickyOpenQuestion}
                      </span>
                      <button
                        type="button"
                        title={dict.leftPanel.markResolvedTitle}
                        onClick={(e) => {
                          e.stopPropagation();
                          updateNote(note.id, { status: 'resolved' });
                        }}
                        className="rounded p-0.5 text-amber-700 hover:bg-emerald-100 hover:text-emerald-700 dark:text-amber-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1 line-clamp-3 text-[11px] text-amber-900/80 dark:text-amber-200/80">
                      {note.content}
                    </p>
                  </div>
                ))
              )}
            </div>

            {otherNotes.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {fmt(dict.leftPanel.otherNotesHeading, { count: otherNotes.length })}
                </div>
                {otherNotes.map((note) => (
                  <div
                    key={note.id}
                    onClick={() => focusOnTarget(note.targetType, note.targetId, note.id)}
                    className="cursor-pointer rounded-xl border border-slate-200/80 bg-slate-50/70 p-2 text-xs transition hover:border-slate-300 dark:border-slate-700/70 dark:bg-slate-800/60"
                  >
                    <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                      {note.status === 'resolved' ? (
                        <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <StickyNote className="h-3 w-3 text-sky-500" />
                      )}
                      <span className="truncate">{note.title || dict.canvas.stickyNote}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {note.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
