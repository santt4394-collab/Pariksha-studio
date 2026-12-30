import { useEffect, useRef, useState } from 'react';
import {
  BotMessageSquare,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Lightbulb,
  ListChecks,
  Loader2,
  RotateCcw,
  Send,
  Search,
  TrendingUp,
} from 'lucide-react';
import type {
  AssistantMessage,
  AssistantMode,
  AssistantSource,
  PaperConfig,
} from '../types/paper';
import { getBoardById } from '../data/boards';
import {
  getBookChapterList,
  getBookLabel,
  summarizeSelectedChapters,
} from '../utils/paperLogic';

interface AiAssistantViewProps {
  config: PaperConfig;
  messages: AssistantMessage[];
  onMessagesChange: React.Dispatch<React.SetStateAction<AssistantMessage[]>>;
  onOpenPaperTab?: () => void;
  onOpenQuizTab?: () => void;
}

const MODE_OPTIONS: Array<{
  id: AssistantMode;
  label: string;
  icon: typeof TrendingUp;
}> = [
  { id: 'general', label: 'All', icon: BotMessageSquare },
  { id: 'pyq', label: 'PYQ Trends', icon: TrendingUp },
  { id: 'syllabus', label: 'Latest Syllabus', icon: Globe },
  { id: 'explain', label: 'Explain', icon: Lightbulb },
  { id: 'plan', label: 'Study Plan', icon: CalendarClock },
];

