import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpenText, History } from 'lucide-react';
import type {
  AppTab,
  AssistantMessage,
  ClassLevel,
  DifficultyLevel,
  PaperConfig,
  PaperLanguage,
  QuestionPaper,
  QuizSet,
  SubjectName,
  TotalMarksOption,
} from './types/paper';
import { DEFAULT_BOARD_ID } from './data/boards';
import { SAMPLE_QUESTION_PAPER } from './data/samplePaper';
import {
  formatPaperAsPlainText,
  getBookChapterList,
  getDefaultBookForSelection,
  getDefaultSubjectForClass,
  getSubjectsForClass,
  summarizeSelectedChapters,
  toggleChapterSelection,
} from './utils/paperLogic';
import { BuilderPanel } from './components/BuilderPanel';
import { BlueprintPreview } from './components/BlueprintPreview';
import { ExamPaperSheet } from './components/ExamPaperSheet';
import { FloatingActionBar } from './components/FloatingActionBar';
import { HistorySheet } from './components/HistorySheet';
import { PillNavBar } from './components/PillNavBar';
import { BookPdfView } from './components/BookPdfView';
import { AiAssistantView } from './components/AiAssistantView';
import { QuizView } from './components/QuizView';

const STORAGE_KEY = 'pariksha-studio-history-v1';

const LOADING_PHASES = [
  'Mapping board blueprint…',
  'Drafting Sections A–D…',
  'Building marking scheme…',
  'Formatting exam sheet…',
];

