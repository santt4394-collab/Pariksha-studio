import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Eye,
  ListChecks,
  Loader2,
  RotateCcw,
  Timer,
  XCircle,
} from 'lucide-react';
import type { PaperConfig, QuizCountOption, QuizSet } from '../types/paper';
import { getBoardById } from '../data/boards';
import { SAMPLE_QUIZ_SET } from '../data/sampleQuiz';
import {
  QUIZ_COUNT_OPTIONS,
  getBookChapterList,
  getBookLabel,
  summarizeSelectedChapters,
} from '../utils/paperLogic';
import { LiquidSegmentedToggle } from './LiquidSegmentedToggle';

interface QuizViewProps {
  config: PaperConfig;
  quiz: QuizSet | null;
  savedQuizzes?: QuizSet[];
  onQuizChange: (quiz: QuizSet | null) => void;
  onSelectSavedQuiz?: (quiz: QuizSet) => void;
  onOpenPaperTab: () => void;
  onQuizComplete?: (
    quiz: QuizSet,
    score: number,
    totalQuestions: number,
    timeSpentSeconds: number,
    answers: Record<number, number>
  ) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const TIMER_DURATION_OPTIONS = [5, 10, 15, 20, 30] as const;

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function QuizView({
  config,
  quiz,
  savedQuizzes = [],
  onQuizChange,
  onSelectSavedQuiz,
  onOpenPaperTab,
  onQuizComplete,
}: QuizViewProps) {
  const [questionCount, setQuestionCount] = useState<QuizCountOption>(10);
  const [timedMode, setTimedMode] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState<number>(10);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [completed, setCompleted] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [autoSubmitted, setAutoSubmitted] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const submittedRef = useRef(false);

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

  const resetRunner = (nextQuiz?: QuizSet | null) => {
    setCurrentIndex(0);
    setAnswers({});
    setCompleted(false);
    setAutoSubmitted(false);
    setElapsedSeconds(0);
    startedAtRef.current = Date.now();
    submittedRef.current = false;
    const count = (nextQuiz ?? quiz)?.questions.length ?? questionCount;
    setRemainingSeconds(Math.max(1, timedMode ? timerMinutes : count) * 60);
  };

  const finishQuiz = (
    targetQuiz: QuizSet,
    answerMap: Record<number, number>,
    wasTimedOut = false
  ) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const spent = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    const finalScore = targetQuiz.questions.reduce(
      (acc, q) => acc + (answerMap[q.number] === q.correctIndex ? 1 : 0),
      0
    );
    setElapsedSeconds(spent);
    setAutoSubmitted(wasTimedOut);
    setCompleted(true);
    onQuizComplete?.(targetQuiz, finalScore, targetQuiz.questions.length, spent, answerMap);
  };

  useEffect(() => {
    if (!quiz) return;
    startedAtRef.current = Date.now();
    submittedRef.current = false;
    if (timedMode) {
      setRemainingSeconds(Math.max(1, timerMinutes) * 60);
    }
  }, [quiz?.id, timedMode, timerMinutes]);

