import { DragEvent, memo } from 'react';
import { Handle, NodeProps, Position } from '@xyflow/react';
import {
  ComponentDef,
  Screen,
  ScreenPlacement,
  UIBlock,
  UIBlockType,
} from '@design-for-ai/shared';
import {
  AlertCircle,
  Box,
  HelpCircle,
  Image as ImageIcon,
  LayoutPanelLeft,
  Link2,
  List,
  Monitor,
  Navigation,
  RectangleHorizontal,
  Smartphone,
  Sparkles,
  SquareStack,
  Tag,
  TextCursorInput,
  Type,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { useAppStore } from '../../store/useAppStore';

export interface ScreenNodeData {
  placement: ScreenPlacement;
  screen: Screen;
  components: ComponentDef[];
  repeatCount: number;
  openQuestionCount: number;
  isComponentHighlighted: boolean;
  [key: string]: unknown;
}

function BlockVisual({
  block,
  comp,
  isSelected,
  onSelect,
  connectTitle,
}: {
  block: UIBlock;
  comp?: ComponentDef;
  isSelected: boolean;
  onSelect: () => void;
  connectTitle: string;
}) {
  const baseClass = `group relative flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-all cursor-pointer ${
    isSelected
      ? 'border-indigo-500 bg-indigo-50/90 ring-1 ring-indigo-500/40 dark:border-indigo-400 dark:bg-indigo-950/60'
      : comp
        ? 'border-violet-300/90 bg-violet-50/70 hover:border-violet-400 dark:border-violet-500/40 dark:bg-violet-950/30'
        : 'border-slate-200/90 bg-slate-50/80 hover:border-slate-300 dark:border-slate-700/80 dark:bg-slate-800/70 dark:hover:border-slate-600'
  }`;

  const renderIcon = () => {
    const cls = 'h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400';
    switch (block.type) {
      case 'header':
        return <RectangleHorizontal className={cls} />;
      case 'nav':
        return <Navigation className={cls} />;
      case 'sidebar':
        return <LayoutPanelLeft className={cls} />;
      case 'button':
        return <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-400" />;
      case 'input':
        return <TextCursorInput className={cls} />;
      case 'card':
        return <SquareStack className={cls} />;
      case 'list':
        return <List className={cls} />;
      case 'modal':
        return <Box className="h-3.5 w-3.5 shrink-0 text-amber-500" />;
      case 'text':
        return <Type className={cls} />;
      case 'image':
        return <ImageIcon className={cls} />;
      case 'badge':
        return <Tag className={cls} />;
      case 'state':
        return <AlertCircle className="h-3.5 w-3.5 shrink-0 text-slate-400" />;
      default:
        return <Box className={cls} />;
    }
  };

  const isPrimaryBtn = block.type === 'button' && block.variant !== 'secondary';

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={
        isPrimaryBtn
          ? `group relative flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-all cursor-pointer ${
              isSelected
                ? 'border-indigo-300 bg-indigo-600 text-white ring-2 ring-indigo-400/60'
                : 'border-indigo-600 bg-indigo-600/90 text-white hover:bg-indigo-600 dark:border-indigo-500 dark:bg-indigo-500/90'
            }`
          : baseClass
      }
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {!isPrimaryBtn && renderIcon()}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`truncate text-xs font-medium ${
                isPrimaryBtn ? 'text-white' : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              {block.label}
            </span>
            {comp && (
              <span
                className={`shrink-0 rounded px-1 py-0.2 text-[9px] font-semibold uppercase tracking-wide ${
                  isPrimaryBtn
                    ? 'bg-white/20 text-white'
                    : 'bg-violet-100 text-violet-700 dark:bg-violet-900/70 dark:text-violet-200'
                }`}
              >
                {comp.name}
              </span>
            )}
          </div>
          {block.description && (
            <p
              className={`truncate text-[10px] ${
                isPrimaryBtn ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {block.description}
            </p>
          )}
        </div>
      </div>

      <span
        className={`shrink-0 text-[9px] font-mono uppercase ${
          isPrimaryBtn ? 'text-indigo-100/90' : 'text-slate-400 dark:text-slate-500'
        }`}
      >
        {block.type}
      </span>

      {/* Block-level outgoing flow handle */}
      <Handle
        type="source"
        position={Position.Right}
        id={`block:${block.id}`}
        title={connectTitle}
        className="!-right-[13px] !border-white !bg-indigo-500 opacity-70 group-hover:opacity-100 dark:!border-slate-900"
      />
    </div>
  );
}

