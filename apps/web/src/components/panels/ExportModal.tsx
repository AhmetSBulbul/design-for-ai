import { useEffect, useState } from 'react';
import { exportProjectToJson, exportProjectToMarkdown } from '@design-for-ai/shared';
import { Check, Copy, Download, FileCode, FileText, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import { fetchProjectExport } from '../../lib/api';
import { useAppStore } from '../../store/useAppStore';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
}

export function ExportModal({ open, onClose }: ExportModalProps) {
  const { dict, fmt } = useI18n();
  const project = useAppStore((s) => s.activeProject);
  const [tab, setTab] = useState<'markdown' | 'json'>('markdown');
  const [exportDir, setExportDir] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !project) return;
    void fetchProjectExport(project.slug)
      .then((res) => setExportDir(res.exportDir))
      .catch(() => setExportDir(''));
  }, [open, project]);

  if (!open || !project) return null;

  const content =
    tab === 'markdown' ? exportProjectToMarkdown(project) : exportProjectToJson(project);
  const filename = tab === 'markdown' ? `${project.slug}-flow.md` : `${project.slug}-flow.json`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {fmt(dict.exportModal.title, { name: project.name })}
            </h2>
            {exportDir && (
              <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {fmt(dict.exportModal.autoSavedAt, { dir: exportDir })}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-4 py-2 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setTab('markdown')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'markdown'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              {dict.exportModal.tabMarkdown}
            </button>
            <button
              type="button"
              onClick={() => setTab('json')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'json'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              <FileCode className="h-3.5 w-3.5" />
              {dict.exportModal.tabJson}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? dict.exportModal.copied : dict.exportModal.copy}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Download className="h-3.5 w-3.5" />
              {dict.exportModal.download}
            </button>
          </div>
        </div>

        <pre className="flex-1 overflow-auto bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:bg-slate-950 dark:text-slate-200">
          {content}
        </pre>
      </div>
    </div>
  );
}