  useEffect(() => {
    if (!quiz || completed || !timedMode) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [quiz, completed, timedMode]);

  useEffect(() => {
    if (quiz && !completed && timedMode && remainingSeconds === 0 && !submittedRef.current) {
      finishQuiz(quiz, answers, true);
    }
  }, [remainingSeconds, quiz, completed, timedMode, answers]);

  const handleGenerateQuiz = async () => {
    if ((config.selectedChapters ?? []).length === 0) {
      setErrorMessage(
        'Please select at least one chapter on the Paper tab before generating a quiz.'
      );
      return;
    }

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...config,
          chapter: chapterSummary,
          questionCount,
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.quiz) {
        setErrorMessage(
          data?.error || 'Could not generate the quiz right now. Please try again.'
        );
        return;
      }

      const generated = data.quiz as QuizSet;
      onQuizChange(generated);
      resetRunner(generated);
    } catch {
      setErrorMessage('Network error while contacting the quiz generator. Please retry.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStartSampleQuiz = () => {
    setErrorMessage(null);
    onQuizChange(SAMPLE_QUIZ_SET);
    resetRunner(SAMPLE_QUIZ_SET);
  };

  const handleSelectOption = (questionNumber: number, optionIndex: number) => {
    if (answers[questionNumber] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [questionNumber]: optionIndex }));
  };

  const handleNext = () => {
    if (!quiz) return;
    if (currentIndex + 1 < quiz.questions.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      finishQuiz(quiz, answers, false);
    }
  };

  const handleRetryWrong = () => {
    if (!quiz) return;
    const wrongQuestions = quiz.questions
      .filter((q) => answers[q.number] !== q.correctIndex)
      .map((q, idx) => ({ ...q, number: idx + 1 }));
    if (wrongQuestions.length === 0) {
      resetRunner(quiz);
      return;
    }
    const retryQuiz: QuizSet = {
      ...quiz,
      id: `${quiz.id}-retry-${Date.now()}`,
      quizTitle: `Retry: ${quiz.quizTitle}`,
      questions: wrongQuestions,
      isSample: true,
    };
    onQuizChange(retryQuiz);
    resetRunner(retryQuiz);
  };

  const handleNewQuiz = () => {
    onQuizChange(null);
    resetRunner(null);
    setErrorMessage(null);
  };

  const totalQuestions = quiz?.questions.length ?? 0;
  const correctCount = quiz
    ? quiz.questions.reduce(
        (acc, q) => acc + (answers[q.number] === q.correctIndex ? 1 : 0),
        0
      )
    : 0;
  const wrongCount = Math.max(0, totalQuestions - correctCount);
  const answeredCount = Object.keys(answers).length;
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  // 1. Setup Screen
  if (!quiz) {
    return (
      <section
        aria-label="Quiz Generator"
        className="glass-card sheet-enter mx-auto max-w-2xl rounded-3xl p-5 sm:p-8"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-900/[0.07] pb-4 dark:border-white/[0.08]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_10px_22px_-6px_rgba(37,99,235,0.58)]">
              <ListChecks className="h-5.5 w-5.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[22px] font-extrabold tracking-tight text-slate-950 dark:text-white">
                Interactive Quiz Generator
              </h2>
              <p className="mt-0.5 text-[12.5px] font-medium text-slate-500 dark:text-slate-400">
                {board.shortName} · Class {config.classLevel} · {config.subject}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPaperTab}
            className="aqua-tap min-h-[36px] shrink-0 whitespace-nowrap rounded-full border border-white/70 bg-white/65 px-3 text-[12px] font-semibold text-blue-700 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-sky-300 dark:hover:bg-white/15"
          >
            Change Syllabus
          </button>
        </div>

        {/* Active Context Summary */}
        <div className="ios-group mt-4 grid grid-cols-1 gap-3 rounded-3xl p-4 text-[13px] sm:grid-cols-2">
          <div>
            <span className="block text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
              Board
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">{board.name}</span>
          </div>
          <div>
            <span className="block text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
              Textbook
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">{bookLabel}</span>
          </div>
          <div>
            <span className="block text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
              Chapters
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {config.customTopic.trim()
                ? `${chapterSummary} — ${config.customTopic.trim()}`
                : chapterSummary}
            </span>
          </div>
          <div>
            <span className="block text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
              Difficulty &amp; Language
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {config.difficulty} ·{' '}
              {config.language === 'Hindi'
                ? 'हिंदी (Hindi)'
                : config.language === 'Bilingual'
                  ? 'EN + हिं (Bilingual)'
                  : 'English'}
            </span>
          </div>
        </div>

        {/* Question Count Toggle */}
        <div className="mt-5">
          <span className="mb-1.5 block text-[12.5px] font-semibold text-slate-700 dark:text-slate-300">
            Number of Questions
          </span>
          <LiquidSegmentedToggle<QuizCountOption>
            label="Select quiz question count"
            value={questionCount}
            onChange={(count) => {
              setQuestionCount(count);
              setTimerMinutes(count);
            }}
            options={QUIZ_COUNT_OPTIONS.map((count) => ({
              value: count,
              label: `${count} Qs`,
            }))}
          />
        </div>

        {/* Timed Mock Exam Toggle */}
        <div className="ios-group mt-4 rounded-3xl p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300">
                <Timer className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-slate-900 dark:text-white">
                  Timed Mock Exam Mode
                </p>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                  Live countdown timer with auto-submit
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={timedMode}
              data-testid="quiz-timed-toggle"
              onClick={() => setTimedMode((prev) => !prev)}
              className={`aqua-tap relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                timedMode
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600'
                  : 'bg-slate-300/80 dark:bg-white/15'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                  timedMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          {timedMode && (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-900/[0.06] pt-3 dark:border-white/[0.08]">
              {TIMER_DURATION_OPTIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setTimerMinutes(mins)}
                  className={`aqua-tap min-h-[32px] rounded-full px-3 text-[12px] font-semibold tabular-nums ${
                    timerMinutes === mins
                      ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white'
                      : 'border border-white/70 bg-white/60 text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/[0.07] dark:text-slate-200'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          )}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200/90 bg-rose-50/90 px-4 py-3 text-[13px] text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/55 dark:text-rose-200"
          >
            <p className="font-semibold">Unable to generate quiz</p>
            <p className="mt-0.5 text-rose-700 dark:text-rose-300">{errorMessage}</p>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={handleGenerateQuiz}
            disabled={isGenerating}
            className="glass-cta relative flex min-h-[50px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-6 text-[15px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-90"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Generating Quiz…</span>
              </>
            ) : (
              <>
                <ListChecks className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>Generate {questionCount}-Question Quiz</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleStartSampleQuiz}
            disabled={isGenerating}
            className="aqua-tap inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/80 bg-white/75 px-5 text-[13.5px] font-semibold text-slate-800 shadow-sm hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
          >
            <Eye className="h-4 w-4 text-blue-600 dark:text-sky-400" aria-hidden="true" />
            <span>Try Sample Quiz</span>
          </button>
        </div>

        {savedQuizzes.length > 0 && onSelectSavedQuiz && (
          <div className="mt-5 border-t border-slate-900/[0.07] pt-4 dark:border-white/[0.08]">
            <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
              <span>Saved for Offline Practice</span>
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {savedQuizzes.slice(0, 4).map((sq) => (
                <button
                  key={sq.id}
                  type="button"
                  onClick={() => {
                    onSelectSavedQuiz(sq);
                    resetRunner(sq);
                  }}
                  className="ios-group aqua-tap rounded-2xl px-3.5 py-2.5 text-left"
                >
                  <p className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
                    {sq.quizTitle}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                    {sq.boardName} · {sq.questions.length} Qs · {sq.difficulty}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  // 2. Score Summary & Answer Review
  if (completed) {
    const scoreLabel =
      percentage >= 80
        ? 'Excellent Mastery'
        : percentage >= 60
          ? 'Good Progress'
          : 'Keep Practicing';

    return (
      <section
        aria-label="Quiz results"
        data-testid="quiz-summary"
        className="glass-card sheet-enter mx-auto max-w-3xl rounded-3xl p-5 sm:p-8"
      >
        <div className="flex flex-col items-center border-b border-slate-900/[0.07] pb-6 text-center dark:border-white/[0.08]">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-600/12 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">
            <Award className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[12px] font-semibold text-blue-700 dark:text-sky-400">
            {quiz.boardName} · Class {quiz.classLevel} · {quiz.subject}
            {quiz.isSample ? ' · Sample Quiz' : ''}
          </p>
          <h2 className="mt-1 text-[26px] font-extrabold tracking-tight text-slate-950 dark:text-white">
            {scoreLabel}
          </h2>
          <p className="mt-2 text-[44px] leading-none font-extrabold tracking-tight text-slate-950 tabular-nums dark:text-white">
            {correctCount}
            <span className="text-[26px] font-semibold text-slate-400"> / {totalQuestions}</span>
          </p>
          <p className="mt-1.5 text-[14px] font-semibold text-slate-600 tabular-nums dark:text-slate-300">
            {percentage}% accuracy
            {elapsedSeconds > 0
              ? ` · ${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s`
              : ''}
            {autoSubmitted ? ' · Time up' : ''}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {wrongCount > 0 && (
              <button
                type="button"
                onClick={handleRetryWrong}
                className="aqua-tap inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50 px-5 text-[13.5px] font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Retry Wrong ({wrongCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => resetRunner(quiz)}
              className="glass-cta inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full px-5 text-[13.5px] font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retake Quiz</span>
            </button>
            <button
              type="button"
              onClick={handleNewQuiz}
              className="aqua-tap inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-white/80 bg-white/80 px-5 text-[13.5px] font-semibold text-slate-800 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
            >
              <span>New Quiz</span>
            </button>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="mb-3 text-[15px] font-bold text-slate-950 dark:text-white">
            Answer Review
          </h3>
          <div className="space-y-3">
            {quiz.questions.map((q) => {
              const userChoice = answers[q.number];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <article
                  key={q.number}
                  className="ios-group rounded-3xl p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[14px] font-semibold leading-snug text-slate-900 dark:text-white">
                      <span className="mr-1.5 text-slate-500 tabular-nums dark:text-slate-400">
                        Q{q.number}.
                      </span>
                      {q.question}
                    </p>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                        isCorrect
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Incorrect</span>
                        </>
                      )}
                    </span>
                  </div>

                  <p className="mt-2 text-[13px] text-slate-700 dark:text-slate-200">
                    <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                      Correct Answer:{' '}
                    </span>
                    {OPTION_LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                  </p>
                  {!isCorrect && userChoice !== undefined && (
                    <p className="mt-0.5 text-[13px] text-rose-700 dark:text-rose-300">
                      <span className="font-semibold">Your Answer: </span>
                      {OPTION_LETTERS[userChoice]}. {q.options[userChoice]}
                    </p>
                  )}
                  <p className="mt-2 rounded-2xl bg-slate-900/[0.045] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
                    {q.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // 3. Active Interactive Runner
  const currentQ = quiz.questions[currentIndex];
  const selectedOption = answers[currentQ.number];
  const isAnswered = selectedOption !== undefined;
  const isCorrect = selectedOption === currentQ.correctIndex;
  const progressPercent = ((currentIndex + (isAnswered ? 1 : 0)) / totalQuestions) * 100;

  return (
    <section
      aria-label="Active quiz"
      data-testid="quiz-runner"
      className="glass-card sheet-enter mx-auto max-w-3xl rounded-3xl p-5 sm:p-8"
    >
      {/* Runner Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold text-blue-700 dark:text-sky-400">
            {quiz.boardName} · {quiz.quizTitle}
          </p>
          <p className="mt-0.5 text-[13px] font-semibold text-slate-600 tabular-nums dark:text-slate-300">
            Question {currentIndex + 1} of {totalQuestions}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {timedMode && (
            <span
              data-testid="quiz-countdown"
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[12.5px] font-bold tabular-nums ${
                remainingSeconds <= 60
                  ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200'
                  : 'border-amber-200/80 bg-amber-50/90 text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200'
              }`}
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{formatTimer(remainingSeconds)}</span>
            </span>
          )}
          <span
            data-testid="quiz-live-score"
            className="rounded-full border border-white/80 bg-white/75 px-3 py-1.5 text-[12.5px] font-bold text-slate-800 tabular-nums dark:border-white/15 dark:bg-white/10 dark:text-white"
          >
            Score: {correctCount}/{answeredCount}
          </span>
          <button
            type="button"
            onClick={handleNewQuiz}
            className="aqua-tap min-h-[34px] whitespace-nowrap rounded-full bg-slate-900/[0.06] px-3 text-[12px] font-semibold text-slate-600 hover:bg-slate-900/[0.1] hover:text-slate-900 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15 dark:hover:text-white"
          >
            Exit
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-900/[0.07] dark:bg-white/[0.1]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-300"
          style={{ width: `${Math.max(progressPercent, 6)}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="mt-5">
        {currentQ.topic && (
          <p className="mb-1.5 text-[12px] font-medium text-slate-500 dark:text-slate-400">
            {currentQ.topic}
          </p>
        )}
        <h2 className="text-[20px] leading-snug font-bold tracking-tight text-slate-950 dark:text-white sm:text-[22px]">
          {currentQ.question}
        </h2>

        {/* 4 Tappable Options */}
        <div className="mt-5 space-y-2.5">
          {currentQ.options.map((opt, idx) => {
            const isThisSelected = selectedOption === idx;
            const isThisCorrect = idx === currentQ.correctIndex;

            let optionStyle =
              'border-white/70 bg-white/65 text-slate-900 hover:bg-white hover:border-blue-200 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-100 dark:hover:bg-white/[0.12] dark:hover:border-sky-400/40';
            if (isAnswered) {
              if (isThisCorrect) {
                optionStyle =
                  'border-emerald-300 bg-emerald-50/95 text-emerald-950 ring-1 ring-emerald-300 dark:border-emerald-500/45 dark:bg-emerald-500/15 dark:text-emerald-100 dark:ring-emerald-500/40';
              } else if (isThisSelected) {
                optionStyle =
                  'border-rose-300 bg-rose-50/95 text-rose-950 ring-1 ring-rose-300 dark:border-rose-500/45 dark:bg-rose-500/15 dark:text-rose-100 dark:ring-rose-500/40';
              } else {
                optionStyle =
                  'border-white/50 bg-white/40 text-slate-500 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-slate-500';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                data-testid={`quiz-option-${idx}`}
                disabled={isAnswered}
                onClick={() => handleSelectOption(currentQ.number, idx)}
                className={`aqua-tap flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-[14.5px] font-medium disabled:cursor-default ${optionStyle}`}
              >
                <span className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                      isAnswered && isThisCorrect
                        ? 'bg-emerald-600 text-white'
                        : isAnswered && isThisSelected && !isThisCorrect
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-900/[0.07] text-slate-700 dark:bg-white/15 dark:text-slate-200'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </span>

                {isAnswered && isThisCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Correct</span>
                  </span>
                )}
                {isAnswered && isThisSelected && !isThisCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-bold text-rose-700 dark:text-rose-300">
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Incorrect</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Instant Explanation Feedback */}
        {isAnswered && (
          <div
            data-testid="quiz-feedback"
            className={`mt-4 rounded-2xl border p-4 text-[13.5px] leading-relaxed ${
              isCorrect
                ? 'border-emerald-200 bg-emerald-50/90 text-emerald-950 dark:border-emerald-500/35 dark:bg-emerald-500/12 dark:text-emerald-100'
                : 'border-rose-200 bg-rose-50/90 text-rose-950 dark:border-rose-500/35 dark:bg-rose-500/12 dark:text-rose-100'
            }`}
          >
            <p className="flex items-center gap-1.5 font-bold">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-800 dark:text-emerald-300">Correct!</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-rose-700 dark:text-rose-400" aria-hidden="true" />
                  <span className="text-rose-800 dark:text-rose-300">
                    Incorrect — Right answer is {OPTION_LETTERS[currentQ.correctIndex]}
                  </span>
                </>
              )}
            </p>
            <p className="mt-1">{currentQ.explanation}</p>
          </div>
        )}

        {/* Next / Finish Action */}
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            disabled={!isAnswered}
            onClick={handleNext}
            className="glass-cta inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-full px-6 text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>
              {currentIndex + 1 < totalQuestions ? 'Next Question' : 'View Score Summary'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
