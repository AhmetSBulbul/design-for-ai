import { SlidersHorizontal, Sparkles } from 'lucide-react';
import { useI18n } from '../../i18n';
import { useAppStore } from '../../store/useAppStore';
import { AiCompanionPanel } from './AiCompanionPanel';
import { InspectorPanel } from './InspectorPanel';

export function RightPanel() {
  const { dict } = useI18n();
  const rightPanelOpen = useAppStore((s) => s.rightPanelOpen);
  const rightTab = useAppStore((s) => s.rightTab);
  const setRightTab = useAppStore((s) => s.setRightTab);

  if (!rightPanelOpen) return null;

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="grid grid-cols-2 gap-1 border-b border-slate-200/80 p-1.5 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setRightTab('inspector')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
            rightTab === 'inspector'
              ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
              : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/60'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{dict.rightPanel.inspector}</span>
        </button>

        <button
          type="button"
          onClick={() => setRightTab('ai')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
            rightTab === 'ai'
              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-200'
              : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/60'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{dict.rightPanel.aiCompanion}</span>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {rightTab === 'inspector' ? <InspectorPanel /> : <AiCompanionPanel />}
      </div>
    </aside>
  );
}
