import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { FlowCanvas } from './components/canvas/FlowCanvas';
import { ExportModal } from './components/panels/ExportModal';
import { LeftPanel } from './components/panels/LeftPanel';
import { ProjectModal } from './components/panels/ProjectModal';
import { RightPanel } from './components/panels/RightPanel';
import { TopBar } from './components/panels/TopBar';
import { useI18n } from './i18n';
import { useAppStore } from './store/useAppStore';

export function App() {
  const bootstrap = useAppStore((s) => s.bootstrap);
  const loading = useAppStore((s) => s.loading);
  const theme = useAppStore((s) => s.theme);
  const { locale, dict } = useI18n();

  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopBar
        onOpenNewProject={() => setNewProjectOpen(true)}
        onOpenExport={() => setExportOpen(true)}
      />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <LeftPanel />

        <main className="relative min-w-0 flex-1">
          {loading ? (
            <div className="flex h-full w-full items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              <span>{dict.app.loading}</span>
            </div>
          ) : (
            <FlowCanvas />
          )}
        </main>

        <RightPanel />
      </div>

      <ProjectModal open={newProjectOpen} onClose={() => setNewProjectOpen(false)} />
      <ExportModal open={exportOpen} onClose={() => setExportOpen(false)} />
    </div>
  );
}
