import { useEffect, useRef, useState } from 'react';
import {
  BotMessageSquare,
  Loader2,
  RotateCcw,
  Send,
  TrendingUp,
} from 'lucide-react';
import type { AssistantMessage, PaperConfig } from '../types/paper';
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
}

const STARTER_PROMPTS = [
  'What are the most important topics from previous papers for this book?',
  'List high-weightage chapters for the final exam and why they matter.',
  'Which 3-mark and 5-mark questions get repeated most often?',
  'Give me a quick formula, key terms, and revision checklist.',
];

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-950">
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
    <div className="space-y-1.5 text-[14px] leading-relaxed text-slate-800">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="pt-1.5 text-[13.5px] font-bold text-slate-900">
              {renderInlineBold(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="pt-2 text-[14.5px] font-bold text-slate-950">
              {renderInlineBold(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h3 key={idx} className="pt-2 text-[15px] font-bold text-slate-950">
              {renderInlineBold(line.slice(2))}
            </h3>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <p key={idx} className="flex items-start gap-2 pl-1">
              <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600/70" />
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

export function AiAssistantView({
  config,
  messages,
  onMessagesChange,
}: AiAssistantViewProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const board = getBoardById(config.boardId);
  const bookLabel =
    getBookLabel(config.classLevel, config.subject, config.book) ??
    `Class ${config.classLevel} ${config.subject}`;
  const allChapters = getBookChapterList(config.classLevel, config.subject, config.book);
  const chapterSummary = summarizeSelectedChapters(config.selectedChapters, allChapters);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    onMessagesChange(nextHistory);
    setInput('');
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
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
      const data = await response.json();

      if (!response.ok || !data.reply) {
        setErrorMessage(data?.error || 'Could not get an answer from the AI Guide right now.');
        return;
      }

      const botMsg: AssistantMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        createdAt: new Date().toISOString(),
      };
      onMessagesChange((prev) => [...prev, botMsg]);
    } catch {
      setErrorMessage('Network error while contacting the AI Guide. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      aria-label="AI Study Guide"
      className="glass-card sheet-enter mx-auto flex min-h-[580px] max-w-4xl flex-col overflow-hidden rounded-[28px] lg:h-[calc(100vh-116px)] lg:max-h-[780px]"
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-3 border-b border-slate-900/[0.07] px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-[0_8px_18px_-6px_rgba(37,99,235,0.55)]">
            <BotMessageSquare className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-[16px] font-bold tracking-tight text-slate-900">
              AI Exam Guide
            </h2>
            <p className="truncate text-[12px] font-medium text-slate-500">
              {board.shortName} · Class {config.classLevel} · {config.subject} · {bookLabel} · {chapterSummary}
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onMessagesChange([]);
              setErrorMessage(null);
            }}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/80 bg-white/70 px-3 text-[12.5px] font-semibold text-slate-700 hover:bg-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Chat</span>
          </button>
        )}
      </header>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-700">
              <TrendingUp className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-[19px] font-bold tracking-tight text-slate-900 text-balance">
              Find Important Topics from Previous Papers
            </h3>
            <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-slate-600">
              Ask about high-weightage chapters, repeated {board.shortName} question patterns, formulas, or revision plans tailored to <strong>{bookLabel}</strong>.
            </p>

            <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendPrompt(prompt)}
                  className="min-h-[54px] rounded-2xl border border-white/85 bg-white/70 px-4 py-3 text-left text-[13px] font-semibold leading-snug text-slate-800 shadow-sm transition-all hover:bg-white hover:text-blue-700 active:scale-[0.98]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-[22px] px-4 py-3 sm:max-w-[80%] ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-[14px] font-medium leading-relaxed text-white shadow-[0_8px_20px_-6px_rgba(37,99,235,0.5)]'
                      : 'border border-white/85 bg-white/85 text-slate-900 shadow-sm'
                  }`}
                >
                  {msg.role === 'user' ? msg.text : <FormattedReply text={msg.text} />}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/85 bg-white/80 px-4 py-2.5 text-[13px] font-medium text-slate-600 shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
                  <span>Analyzing syllabus &amp; exam trends…</span>
                </div>
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-[13px] text-rose-800"
          >
            <p className="font-semibold">Unable to reach AI Guide</p>
            <p className="mt-0.5 text-rose-700">{errorMessage}</p>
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
        className="border-t border-slate-900/[0.07] bg-white/45 p-3 sm:px-5 sm:py-3.5"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about ${config.subject} important topics…`}
            aria-label="Ask the AI Exam Guide"
            className="glass-input min-h-[46px] flex-1 rounded-full px-4 text-[14px] text-slate-900 placeholder:text-slate-400"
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
