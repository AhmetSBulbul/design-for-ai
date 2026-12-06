import { useEffect, useRef, useState } from 'react';
import { AiProviderId, CanvasAction } from '@design-for-ai/shared';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Loader2,
  Send,
  Sparkles,
  Square,
  Undo2,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { streamAiChat } from '../../lib/api';
import { useAppStore } from '../../store/useAppStore';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  streamingJson?: string;
  isWritingJson?: boolean;
  actions?: CanvasAction[];
  appliedSummary?: string[];
  error?: string;
}

/**
 * Separates conversational assistant text from a trailing fenced canvas-actions JSON block
 * while streaming, so raw JSON never clutters the main chat bubble.
 */
function splitStreamingResponse(raw: string): {
  visibleText: string;
  jsonPreview: string | null;
  isWritingJson: boolean;
} {
  const fenceMatch = raw.match(/```(?:json:canvas-actions|json)\b/i);
  if (fenceMatch && typeof fenceMatch.index === 'number') {
    const visibleText = raw.slice(0, fenceMatch.index).trimEnd();
    const afterOpen = raw.slice(fenceMatch.index + fenceMatch[0].length);
    const closeIdx = afterOpen.indexOf('```');
    const jsonPreview = (closeIdx >= 0 ? afterOpen.slice(0, closeIdx) : afterOpen).trimStart();
    return {
      visibleText,
      jsonPreview,
      isWritingJson: closeIdx < 0,
    };
  }

  // Hold back an incomplete opening code fence at the very end of the stream (e.g. "```j")
  const partialFence = raw.match(/`{1,3}(?:j(?:s(?:o(?:n(?::(?:[a-z-]*)?)?)?)?)?)?$/i);
  if (partialFence && typeof partialFence.index === 'number') {
    return {
      visibleText: raw.slice(0, partialFence.index).trimEnd(),
      jsonPreview: null,
      isWritingJson: false,
    };
  }

  return {
    visibleText: raw,
    jsonPreview: null,
    isWritingJson: false,
  };
}

export function AiCompanionPanel() {
  const { locale, dict, fmt } = useI18n();
  const project = useAppStore((s) => s.activeProject);
  const providers = useAppStore((s) => s.providers);
  const applyAiActions = useAppStore((s) => s.applyAiActions);
  const undo = useAppStore((s) => s.undo);

  const [selectedProvider, setSelectedProvider] = useState<AiProviderId>('agy');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [expandedJsonIds, setExpandedJsonIds] = useState<Record<string, boolean>>({});
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [statusCode, setStatusCode] = useState<'preparing' | 'starting' | 'generating' | ''>('');
  const abortRef = useRef<AbortController | null>(null);
  const rawBufferRef = useRef<string>('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, statusCode]);

  const activeProviderInfo = providers.find((p) => p.id === selectedProvider);

  const toggleJsonPreview = (msgId: string) => {
    setExpandedJsonIds((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const resolvedStatusText =
    statusCode === 'preparing'
      ? dict.ai.statusPreparing
      : statusCode === 'starting'
        ? dict.ai.statusStarting
        : statusCode === 'generating'
          ? dict.ai.statusGenerating
          : '';

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || !project || streaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content,
    };
    const assistantId = `a-${Date.now()}`;
    const history = messages
      .filter((m) => !m.error)
      .map((m) => ({ role: m.role, content: m.content }));

    rawBufferRef.current = '';
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: 'assistant', content: '' },
    ]);
    setInput('');
    setStreaming(true);
    setStatusCode('preparing');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamAiChat({
        provider: selectedProvider,
        message: content,
        project,
        locale,
        history,
        signal: controller.signal,
        onStatus: (status) => {
          if (status === 'starting' || status === 'generating') {
            setStatusCode(status);
          }
        },
        onDelta: (delta) => {
          setStatusCode('');
          rawBufferRef.current += delta;
          const split = splitStreamingResponse(rawBufferRef.current);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: split.visibleText,
                    streamingJson: split.jsonPreview ?? undefined,
                    isWritingJson: split.isWritingJson || split.jsonPreview !== null,
                  }
                : m,
            ),
          );
        },
        onDone: (payload) => {
          const appliedSummary =
            payload.actions.length > 0 ? applyAiActions(payload.actions) : undefined;
          const finalJson =
            payload.actions.length > 0
              ? JSON.stringify({ actions: payload.actions }, null, 2)
              : undefined;

          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: payload.message || m.content,
                    isWritingJson: false,
                    streamingJson: finalJson,
                    actions: payload.actions,
                    appliedSummary,
                    error: payload.parseWarning,
                  }
                : m,
            ),
          );
        },
        onError: (errMsg) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: m.content || dict.ai.failedMessage,
                    isWritingJson: false,
                    error: errMsg,
                  }
                : m,
            ),
          );
        },
      });
    } catch (err: unknown) {
      if ((err as Error).name !== 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, isWritingJson: false, error: (err as Error).message }
              : m,
          ),
        );
      }
    } finally {
      setStreaming(false);
      setStatusCode('');
      abortRef.current = null;
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Provider Header */}
      <div className="border-b border-slate-200/80 px-3 py-2.5 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            {dict.ai.localCliEngine}
          </span>
          <select
            value={selectedProvider}
            onChange={(e) => setSelectedProvider(e.target.value as AiProviderId)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id} disabled={!p.supportedInV1}>
                {p.name} {p.available ? '●' : dict.ai.notFoundSuffix}
              </option>
            ))}
          </select>
        </div>
        {activeProviderInfo && !activeProviderInfo.available && (
          <p className="mt-1.5 text-[11px] text-rose-600 dark:text-rose-400">
            {fmt(dict.ai.binaryMissing, { command: activeProviderInfo.command })}
          </p>
        )}
      </div>

      {/* Chat Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {messages.length === 0 ? (
          <div className="space-y-3 pt-2">
            <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/60 p-3 text-xs leading-relaxed text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-100">
              <div className="mb-1 flex items-center gap-1.5 font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{dict.ai.welcomeTitle}</span>
              </div>
              {dict.ai.welcomeBody}
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {dict.ai.quickExamples}
              </div>
              {dict.ai.prompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  className="w-full rounded-xl border border-slate-200/90 bg-white p-2.5 text-left text-[11px] leading-snug text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-indigo-500/60"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isExpanded = Boolean(expandedJsonIds[msg.id]);

            return (
              <div
                key={msg.id}
                className={`flex flex-col gap-1.5 ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                {(msg.content || (!msg.isWritingJson && streaming)) && (
                  <div
                    className={`max-w-[92%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200/90 bg-slate-50 text-slate-800 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-100'
                    }`}
                  >
                    {msg.content || (streaming ? '...' : '')}
                  </div>
                )}

                {/* Collapsible "Writing canvas updates..." pill while JSON is streaming */}
                {msg.isWritingJson && (
                  <div className="w-full overflow-hidden rounded-xl border border-indigo-200/80 bg-indigo-50/60 text-[11px] text-indigo-900 dark:border-indigo-800/60 dark:bg-indigo-950/35 dark:text-indigo-200">
                    <button
                      type="button"
                      onClick={() => toggleJsonPreview(msg.id)}
                      className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left transition hover:bg-indigo-100/60 dark:hover:bg-indigo-900/40"
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
                        <span>{dict.ai.writingCanvasActions}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold opacity-80">
                        <Code2 className="h-3 w-3" />
                        {isExpanded ? dict.ai.hideJson : dict.ai.showJson}
                        {isExpanded ? (
                          <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronRight className="h-3 w-3" />
                        )}
                      </span>
                    </button>

                    {isExpanded && msg.streamingJson && (
                      <pre className="max-h-48 overflow-auto border-t border-indigo-200/70 bg-slate-950/95 p-2.5 font-mono text-[10px] leading-relaxed text-indigo-100 dark:border-indigo-800/60">
                        {msg.streamingJson}
                      </pre>
                    )}
                  </div>
                )}

                {/* Completed Canvas Actions Card with optional collapsible JSON inspector */}
                {msg.appliedSummary && msg.appliedSummary.length > 0 && (
                  <div className="w-full overflow-hidden rounded-xl border border-emerald-200/90 bg-emerald-50/70 text-[11px] text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <div className="p-2.5">
                      <div className="mb-1 flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          {fmt(dict.ai.appliedToCanvas, { count: msg.appliedSummary.length })}
                        </span>
                        <div className="flex items-center gap-1">
                          {msg.streamingJson && (
                            <button
                              type="button"
                              onClick={() => toggleJsonPreview(msg.id)}
                              className="inline-flex items-center gap-1 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-white dark:bg-slate-800 dark:text-slate-300"
                            >
                              <Code2 className="h-3 w-3" />
                              {isExpanded ? dict.ai.hideJson : dict.ai.showJson}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={undo}
                            className="inline-flex items-center gap-1 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-white dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Undo2 className="h-3 w-3" /> {dict.ai.undo}
                          </button>
                        </div>
                      </div>
                      <ul className="list-disc space-y-0.5 pl-4">
                        {msg.appliedSummary.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </div>

                    {isExpanded && msg.streamingJson && (
                      <pre className="max-h-56 overflow-auto border-t border-emerald-200/70 bg-slate-950/95 p-2.5 font-mono text-[10px] leading-relaxed text-emerald-100 dark:border-emerald-800/60">
                        {msg.streamingJson}
                      </pre>
                    )}
                  </div>
                )}

                {msg.error && (
                  <div className="flex w-full items-start gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-2 text-[11px] text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{msg.error}</span>
                  </div>
                )}
              </div>
            );
          })
        )}

        {resolvedStatusText && (
          <div className="flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{resolvedStatusText}</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Box */}
      <div className="border-t border-slate-200/80 p-2.5 dark:border-slate-800">
        <div className="flex items-end gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 focus-within:border-indigo-500 dark:border-slate-700 dark:bg-slate-800">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            placeholder={dict.ai.inputPlaceholder}
            className="flex-1 resize-none bg-transparent px-1.5 py-1 text-xs text-slate-800 outline-none dark:text-slate-100"
          />
          {streaming ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              title={dict.ai.stopTitle}
              className="rounded-lg bg-rose-500 p-2 text-white hover:bg-rose-600"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!input.trim() || !project}
              onClick={() => void sendMessage()}
              title={dict.ai.sendTitle}
              className="rounded-lg bg-indigo-600 p-2 text-white transition hover:bg-indigo-500 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