function loadSavedPapers(): QuestionPaper[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const initialBook = getDefaultBookForSelection('9', 'Science');
  const initialChapters = getBookChapterList('9', 'Science', initialBook);

  const [activeTab, setActiveTab] = useState<AppTab>('paper');
  const [config, setConfig] = useState<PaperConfig>({
    boardId: DEFAULT_BOARD_ID,
    classLevel: '9',
    subject: 'Science',
    book: initialBook,
    chapter: summarizeSelectedChapters(initialChapters, initialChapters),
    selectedChapters: initialChapters,
    customTopic: '',
    language: 'English',
    difficulty: 'Medium',
    totalMarks: 40,
  });

  const [activePaper, setActivePaper] = useState<QuestionPaper | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<QuizSet | null>(null);
  const [mobileView, setMobileView] = useState<'builder' | 'paper'>('builder');
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingPhaseIndex, setLoadingPhaseIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [savedPapers, setSavedPapers] = useState<QuestionPaper[]>(() => loadSavedPapers());
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([]);

  const outputRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPapers.slice(0, 15)));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [savedPapers]);

  useEffect(() => {
    if (!isGenerating) {
      setLoadingPhaseIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingPhaseIndex((prev) => (prev + 1) % LOADING_PHASES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  const applySelection = (
    classLevel: ClassLevel,
    subject: SubjectName,
    book?: string
  ) => {
    const nextChapters = getBookChapterList(classLevel, subject, book);
    setConfig((prev) => ({
      ...prev,
      classLevel,
      subject,
      book,
      selectedChapters: nextChapters,
      chapter: summarizeSelectedChapters(nextChapters, nextChapters),
    }));
    setErrorMessage(null);
  };

  const handleBoardChange = (boardId: string) => {
    setConfig((prev) => ({ ...prev, boardId }));
    setErrorMessage(null);
  };

  const handleClassChange = (classLevel: ClassLevel) => {
    const allowedSubjects = getSubjectsForClass(classLevel);
    const nextSubject = allowedSubjects.includes(config.subject)
      ? config.subject
      : getDefaultSubjectForClass(classLevel);
    const nextBook = getDefaultBookForSelection(classLevel, nextSubject);
    applySelection(classLevel, nextSubject, nextBook);
  };

  const handleSubjectChange = (subject: SubjectName) => {
    const nextBook = getDefaultBookForSelection(config.classLevel, subject);
    applySelection(config.classLevel, subject, nextBook);
  };

  const handleBookChange = (bookId: string) => {
    applySelection(config.classLevel, config.subject, bookId);
  };

  const handleToggleChapter = (chapter: string) => {
    const allChapters = getBookChapterList(config.classLevel, config.subject, config.book);
    setConfig((prev) => {
      const current = prev.selectedChapters ?? allChapters;
      const next = toggleChapterSelection(current, chapter);
      return {
        ...prev,
        selectedChapters: next,
        chapter: summarizeSelectedChapters(next, allChapters),
      };
    });
    setErrorMessage(null);
  };

  const handleSelectAllChapters = () => {
    const allChapters = getBookChapterList(config.classLevel, config.subject, config.book);
    setConfig((prev) => ({
      ...prev,
      selectedChapters: allChapters,
      chapter: summarizeSelectedChapters(allChapters, allChapters),
    }));
    setErrorMessage(null);
  };

  const handleClearChapters = () => {
    const allChapters = getBookChapterList(config.classLevel, config.subject, config.book);
    setConfig((prev) => ({
      ...prev,
      selectedChapters: [],
      chapter: summarizeSelectedChapters([], allChapters),
    }));
  };

  const handleGenerate = async () => {
    const allChapters = getBookChapterList(config.classLevel, config.subject, config.book);
    if ((config.selectedChapters ?? []).length === 0) {
      setErrorMessage('Please select at least one chapter or tap "Entire Book" to cover all chapters.');
      return;
    }

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/generate-paper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...config,
          chapter: summarizeSelectedChapters(config.selectedChapters, allChapters),
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.paper) {
        setErrorMessage(
          data?.error || 'Could not generate the question paper right now. Please try again.'
        );
        return;
      }

      const generated = data.paper as QuestionPaper;
      setActivePaper(generated);
      setShowAnswerKey(false);
      setCopied(false);
      setMobileView('paper');
      setSavedPapers((prev) =>
        [generated, ...prev.filter((p) => p.id !== generated.id)].slice(0, 15)
      );

      window.setTimeout(() => {
        outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch {
      setErrorMessage('Network error while contacting the generator server. Please retry.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePreviewSample = () => {
    setErrorMessage(null);
    setActivePaper(SAMPLE_QUESTION_PAPER);
    setShowAnswerKey(false);
    setCopied(false);
    setActiveTab('paper');
    setMobileView('paper');
    window.setTimeout(() => {
      outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleCopyPaper = async () => {
    if (!activePaper) return;
    const text = formatPaperAsPlainText(activePaper, showAnswerKey);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDeleteSaved = (id: string) => {
    setSavedPapers((prev) => prev.filter((item) => item.id !== id));
  };

  const isViewingMobilePaper =
    activeTab === 'paper' && mobileView === 'paper' && Boolean(activePaper);

  return (
    <div className="liquid-mesh-bg relative min-h-screen overflow-x-clip">
      {/* Ambient floating mesh orbs behind glass */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="mesh-orb-a absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-sky-300/45 blur-[90px]" />
        <div className="mesh-orb-b absolute top-1/4 -right-24 h-[460px] w-[460px] rounded-full bg-indigo-300/38 blur-[100px]" />
        <div className="mesh-orb-a absolute -bottom-24 left-1/3 h-[380px] w-[380px] rounded-full bg-teal-200/40 blur-[90px]" />
      </div>

      {/* Unified Floating iOS Liquid Glass Navigation Capsule */}
      <header className="no-print sticky top-0 z-30 flex justify-center px-3 pt-3 sm:px-5 lg:pt-4">
        <div className="glass-liquid-dock flex h-[56px] w-full max-w-[920px] items-center justify-between gap-2 rounded-full px-2.5 sm:px-3.5 lg:w-auto lg:min-w-[820px] lg:gap-4">
          {/* Left: App Brand / Mobile Back */}
          <div className="flex min-w-0 items-center gap-2.5 pl-0.5">
            {isViewingMobilePaper && activePaper ? (
              <button
                type="button"
                onClick={() => setMobileView('builder')}
                aria-label="Back to paper builder"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/75 text-slate-800 shadow-sm transition-colors hover:bg-white lg:hidden"
              >
                <ArrowLeft className="h-[18px] w-[18px]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('paper');
                  setMobileView('builder');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-label="Pariksha Studio home"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-[0_8px_18px_-4px_rgba(37,99,235,0.58),inset_0_1px_0_rgba(255,255,255,0.4)] transition-transform active:scale-95"
              >
                <BookOpenText className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}

            <h1 className="truncate whitespace-nowrap text-[15.5px] font-bold tracking-tight text-slate-900">
              {isViewingMobilePaper && activePaper ? (
                <span className="lg:hidden">
                  Class {activePaper.classLevel} · {activePaper.subject}
                </span>
              ) : null}
              <span className={isViewingMobilePaper && activePaper ? 'hidden lg:inline' : ''}>
                Pariksha Studio
              </span>
            </h1>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-slate-900/[0.08] lg:block"
          />

          {/* Center: Desktop Liquid Pill Navigation Bar */}
          <PillNavBar
            activeTab={activeTab}
            onChange={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            variant="desktop"
          />

          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-slate-900/[0.08] lg:block"
          />

          {/* Right: Saved Papers Button */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              aria-label={`Saved papers (${savedPapers.length})`}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/85 bg-white/70 px-3.5 text-[13px] font-semibold text-slate-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-colors hover:bg-white active:scale-[0.97]"
            >
              <History className="h-4 w-4 text-blue-600" aria-hidden="true" />
              <span>Saved</span>
              {savedPapers.length > 0 && (
                <span className="text-[12px] font-bold text-blue-700 tabular-nums">
                  {savedPapers.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Shell */}
      <main className="relative z-10 mx-auto max-w-7xl px-3 pt-3 pb-28 sm:px-5 lg:pt-4 lg:pb-12">
        {activeTab === 'paper' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[410px_minmax(0,1fr)] lg:items-start lg:gap-7 xl:grid-cols-[430px_minmax(0,1fr)]">
            {/* Left Column: Step-by-Step Builder */}
            <div
              className={`no-print lg:sticky lg:top-[78px] ${
                isViewingMobilePaper ? 'hidden lg:block' : 'block'
              }`}
            >
              <BuilderPanel
                config={config}
                isGenerating={isGenerating}
                loadingPhase={LOADING_PHASES[loadingPhaseIndex]}
                errorMessage={errorMessage}
                hasActivePaper={Boolean(activePaper)}
                onBoardChange={handleBoardChange}
                onClassChange={handleClassChange}
                onSubjectChange={handleSubjectChange}
                onBookChange={handleBookChange}
                onToggleChapter={handleToggleChapter}
                onSelectAllChapters={handleSelectAllChapters}
                onClearChapters={handleClearChapters}
                onCustomTopicChange={(customTopic) =>
                  setConfig((prev) => ({ ...prev, customTopic }))
                }
                onLanguageChange={(language: PaperLanguage) =>
                  setConfig((prev) => ({ ...prev, language }))
                }
                onDifficultyChange={(difficulty: DifficultyLevel) =>
                  setConfig((prev) => ({ ...prev, difficulty }))
                }
                onTotalMarksChange={(totalMarks: TotalMarksOption) =>
                  setConfig((prev) => ({ ...prev, totalMarks }))
                }
                onGenerate={handleGenerate}
                onPreviewSample={handlePreviewSample}
                onOpenBookPdf={() => setActiveTab('pdf')}
              />
            </div>

            {/* Right Column: Live Blueprint Preview or Printable CBSE Exam Sheet */}
            <div
              ref={outputRef}
              className={`print-only-full scroll-mt-[84px] ${
                isViewingMobilePaper ? 'block' : 'hidden lg:block'
              }`}
            >
              {activePaper ? (
                <div>
                  <ExamPaperSheet paper={activePaper} showAnswerKey={showAnswerKey} />
                  <FloatingActionBar
                    showAnswerKey={showAnswerKey}
                    copied={copied}
                    onToggleAnswerKey={() => setShowAnswerKey((prev) => !prev)}
                    onCopy={handleCopyPaper}
                    onPrint={handlePrint}
                  />
                </div>
              ) : (
                <BlueprintPreview
                  config={config}
                  isGenerating={isGenerating}
                  loadingPhase={LOADING_PHASES[loadingPhaseIndex]}
                  onPreviewSample={handlePreviewSample}
                />
              )}
            </div>
          </div>
        )}

        {activeTab === 'quiz' && (
          <QuizView
            config={config}
            quiz={activeQuiz}
            onQuizChange={setActiveQuiz}
            onOpenPaperTab={() => {
              setActiveTab('paper');
              setMobileView('builder');
            }}
          />
        )}

        {activeTab === 'pdf' && (
          <BookPdfView
            config={config}
            onBoardChange={handleBoardChange}
            onClassChange={handleClassChange}
            onSubjectChange={handleSubjectChange}
            onBookChange={handleBookChange}
            onUseEntireBook={() => {
              handleSelectAllChapters();
              setActiveTab('paper');
              setMobileView('builder');
            }}
            onPracticeChapterQuiz={(chapter) => {
              setConfig((prev) => ({
                ...prev,
                selectedChapters: [chapter],
                chapter,
              }));
              setActiveQuiz(null);
              setActiveTab('quiz');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'assistant' && (
          <AiAssistantView
            config={config}
            messages={assistantMessages}
            onMessagesChange={setAssistantMessages}
          />
        )}
      </main>

      {/* Mobile Floating Pill-Shaped Bottom Navigation Bar */}
      {!isViewingMobilePaper && (
        <PillNavBar
          activeTab={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          variant="mobile"
        />
      )}

      <HistorySheet
        open={historyOpen}
        papers={savedPapers}
        onClose={() => setHistoryOpen(false)}
        onSelect={(paper) => {
          setActivePaper(paper);
          setShowAnswerKey(false);
          setCopied(false);
          setActiveTab('paper');
          setMobileView('paper');
        }}
        onDelete={handleDeleteSaved}
      />
    </div>
  );
}
