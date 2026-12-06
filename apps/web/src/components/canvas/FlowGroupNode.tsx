import { memo } from 'react';
import { NodeProps, NodeResizer } from '@xyflow/react';
import { FlowGroup, GroupColor } from '@design-for-ai/shared';
import { HelpCircle, Layers } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export interface FlowGroupNodeData {
  group: FlowGroup;
  openQuestionCount: number;
  minWidth: number;
  minHeight: number;
  [key: string]: unknown;
}

const COLOR_STYLES: Record<
  GroupColor,
  { border: string; bg: string; headerBg: string; text: string; badge: string }
> = {
  blue: {
    border: 'border-blue-300/80 dark:border-blue-500/40',
    bg: 'bg-blue-50/45 dark:bg-blue-950/20',
    headerBg: 'bg-blue-100/80 dark:bg-blue-900/40',
    text: 'text-blue-900 dark:text-blue-200',
    badge: 'bg-blue-200/70 text-blue-800 dark:bg-blue-800/60 dark:text-blue-200',
  },
  emerald: {
    border: 'border-emerald-300/80 dark:border-emerald-500/40',
    bg: 'bg-emerald-50/45 dark:bg-emerald-950/20',
    headerBg: 'bg-emerald-100/80 dark:bg-emerald-900/40',
    text: 'text-emerald-900 dark:text-emerald-200',
    badge: 'bg-emerald-200/70 text-emerald-800 dark:bg-emerald-800/60 dark:text-emerald-200',
  },
  amber: {
    border: 'border-amber-300/80 dark:border-amber-500/40',
    bg: 'bg-amber-50/45 dark:bg-amber-950/20',
    headerBg: 'bg-amber-100/80 dark:bg-amber-900/40',
    text: 'text-amber-900 dark:text-amber-200',
    badge: 'bg-amber-200/70 text-amber-800 dark:bg-amber-800/60 dark:text-amber-200',
  },
  violet: {
    border: 'border-violet-300/80 dark:border-violet-500/40',
    bg: 'bg-violet-50/45 dark:bg-violet-950/20',
    headerBg: 'bg-violet-100/80 dark:bg-violet-900/40',
    text: 'text-violet-900 dark:text-violet-200',
    badge: 'bg-violet-200/70 text-violet-800 dark:bg-violet-800/60 dark:text-violet-200',
  },
  rose: {
    border: 'border-rose-300/80 dark:border-rose-500/40',
    bg: 'bg-rose-50/45 dark:bg-rose-950/20',
    headerBg: 'bg-rose-100/80 dark:bg-rose-900/40',
    text: 'text-rose-900 dark:text-rose-200',
    badge: 'bg-rose-200/70 text-rose-800 dark:bg-rose-800/60 dark:text-rose-200',
  },
  slate: {
    border: 'border-slate-300/90 dark:border-slate-600/60',
    bg: 'bg-slate-100/50 dark:bg-slate-900/35',
    headerBg: 'bg-slate-200/80 dark:bg-slate-800/70',
    text: 'text-slate-800 dark:text-slate-200',
    badge: 'bg-slate-300/70 text-slate-800 dark:bg-slate-700 dark:text-slate-200',
  },
};

export const FlowGroupNode = memo(function FlowGroupNode({ data, selected }: NodeProps) {
  const { group, openQuestionCount, minWidth, minHeight } = data as FlowGroupNodeData;
  const resizeFlowGroup = useAppStore((s) => s.resizeFlowGroup);
  const style = COLOR_STYLES[group.color] ?? COLOR_STYLES.blue;

  return (
    <div
      className={`h-full w-full rounded-2xl border-2 border-dashed transition-colors ${style.border} ${style.bg} ${
        selected ? 'ring-2 ring-indigo-500/50 ring-offset-2 ring-offset-transparent' : ''
      }`}
    >
      <NodeResizer
        isVisible={selected}
        minWidth={Math.max(260, minWidth || 260)}
        minHeight={Math.max(220, minHeight || 220)}
        lineClassName="!border-indigo-400"
        handleClassName="!h-2.5 !w-2.5 !rounded-sm !bg-indigo-500 !border-white"
        onResizeEnd={(_event, params) => {
          resizeFlowGroup(group.id, params.width, params.height);
        }}
      />

      <div
        className={`flex items-center justify-between gap-2 rounded-t-[14px] px-3.5 py-2 ${style.headerBg}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Layers className={`h-4 w-4 shrink-0 ${style.text}`} />
          <span className={`truncate text-sm font-semibold tracking-tight ${style.text}`}>
            {group.title}
          </span>
          {group.description && (
            <span className="hidden truncate text-xs text-slate-600 dark:text-slate-400 sm:inline">
              — {group.description}
            </span>
          )}
        </div>
        {openQuestionCount > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
            <HelpCircle className="h-3 w-3" />
            {openQuestionCount}
          </span>
        )}
      </div>
    </div>
  );
});
