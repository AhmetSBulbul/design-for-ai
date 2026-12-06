import {
  AlertTriangle,
  Check,
  Download,
  FolderPlus,
  Globe,
  Loader2,
  Moon,
  PanelLeft,
  PanelRight,
  Redo2,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { useAppStore } from '../../store/useAppStore';

interface TopBarProps {
  onOpenNewProject: () => void;
  onOpenExport: () => void;
}

export function TopBar({ onOpenNewProject, onOpenExport }: TopBarProps) {
  const { locale, setLocale, dict, fmt } = useI18n();
  const projects = useAppStore((s) => s.projects);
  const activeProject = useAppStore((s) => s.activeProject);
  const openProject = useAppStore((s) => s.openProject);
  const removeProject = useAppStore((s) => s.removeProject);
  const savingState = useAppStore((s) => s.savingState);
  const past = useAppStore((s) => s.past);
  const future = useAppStore((s) => s.future);
  const undo = useAppStore((s) => s.undo);
  const redo = useAppStore((s) => s.redo);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const leftPanelOpen = useAppStore((s) => s.leftPanelOpen);
  const setLeftPanelOpen = useAppStore((s) => s.setLeftPanelOpen);
  const rightPanelOpen = useAppStore((s) => s.rightPanelOpen);
  const setRightPanelOpen = useAppStore((s) => s.setRightPanelOpen);
  const setRightTab = useAppStore((s) => s.setRightTab);

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 px-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      {/* Left: Brand & Project Switcher */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setLeftPanelOpen(!leftPanelOpen)}
          title={dict.topBar.toggleLeftPanel}
          className={`rounded-lg p-1.5 transition ${
            leftPanelOpen
              ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
              : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5 pr-1">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <span className="hidden text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:inline">
            {dict.app.brand}
          </span>
        </div>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

        <select
          value={activeProject?.slug ?? ''}
          onChange={(e) => {
            if (e.target.value) void openProject(e.target.value);
          }}
          className="max-w-[200px] truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {projects.length === 0 && <option value="">{dict.topBar.noProjects}</option>}
          {projects.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name} ({p.screenCount})
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onOpenNewProject}
          title={dict.topBar.newProjectTitle}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <FolderPlus className="h-3.5 w-3.5 text-indigo-500" />
          <span className="hidden md:inline">{dict.topBar.newProject}</span>
        </button>

        {activeProject && (
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  fmt(dict.topBar.deleteProjectConfirm, { name: activeProject.name }),
                )
              ) {
                void removeProject(activeProject.slug);
              }
            }}
            title={dict.topBar.deleteProjectTitle}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Center: Save Status & Undo/Redo */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-0.5 rounded-lg border border-slate-200/80 p-0.5 dark:border-slate-700/80">
          <button
            type="button"
            disabled={past.length === 0}
            onClick={undo}
            title={dict.topBar.undoTitle}
            className="rounded-md p-1 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={redo}
            title={dict.topBar.redoTitle}
            className="rounded-md p-1 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="hidden items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 sm:flex">
          {savingState === 'saving' && (
            <>
              <Loader2 className="h-3 w-3 animate-spin text-indigo-500" />
              <span>{dict.topBar.saving}</span>
            </>
          )}
          {savingState === 'saved' && (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              <span>{dict.topBar.saved}</span>
            </>
          )}
          {savingState === 'error' && (
            <>
              <AlertTriangle className="h-3 w-3 text-rose-500" />
              <span className="text-rose-500">{dict.topBar.saveError}</span>
            </>
          )}
        </div>
      </div>

      {/* Right: AI Shortcut, Export, Language, Theme, Right Panel */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setRightTab('ai');
            setRightPanelOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/70 dark:text-indigo-200 dark:hover:bg-indigo-900/70"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{dict.topBar.aiCompanion}</span>
        </button>

        <button
          type="button"
          disabled={!activeProject}
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-40 dark:bg-indigo-600 dark:hover:bg-indigo-500"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{dict.topBar.export}</span>
        </button>

        {/* EN / TR Language Toggle */}
        <button
          type="button"
          onClick={() => setLocale(locale === 'en' ? 'tr' : 'en')}
          title={dict.topBar.switchLanguage}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold uppercase text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Globe className="h-3.5 w-3.5 text-slate-400" />
          <span>{locale}</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          title={dict.topBar.toggleTheme}
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => setRightPanelOpen(!rightPanelOpen)}
          title={dict.topBar.toggleRightPanel}
          className={`rounded-lg p-1.5 transition ${
            rightPanelOpen
              ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
              : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <PanelRight className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
