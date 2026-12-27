import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  ListChecks,
  Loader2,
  RotateCcw,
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
  onQuizChange: (quiz: QuizSet | null) => void;
  onOpenPaperTab: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizView({
  config,
  quiz,
  onQuizChange,
  onOpenPaperTab,
}: QuizViewProps) {
  const [questionCount, setQuestionCount] = useState<QuizCountOption>(10);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [completed, setCompleted] = useState(false);

  const board = getBoardById(config.boardId);
  const bookLabel =
    getBookLabel(config.classLevel, config.subject, config.book) ??
    `Class ${config.classLevel} ${config.subject}`;
  const allChapters = getBookChapterList(config.classLevel, config.subject, config.book);
  const chapterSummary = summarizeSelectedChapters(config.selectedChapters, allChapters);

  const resetRunner = () => {
    setCurrentIndex(0);
    setAnswers({});
    setCompleted(false);
  };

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

      onQuizChange(data.quiz as QuizSet);
      resetRunner();
    } catch {
      setErrorMessage('Network error while contacting the quiz generator. Please retry.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStartSampleQuiz = () => {
    setErrorMessage(null);
    onQuizChange(SAMPLE_QUIZ_SET);
    resetRunner();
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
      setCompleted(true);
    }
  };

  const handleNewQuiz = () => {
    onQuizChange(null);
    resetRunner();
    setErrorMessage(null);
  };

  const totalQuestions = quiz?.questions.length ?? 0;
  const correctCount = quiz
    ? quiz.questions.reduce(
        (acc, q) => acc + (answers[q.number] === q.correctIndex ? 1 : 0),
        0
      )
    : 0;
  const answeredCount = Object.keys(answers).length;
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  // 1. Setup Screen
  if (!quiz) {
    return (
      <section
        aria-label="Quiz Generator"
        className="glass-card sheet-enter mx-auto max-w-2xl rounded-[28px] p-5 sm:p-7"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-900/[0.07] pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-[0_8px_18px_-6px_rgba(37,99,235,0.55)]">
              <ListChecks className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[19px] font-bold tracking-tight text-slate-900">
                Interactive Quiz Generator
              </h2>
              <p className="mt-0.5 text-[12.5px] font-medium text-slate-500">
                {board.shortName} · Class {config.classLevel} · {config.subject}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPaperTab}
            className="min-h-[36px] shrink-0 whitespace-nowrap rounded-full border border-white/80 bg-white/65 px-3 text-[12px] font-semibold text-blue-700 hover:bg-white"
          >
            Change Syllabus
          </button>
        </div>

        {/* Active Context Summary */}
        <div className="mt-4 grid grid-cols-1 gap-2 rounded-2xl border border-white/80 bg-white/55 p-3.5 text-[13px] text-slate-700 sm:grid-cols-2">
          <div>
            <span className="block text-[11.5px] font-medium text-slate-500">Board</span>
            <span className="font-semibold text-slate-900">{board.name}</span>
          </div>
          <div>
            <span className="block text-[11.5px] font-medium text-slate-500">Textbook</span>
            <span className="font-semibold text-slate-900">{bookLabel}</span>
          </div>
          <div>
            <span className="block text-[11.5px] font-medium text-slate-500">Chapters</span>
            <span className="font-semibold text-slate-900">
              {config.customTopic.trim()
                ? `${chapterSummary} — ${config.customTopic.trim()}`
                : chapterSummary}
            </span>
          </div>
          <div>
            <span className="block text-[11.5px] font-medium text-slate-500">
              Difficulty &amp; Language
            </span>
            <span className="font-semibold text-slate-900">
              {config.difficulty} · {config.language === 'Hindi' ? 'हिंदी (Hindi)' : 'English'}
            </span>
          </div>
        </div>

        {/* Question Count Toggle */}
        <div className="mt-5">
          <span className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">
            Number of Questions
          </span>
          <LiquidSegmentedToggle<QuizCountOption>
            label="Select quiz question count"
            value={questionCount}
            onChange={setQuestionCount}
            options={QUIZ_COUNT_OPTIONS.map((count) => ({
              value: count,
              label: `${count} Qs`,
            }))}
          />
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200/90 bg-rose-50/90 px-4 py-3 text-[13px] text-rose-800"
          >
            <p className="font-semibold">Unable to generate quiz</p>
            <p className="mt-0.5 text-rose-700">{errorMessage}</p>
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
            className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/90 bg-white/75 px-5 text-[13.5px] font-semibold text-slate-800 shadow-sm transition-colors hover:bg-white active:scale-[0.98]"
          >
            <Eye className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <span>Try Sample Quiz</span>
          </button>
        </div>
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
        className="glass-card sheet-enter mx-auto max-w-3xl rounded-[28px] p-5 sm:p-7"
      >
        <div className="flex flex-col items-center border-b border-slate-900/[0.07] pb-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-blue-600/10 text-blue-700">
            <Award className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[12px] font-semibold text-blue-700">
            {quiz.boardName} · Class {quiz.classLevel} · {quiz.subject}
            {quiz.isSample ? ' · Sample Quiz' : ''}
          </p>
          <h2 className="mt-1 text-[24px] font-bold tracking-tight text-slate-900">
            {scoreLabel}
          </h2>
          <p className="mt-2 text-[42px] leading-none font-extrabold tracking-tight text-slate-950 tabular-nums">
            {correctCount}
            <span className="text-[24px] font-semibold text-slate-400"> / {totalQuestions}</span>
          </p>
          <p className="mt-1.5 text-[14px] font-semibold text-slate-600 tabular-nums">
            {percentage}% accuracy
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={resetRunner}
              className="glass-cta inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full px-5 text-[13.5px] font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retake Quiz</span>
            </button>
            <button
              type="button"
              onClick={handleNewQuiz}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-white/90 bg-white/80 px-5 text-[13.5px] font-semibold text-slate-800 hover:bg-white"
            >
              <span>New Quiz</span>
            </button>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="mb-3 text-[14px] font-bold text-slate-900">Answer Review</h3>
          <div className="space-y-3">
            {quiz.questions.map((q) => {
              const userChoice = answers[q.number];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <article
                  key={q.number}
                  className="rounded-2xl border border-white/85 bg-white/70 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[14px] font-semibold leading-snug text-slate-900">
                      <span className="mr-1.5 text-slate-500 tabular-nums">Q{q.number}.</span>
                      {q.question}
                    </p>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                        isCorrect
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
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

                  <p className="mt-2 text-[13px] text-slate-700">
                    <span className="font-semibold text-emerald-800">Correct Answer: </span>
                    {OPTION_LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                  </p>
                  {!isCorrect && userChoice !== undefined && (
                    <p className="mt-0.5 text-[13px] text-rose-700">
                      <span className="font-semibold">Your Answer: </span>
                      {OPTION_LETTERS[userChoice]}. {q.options[userChoice]}
                    </p>
                  )}
                  <p className="mt-2 rounded-xl bg-slate-900/[0.04] px-3 py-2 text-[12.5px] leading-relaxed text-slate-600">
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
      className="glass-card sheet-enter mx-auto max-w-3xl rounded-[28px] p-5 sm:p-7"
    >
      {/* Runner Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold text-blue-700">
            {quiz.boardName} · {quiz.quizTitle}
          </p>
          <p className="mt-0.5 text-[13px] font-semibold text-slate-600 tabular-nums">
            Question {currentIndex + 1} of {totalQuestions}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            data-testid="quiz-live-score"
            className="rounded-full border border-white/85 bg-white/75 px-3 py-1.5 text-[12.5px] font-bold text-slate-800 tabular-nums"
          >
            Score: {correctCount}/{answeredCount}
          </span>
          <button
            type="button"
            onClick={handleNewQuiz}
            className="min-h-[34px] whitespace-nowrap rounded-full bg-slate-900/[0.06] px-3 text-[12px] font-semibold text-slate-600 hover:bg-slate-900/[0.1] hover:text-slate-900"
          >
            Exit
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-900/[0.07]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-300"
          style={{ width: `${Math.max(progressPercent, 6)}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="mt-5">
        {currentQ.topic && (
          <p className="mb-1.5 text-[12px] font-medium text-slate-500">{currentQ.topic}</p>
        )}
        <h2 className="text-[19px] leading-snug font-bold tracking-tight text-slate-950 sm:text-[21px]">
          {currentQ.question}
        </h2>

        {/* 4 Tappable Options */}
        <div className="mt-5 space-y-2.5">
          {currentQ.options.map((opt, idx) => {
            const isThisSelected = selectedOption === idx;
            const isThisCorrect = idx === currentQ.correctIndex;

            let optionStyle =
              'border-white/85 bg-white/70 text-slate-900 hover:bg-white hover:border-blue-200';
            if (isAnswered) {
              if (isThisCorrect) {
                optionStyle =
                  'border-emerald-300 bg-emerald-50/95 text-emerald-950 ring-1 ring-emerald-300';
              } else if (isThisSelected) {
                optionStyle =
                  'border-rose-300 bg-rose-50/95 text-rose-950 ring-1 ring-rose-300';
              } else {
                optionStyle = 'border-white/60 bg-white/45 text-slate-500';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                data-testid={`quiz-option-${idx}`}
                disabled={isAnswered}
                onClick={() => handleSelectOption(currentQ.number, idx)}
                className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-[14.5px] font-medium transition-all active:scale-[0.99] disabled:cursor-default ${optionStyle}`}
              >
                <span className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                      isAnswered && isThisCorrect
                        ? 'bg-emerald-600 text-white'
                        : isAnswered && isThisSelected && !isThisCorrect
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-900/[0.07] text-slate-700'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </span>

                {isAnswered && isThisCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Correct</span>
                  </span>
                )}
                {isAnswered && isThisSelected && !isThisCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-bold text-rose-700">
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
                ? 'border-emerald-200 bg-emerald-50/90 text-emerald-950'
                : 'border-rose-200 bg-rose-50/90 text-rose-950'
            }`}
          >
            <p className="flex items-center gap-1.5 font-bold">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <span className="text-emerald-800">Correct!</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-rose-700" aria-hidden="true" />
                  <span className="text-rose-800">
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