export const ScreenNode = memo(function ScreenNode({ data, selected }: NodeProps) {
  const {
    placement,
    screen,
    components,
    repeatCount,
    openQuestionCount,
    isComponentHighlighted,
  } = data as ScreenNodeData;

  const { dict, fmt } = useI18n();
  const selection = useAppStore((s) => s.selection);
  const setSelection = useAppStore((s) => s.setSelection);
  const setRightTab = useAppStore((s) => s.setRightTab);
  const addBlockToScreen = useAppStore((s) => s.addBlockToScreen);
  const addComponentToScreen = useAppStore((s) => s.addComponentToScreen);

  const isWeb = screen.platform === 'web';
  const widthClass = isWeb ? 'w-[320px]' : 'w-[248px]';

  const handleDragOver = (e: DragEvent) => {
    if (
      e.dataTransfer.types.includes('application/design-for-ai-block') ||
      e.dataTransfer.types.includes('application/design-for-ai-component')
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDrop = (e: DragEvent) => {
    const blockType = e.dataTransfer.getData('application/design-for-ai-block') as UIBlockType;
    const compId = e.dataTransfer.getData('application/design-for-ai-component');
    if (blockType) {
      e.preventDefault();
      e.stopPropagation();
      addBlockToScreen(screen.id, blockType);
    } else if (compId) {
      e.preventDefault();
      e.stopPropagation();
      addComponentToScreen(screen.id, compId);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`${widthClass} rounded-2xl border bg-white shadow-sm transition-all dark:bg-slate-900 ${
        selected
          ? 'border-indigo-500 shadow-md ring-2 ring-indigo-500/25'
          : isComponentHighlighted
            ? 'border-violet-500 shadow-md ring-4 ring-violet-500/25'
            : 'border-slate-200/90 hover:border-slate-300 dark:border-slate-700/90 dark:hover:border-slate-600'
      }`}
    >
      {/* Screen-level incoming handle */}
      <Handle
        type="target"
        position={Position.Left}
        id="screen:in"
        title={dict.canvas.connectToScreen}
        className="!-left-[6px] !h-3 !w-3 !border-white !bg-slate-400 hover:!bg-indigo-500 dark:!border-slate-900"
      />

      {/* Screen-level outgoing handle */}
      <Handle
        type="source"
        position={Position.Right}
        id="screen:out"
        title={dict.canvas.connectFromScreen}
        className="!-right-[6px] !top-6 !h-3 !w-3 !border-white !bg-slate-400 hover:!bg-indigo-500 dark:!border-slate-900"
      />

      {/* Frame Top Chrome (Mobile vs Web) */}
      <div className="flex items-center justify-between gap-2 rounded-t-2xl border-b border-slate-100 bg-slate-50/90 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/70">
        <div className="flex min-w-0 items-center gap-1.5">
          {isWeb ? (
            <div className="flex items-center gap-1 pr-1">
              <span className="h-2 w-2 rounded-full bg-rose-400/80" />
              <span className="h-2 w-2 rounded-full bg-amber-400/80" />
              <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
            </div>
          ) : (
            <Smartphone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          )}
          <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
            {screen.name}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {repeatCount > 1 && (
            <span
              title={dict.canvas.sharedScreenTooltip}
              className="inline-flex items-center gap-0.5 rounded-full bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-900/60 dark:text-sky-200"
            >
              <Link2 className="h-2.5 w-2.5" />
              {repeatCount}x
            </span>
          )}
          {openQuestionCount > 0 && (
            <span
              title={fmt(dict.canvas.openQuestionsTooltip, { count: openQuestionCount })}
              className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200"
            >
              <HelpCircle className="h-2.5 w-2.5" />
              {openQuestionCount}
            </span>
          )}
          {isWeb && <Monitor className="h-3 w-3 text-slate-400" />}
        </div>
      </div>

      {/* Route / State Subheader */}
      {(screen.route || placement.stateLabel) && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100/80 px-3 py-1.5 dark:border-slate-800/80">
          {screen.route && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {screen.route}
            </span>
          )}
          {placement.stateLabel && (
            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
              {placement.stateLabel}
            </span>
          )}
        </div>
      )}

      {/* Wireframe Blocks */}
      <div className="flex flex-col gap-1.5 p-2.5">
        {screen.blocks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 py-5 text-center text-[11px] text-slate-400 dark:border-slate-700">
            {dict.canvas.dropBlockHint}
          </div>
        ) : (
          screen.blocks.map((block) => {
            const comp = block.componentId
              ? components.find((c) => c.id === block.componentId)
              : undefined;
            const isBlkSelected =
              selection?.type === 'block' &&
              selection.id === block.id &&
              selection.placementId === placement.id;

            return (
              <BlockVisual
                key={block.id}
                block={block}
                comp={comp}
                isSelected={isBlkSelected}
                connectTitle={fmt(dict.canvas.connectFromBlock, { label: block.label })}
                onSelect={() => {
                  setSelection({
                    type: 'block',
                    id: block.id,
                    screenId: screen.id,
                    placementId: placement.id,
                  });
                  setRightTab('inspector');
                }}
              />
            );
          })
        )}
      </div>

      {screen.description && (
        <div className="border-t border-slate-100 px-3 py-1.5 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <p className="line-clamp-2">{screen.description}</p>
        </div>
      )}
    </div>
  );
});