function getStarterPrompts(mode: AssistantMode, boardName: string, subject: string): string[] {
  switch (mode) {
    case 'pyq':
      return [
        `Most repeated ${boardName} ${subject} questions from previous papers?`,
        `Rank high-weightage chapters in ${subject} for final exams.`,
        `Which 3-mark and 5-mark topics come almost every year?`,
        `Common mistakes students lose marks on in ${subject}?`,
      ];
    case 'syllabus':
      return [
        `Latest official ${boardName} ${subject} syllabus updates & blueprint?`,
        `Which topics were added or removed in the newest NCERT edition?`,
        `Exact marks distribution across sections for ${boardName} ${subject}?`,
        `Latest ${boardName} exam dates and paper pattern changes?`,
      ];
    case 'explain':
      return [
        `Explain the hardest concept in my selected chapter with a simple example.`,
        `Give me memory tricks for key formulas and definitions in ${subject}.`,
        `Compare the top two easily confused topics in this book.`,
        `Walk me through a full 5-mark model answer step by step.`,
      ];
    case 'plan':
      return [
        `Make a crisp 7-day revision plan covering all selected chapters.`,
        `How should I revise this entire book in 3 days before the exam?`,
        `Create a daily 90-minute study + quiz timetable for ${subject}.`,
        `Which chapters should I master first for maximum marks?`,
      ];
    default:
      return [
        'What are the most important topics from previous papers for this book?',
        `Latest official ${boardName} syllabus updates & weightage for ${subject}?`,
        'Which 3-mark and 5-mark questions get repeated most often?',
        'Give me a quick formula, key terms, and revision checklist.',
      ];
  }
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedReply({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[14px] leading-relaxed text-slate-800 dark:text-slate-100">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="pt-1.5 text-[13.5px] font-bold text-slate-900 dark:text-white">
              {renderInlineBold(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="pt-2 text-[14.5px] font-bold text-slate-950 dark:text-white">
              {renderInlineBold(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h3 key={idx} className="pt-2 text-[15px] font-bold text-slate-950 dark:text-white">
              {renderInlineBold(line.slice(2))}
            </h3>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <p key={idx} className="flex items-start gap-2 pl-1">
              <span
                aria-hidden="true"
                className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600/80 dark:bg-sky-400"
              />
              <span className="flex-1">{renderInlineBold(line.replace(/^[-*•]\s+/, ''))}</span>
            </p>
          );
        }
        if (/^\d+\.\s+/.test(line)) {
          return (
            <p key={idx} className="pl-1">
              {renderInlineBold(line)}
            </p>
          );
        }
        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

function getStatusLabel(phase: 'searching' | 'thinking' | 'writing'): string {
  if (phase === 'searching') return 'Searching Google for latest updates…';
  if (phase === 'thinking') return 'Analyzing syllabus & PYQ trends…';
  return 'Writing answer…';
}

export function AiAssistantView({
  config,
  messages,
  onMessagesChange,
  onOpenPaperTab,
  onOpenQuizTab,
}: AiAssistantViewProps) {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<AssistantMode>('general');
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [streamPhase, setStreamPhase] = useState<'searching' | 'thinking' | 'writing'>('searching');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const board = getBoardById(config.boardId);
  const bookLabel =
    getBookLabel(config.classLevel, config.subject, config.book, config.boardId) ??
    `Class ${config.classLevel} ${config.subject}`;
  const allChapters = getBookChapterList(
    config.classLevel,
    config.subject,
    config.book,
    config.boardId
  );
  const chapterSummary = summarizeSelectedChapters(config.selectedChapters, allChapters);
  const starterPrompts = getStarterPrompts(mode, board.shortName, config.subject);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleCopyReply = async (msg: AssistantMessage) => {
    const sourceText =
      msg.sources && msg.sources.length > 0
        ? `\n\nSources:\n${msg.sources.map((s) => `- ${s.title}: ${s.url}`).join('\n')}`
        : '';
    const fullText = `${msg.text}${sourceText}`;
    try {
      await navigator.clipboard.writeText(fullText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = fullText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(msg.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1800);
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    const historySnapshot = messages.slice(-8).map((m) => ({ role: m.role, text: m.text }));
    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
      mode,
    };
    const botId = `bot-${Date.now() + 1}`;

    onMessagesChange((prev) => [...prev, userMsg]);
    setInput('');
    setErrorMessage(null);
    setIsLoading(true);
    setStreamPhase(useWebSearch ? 'searching' : 'writing');

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let botInserted = false;
    const upsertBotMessage = (patch: Partial<AssistantMessage> & { text?: string }) => {
      onMessagesChange((prev) => {
        const exists = prev.some((m) => m.id === botId);
        if (!exists) {
          botInserted = true;
          return [
            ...prev,
            {
              id: botId,
              role: 'assistant',
              text: patch.text ?? '',
              createdAt: new Date().toISOString(),
              mode,
              sources: patch.sources,
              searchQueries: patch.searchQueries,
              elapsedMs: patch.elapsedMs,
            },
          ];
        }
        return prev.map((m) => (m.id === botId ? { ...m, ...patch } : m));
      });
    };

    try {
      const response = await fetch('/api/ai-assistant?stream=1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          question: trimmed,
          history: historySnapshot,
          mode,
          useWebSearch,
          context: {
            boardId: config.boardId,
            classLevel: config.classLevel,
            subject: config.subject,
            book: config.book,
            selectedChapters:
              config.selectedChapters && config.selectedChapters.length > 0
                ? config.selectedChapters
                : allChapters,
            language: config.language,
          },
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulatedText = '';
        let collectedSources: AssistantSource[] = [];
        let collectedQueries: string[] = [];
        let receivedError = false;
        let receivedDone = false;

        const processEvent = (rawEvent: string) => {
          const dataLines = rawEvent
            .split(/\r?\n/)
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim());
          if (dataLines.length === 0) return;

          let evt: {
            type?: string;
            phase?: 'searching' | 'thinking' | 'writing';
            text?: string;
            reply?: string;
            sources?: AssistantSource[];
            searchQueries?: string[];
            elapsedMs?: number;
            webSearchFallback?: boolean;
            error?: string;
          };
          try {
            evt = JSON.parse(dataLines.join('\n'));
          } catch {
            return;
          }

          if (evt.webSearchFallback) {
            setUseWebSearch(false);
          }

          if (evt.type === 'status' && evt.phase) {
            setStreamPhase(evt.phase);
          } else if (evt.type === 'delta' && evt.text) {
            setStreamPhase('writing');
            accumulatedText += evt.text;
            upsertBotMessage({
              text: accumulatedText,
              sources: collectedSources.length > 0 ? collectedSources : undefined,
              searchQueries: collectedQueries.length > 0 ? collectedQueries : undefined,
            });
          } else if (evt.type === 'sources') {
            if (Array.isArray(evt.sources)) collectedSources = evt.sources;
            if (Array.isArray(evt.searchQueries)) collectedQueries = evt.searchQueries;
            if (botInserted) {
              upsertBotMessage({
                sources: collectedSources.length > 0 ? collectedSources : undefined,
                searchQueries: collectedQueries.length > 0 ? collectedQueries : undefined,
              });
            }
          } else if (evt.type === 'done') {
            receivedDone = true;
            const finalText = evt.reply?.trim() || accumulatedText.trim();
            const finalSources =
              Array.isArray(evt.sources) && evt.sources.length > 0
                ? evt.sources
                : collectedSources;
            const finalQueries =
              Array.isArray(evt.searchQueries) && evt.searchQueries.length > 0
                ? evt.searchQueries
                : collectedQueries;
            upsertBotMessage({
              text: finalText,
              sources: finalSources.length > 0 ? finalSources : undefined,
              searchQueries: finalQueries.length > 0 ? finalQueries : undefined,
              elapsedMs: evt.elapsedMs,
              webSearchFallback: evt.webSearchFallback,
            });
          } else if (evt.type === 'error') {
            receivedError = true;
            setErrorMessage(evt.error || 'Could not get an answer from the AI Guide right now.');
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split(/\r?\n\r?\n/);
          buffer = chunks.pop() ?? '';
          for (const chunk of chunks) {
            if (chunk.trim()) processEvent(chunk);
          }
        }
        if (buffer.trim()) processEvent(buffer);

        if (!receivedDone && !receivedError && !accumulatedText.trim()) {
          setErrorMessage('The AI stream ended early. Please try asking again.');
        }
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.reply) {
        setErrorMessage(data?.error || 'Could not get an answer from the AI Guide right now.');
        return;
      }

      if (data.webSearchFallback) {
        setUseWebSearch(false);
      }

      upsertBotMessage({
        text: data.reply,
        sources: Array.isArray(data.sources) && data.sources.length > 0 ? data.sources : undefined,
        searchQueries:
          Array.isArray(data.searchQueries) && data.searchQueries.length > 0
            ? data.searchQueries
            : undefined,
        elapsedMs: typeof data.elapsedMs === 'number' ? data.elapsedMs : undefined,
        webSearchFallback: Boolean(data.webSearchFallback),
      });
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setErrorMessage('Network error while contacting the AI Guide. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      aria-label="AI Study Guide"
      className="glass-card sheet-enter mx-auto flex min-h-[600px] max-w-4xl flex-col overflow-hidden rounded-3xl lg:h-[calc(100vh-118px)] lg:max-h-[820px]"
    >
      {/* Header */}
      <header className="border-b border-slate-900/[0.07] px-4 pt-3.5 pb-3 dark:border-white/[0.08] sm:px-6">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_8px_18px_-6px_rgba(37,99,235,0.58)]">
              <BotMessageSquare className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-[17px] font-bold tracking-tight text-slate-950 dark:text-white">
                AI Exam Guide
              </h2>
              <p className="truncate text-[12px] font-medium text-slate-500 dark:text-slate-400">
                {board.shortName} · Class {config.classLevel} · {config.subject} · {bookLabel} · {chapterSummary}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setUseWebSearch((prev) => !prev)}
              aria-pressed={useWebSearch}
              title={
                useWebSearch
                  ? 'Google Search grounding is ON for live syllabus & PYQ data'
                  : 'Fast offline syllabus mode (tap to enable live Google Search)'
              }
              className={`aqua-tap inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-semibold transition-colors ${
                useWebSearch
                  ? 'border border-emerald-300/80 bg-emerald-500/15 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'border border-white/75 bg-white/65 text-slate-600 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-300'
              }`}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Live Search</span>
              <span className="sm:hidden">{useWebSearch ? 'Web On' : 'Fast'}</span>
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  abortRef.current?.abort();
                  onMessagesChange([]);
                  setErrorMessage(null);
                  setIsLoading(false);
                }}
                className="aqua-tap inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/75 bg-white/70 px-3 text-[12px] font-semibold text-slate-700 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">New Chat</span>
              </button>
            )}
          </div>
        </div>

        {/* Mode Selector Pills */}
        <div
          role="tablist"
          aria-label="AI Guide mode"
          className="mt-2.5 flex flex-wrap items-center gap-1.5"
        >
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(opt.id)}
                className={`aqua-tap inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-semibold ${
                  active
                    ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_6px_14px_-4px_rgba(37,99,235,0.5)]'
                    : 'border border-white/65 bg-white/55 text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.12]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 sm:px-6 sm:py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-2 text-center sm:py-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/12 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300 sm:h-14 sm:w-14 sm:rounded-3xl">
              {useWebSearch ? (
                <Search className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
              ) : (
                <TrendingUp className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
              )}
            </div>
            <h3 className="mt-2.5 text-[20px] font-extrabold tracking-tight text-slate-950 text-balance dark:text-white sm:mt-3.5 sm:text-[22px]">
              {mode === 'syllabus'
                ? `Latest ${board.shortName} Syllabus & Updates`
                : mode === 'explain'
                  ? 'Learn Any Topic Step by Step'
                  : mode === 'plan'
                    ? 'Build Your Smart Revision Plan'
                    : 'Find Important Topics from Previous Papers'}
            </h3>
            <p className="mt-1 max-w-md text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 sm:mt-1.5 sm:text-[13.5px]">
              {useWebSearch
                ? `Powered by live Google Search for verified ${board.shortName} circulars, syllabus changes, and PYQ trends for `
                : `Instant syllabus answers tailored to ${board.shortName} question patterns for `}
              <strong>{bookLabel}</strong>.
            </p>

            <div className="mt-4 grid w-full max-w-2xl grid-cols-1 gap-2 sm:mt-6 sm:grid-cols-2 sm:gap-2.5">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendPrompt(prompt)}
                  className="ios-group aqua-tap min-h-[48px] rounded-2xl px-3.5 py-2.5 text-left text-[12.5px] font-semibold leading-snug text-slate-800 hover:bg-white hover:text-blue-700 dark:text-slate-100 dark:hover:bg-white/12 dark:hover:text-sky-300 sm:min-h-[56px] sm:px-4 sm:py-3 sm:text-[13px]"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {(onOpenPaperTab || onOpenQuizTab) && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:mt-5">
                {onOpenPaperTab && (
                  <button
                    type="button"
                    onClick={onOpenPaperTab}
                    className="aqua-tap inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/75 bg-white/75 px-3.5 text-[12.5px] font-semibold text-slate-800 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-100"
                  >
                    <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                    <span>Generate Exam Paper</span>
                  </button>
                )}
                {onOpenQuizTab && (
                  <button
                    type="button"
                    onClick={onOpenQuizTab}
                    className="aqua-tap inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/75 bg-white/75 px-3.5 text-[12.5px] font-semibold text-slate-800 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-100"
                  >
                    <ListChecks className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                    <span>Practice Quiz</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-3xl px-4 py-3 sm:max-w-[82%] ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-[14px] font-medium leading-relaxed text-white shadow-[0_8px_22px_-6px_rgba(37,99,235,0.52)]'
                      : 'ios-group text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {msg.role === 'user' ? (
                    msg.text
                  ) : (
                    <div>
                      <FormattedReply text={msg.text} />

                      {/* Verified Google Search Sources */}
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-3 border-t border-slate-900/[0.08] pt-2.5 dark:border-white/[0.1]">
                          <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                            <Globe className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            <span>Verified Web Sources</span>
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.sources.map((src) => (
                              <a
                                key={src.url}
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex max-w-full items-center gap-1 rounded-full border border-slate-200/80 bg-white/80 px-2.5 py-1 text-[11.5px] font-semibold text-blue-700 hover:bg-white hover:underline dark:border-white/15 dark:bg-white/[0.08] dark:text-sky-300 dark:hover:bg-white/[0.15]"
                              >
                                <span className="truncate max-w-[190px]">{src.domain || src.title}</span>
                                <ExternalLink className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {msg.webSearchFallback && (
                        <p className="mt-2.5 rounded-xl border border-amber-200/80 bg-amber-50/80 px-2.5 py-1.5 text-[11.5px] font-medium text-amber-800 dark:border-amber-400/25 dark:bg-amber-950/45 dark:text-amber-200">
                          Live web search quota isn&apos;t available on the current API key — answered directly from syllabus knowledge.
                        </p>
                      )}

                      {/* Footer Metadata & Copy */}
                      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        <span className="tabular-nums">
                          {typeof msg.elapsedMs === 'number'
                            ? `${(msg.elapsedMs / 1000).toFixed(1)}s`
                            : 'Live reply'}
                          {msg.sources && msg.sources.length > 0
                            ? ` · ${msg.sources.length} source${msg.sources.length === 1 ? '' : 's'}`
                            : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyReply(msg)}
                          className="aqua-tap inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold text-slate-500 hover:bg-slate-900/5 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                              <span className="text-emerald-700 dark:text-emerald-300">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="ios-group inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-medium text-slate-600 dark:text-slate-200">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-sky-400" aria-hidden="true" />
                  <span>{getStatusLabel(streamPhase)}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-[13px] text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/55 dark:text-rose-200"
          >
            <p className="font-semibold">Unable to reach AI Guide</p>
            <p className="mt-0.5 text-rose-700 dark:text-rose-300">{errorMessage}</p>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="border-t border-slate-900/[0.07] bg-white/40 p-3 dark:border-white/[0.08] dark:bg-black/20 sm:px-5 sm:py-3.5"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              useWebSearch
                ? `Ask anything about ${board.shortName} ${config.subject} (Live Google Search)…`
                : `Ask about ${config.subject} important topics…`
            }
            aria-label="Ask the AI Exam Guide"
            className="glass-input min-h-[46px] flex-1 rounded-full px-4 text-[14px] placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="Send message"
            className="glass-cta inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full text-white disabled:cursor-not-allowed disabled:opacity-55"
          >
            <Send className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </form>
    </section>
  );
}
