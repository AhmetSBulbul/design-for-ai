import { memo } from 'react';
import { NodeProps } from '@xyflow/react';
import { NoteItem } from '@design-for-ai/shared';
import { CheckCircle2, HelpCircle, StickyNote } from 'lucide-react';
import { useI18n } from '../../i18n';

export interface StickyNoteNodeData {
  note: NoteItem;
  [key: string]: unknown;
}

export const StickyNoteNode = memo(function StickyNoteNode({ data, selected }: NodeProps) {
  const { note } = data as StickyNoteNodeData;
  const { dict } = useI18n();

  const statusStyles =
    note.status === 'open_question'
      ? {
          wrap: 'border-amber-300 bg-amber-50/95 text-amber-950 dark:border-amber-600/70 dark:bg-amber-950/75 dark:text-amber-100',
          badge: 'bg-amber-200/80 text-amber-900 dark:bg-amber-800/70 dark:text-amber-100',
          label: dict.canvas.stickyOpenQuestion,
          Icon: HelpCircle,
        }
      : note.status === 'resolved'
        ? {
            wrap: 'border-emerald-300 bg-emerald-50/95 text-emerald-950 dark:border-emerald-600/70 dark:bg-emerald-950/75 dark:text-emerald-100',
            badge: 'bg-emerald-200/80 text-emerald-900 dark:bg-emerald-800/70 dark:text-emerald-100',
            label: dict.canvas.stickyResolved,
            Icon: CheckCircle2,
          }
        : {
            wrap: 'border-sky-300 bg-sky-50/95 text-sky-950 dark:border-sky-600/70 dark:bg-sky-950/75 dark:text-sky-100',
            badge: 'bg-sky-200/80 text-sky-900 dark:bg-sky-800/70 dark:text-sky-100',
            label: dict.canvas.stickyNote,
            Icon: StickyNote,
          };

  const Icon = statusStyles.Icon;

  return (
    <div
      className={`w-[220px] rounded-xl border p-3 shadow-sm transition-all ${statusStyles.wrap} ${
        selected ? 'ring-2 ring-indigo-500/60 shadow-md' : ''
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusStyles.badge}`}
        >
          <Icon className="h-3 w-3" />
          {statusStyles.label}
        </span>
      </div>
      {note.title && <div className="mb-1 text-xs font-semibold leading-snug">{note.title}</div>}
      <p className="whitespace-pre-wrap text-xs leading-relaxed opacity-90">{note.content}</p>
    </div>
  );
});
