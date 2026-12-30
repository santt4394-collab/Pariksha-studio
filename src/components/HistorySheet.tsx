import { useState } from 'react';
import {
  Award,
  BookMarked,
  Clock,
  Cloud,
  LogIn,
  LogOut,
  Play,
  Target,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  ChapterMasteryStat,
  LocalQuizAttempt,
  QuestionPaper,
  QuizSet,
} from '../types/paper';
import type { CloudQuizAttempt } from '../lib/cloudStore';
import { computeWeakChapters } from '../utils/paperLogic';
import { LiquidSegmentedToggle } from './LiquidSegmentedToggle';

type SheetTab = 'papers' | 'quizzes' | 'progress';

interface HistorySheetProps {
  open: boolean;
  user: User | null;
  authBusy: boolean;
  papers: QuestionPaper[];
  quizAttempts: CloudQuizAttempt[];
  localQuizAttempts?: LocalQuizAttempt[];
  savedQuizzes?: QuizSet[];
  chapterStats?: ChapterMasteryStat[];
  offlineNotesCount?: number;
  onClose: () => void;
  onSelect: (paper: QuestionPaper) => void;
  onDelete: (id: string) => void;
  onOpenSavedQuiz?: (quiz: QuizSet) => void;
  onDeleteSavedQuiz?: (id: string) => void;
  onPracticeChapter?: (stat: ChapterMasteryStat) => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function HistorySheet({
  open,
  user,
  authBusy,
  papers,
  quizAttempts,
  localQuizAttempts = [],
  savedQuizzes = [],
  chapterStats = [],
  offlineNotesCount = 0,
  onClose,
  onSelect,
  onDelete,
  onOpenSavedQuiz,
  onDeleteSavedQuiz,
  onPracticeChapter,
  onSignIn,
  onSignOut,
}: HistorySheetProps) {
  const [tab, setTab] = useState<SheetTab>('papers');

  if (!open) return null;

  const combinedAttempts = [
    ...localQuizAttempts.map((a) => ({
      id: a.id,
      quizTitle: a.quizTitle,
      boardName: a.boardName,
      classLevel: a.classLevel,
      subject: a.subject,
      difficulty: a.difficulty,
      score: a.score,
      totalQuestions: a.totalQuestions,
      percentage: a.percentage,
      timeSpentSeconds: a.timeSpentSeconds,
      source: 'local' as const,
    })),
    ...quizAttempts
      .filter((c) => !localQuizAttempts.some((l) => l.quizTitle === c.quizTitle && l.score === c.score && l.totalQuestions === c.totalQuestions))
      .map((a) => ({
        id: a.id,
        quizTitle: a.quizTitle,
        boardName: a.boardName,
        classLevel: a.classLevel,
        subject: a.subject,
        difficulty: a.difficulty,
        score: a.score,
        totalQuestions: a.totalQuestions,
        percentage: a.percentage,
        timeSpentSeconds: undefined,
        source: 'cloud' as const,
      })),
  ];

  const totalAnswered = combinedAttempts.reduce((sum, a) => sum + a.totalQuestions, 0);
  const totalCorrect = combinedAttempts.reduce((sum, a) => sum + a.score, 0);
  const overallAccuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
  const weakChapters = computeWeakChapters(chapterStats);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/35 p-0 backdrop-blur-md dark:bg-black/65 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Saved papers, quizzes, and progress"
      onClick={onClose}
    >
      <div
        className="glass-bar sheet-enter flex max-h-[86vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-slate-400/45 dark:bg-white/25 sm:hidden" />

        <div className="flex items-center justify-between border-b border-slate-900/[0.07] px-5 py-4 dark:border-white/[0.08]">
          <div>
            <h2 className="text-[18px] font-bold tracking-tight text-slate-950 dark:text-white">
              Saved Library
            </h2>
            <p className="flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-slate-400">
              {user ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                  <span>Synced to {user.displayName || user.email}</span>
                </>
              ) : (
                <span>Stored offline on this device</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved library"
            className="aqua-tap flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/[0.06] text-slate-600 hover:bg-slate-900/[0.1] hover:text-slate-950 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15 dark:hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Account Sync Banner */}
        <div className="border-b border-slate-900/[0.06] bg-white/40 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[12.5px] font-medium text-slate-700 dark:text-slate-200">
                {user.email || user.displayName}
              </span>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignOut}
                className="aqua-tap inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200/90 bg-white/80 px-3 text-[12px] font-semibold text-slate-700 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12px] leading-snug text-slate-600 dark:text-slate-300">
                Sign in with Google to sync saved papers and quiz scores across devices.
              </p>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="glass-cta inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[12px] font-semibold text-white"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{authBusy ? 'Opening…' : 'Sign in'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Sub-tab Toggle */}
        <div className="px-4 pt-3">
          <LiquidSegmentedToggle<SheetTab>
            label="Saved library view"
            size="sm"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'papers', label: `Papers (${papers.length})` },
              { value: 'quizzes', label: `Quizzes (${combinedAttempts.length})` },
              { value: 'progress', label: 'Progress' },
            ]}
          />
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {tab === 'papers' && (
            papers.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Clock className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <p className="mt-2.5 text-[14.5px] font-semibold text-slate-700 dark:text-slate-200">
                  No saved papers yet
                </p>
                <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
                  Papers you generate are saved here automatically for quick reprinting.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {papers.map((item) => (
                  <li
                    key={item.id}
                    className="ios-group aqua-tap flex items-center gap-2 rounded-3xl p-2 hover:bg-white/85 dark:hover:bg-white/[0.1]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(item);
                        onClose();
                      }}
                      className="min-w-0 flex-1 px-2.5 py-1.5 text-left"
                    >
                      <p className="truncate text-[14px] font-semibold text-slate-900 dark:text-white">
                        {item.paperTitle}
                      </p>
                      <p className="mt-0.5 text-[12px] text-slate-500 tabular-nums dark:text-slate-400">
                        {item.boardName ? `${item.boardName} · ` : ''}Class {item.classLevel} · {item.subject}
                        {item.bookLabel ? ` (${item.bookLabel.split('(')[0].trim()})` : ''} ·{' '}
                        {item.maxMarks} Marks · {item.difficulty}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete ${item.paperTitle}`}
                      className="aqua-tap flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}

          {tab === 'quizzes' && (
            <div className="space-y-4">
              {savedQuizzes.length > 0 && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 px-1 text-[11.5px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    <BookMarked className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                    <span>Saved Offline Quizzes ({savedQuizzes.length})</span>
                  </p>
                  <ul className="space-y-2">
                    {savedQuizzes.map((sq) => (
                      <li
                        key={sq.id}
                        className="ios-group flex items-center gap-2 rounded-3xl p-2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onOpenSavedQuiz?.(sq);
                            onClose();
                          }}
                          className="min-w-0 flex-1 px-2.5 py-1.5 text-left"
                        >
                          <p className="truncate text-[13.5px] font-semibold text-slate-900 dark:text-white">
                            {sq.quizTitle}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                            {sq.boardName} · Class {sq.classLevel} · {sq.subject} · {sq.questions.length} Qs
                          </p>
                        </button>
                        {onDeleteSavedQuiz && (
                          <button
                            type="button"
                            onClick={() => onDeleteSavedQuiz(sq.id)}
                            aria-label={`Delete ${sq.quizTitle}`}
                            className="aqua-tap flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <p className="mb-2 px-1 text-[11.5px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Recent Attempts ({combinedAttempts.length})
                </p>
                {combinedAttempts.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <Award className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                    <p className="mt-2.5 text-[14.5px] font-semibold text-slate-700 dark:text-slate-200">
                      No quiz scores yet
                    </p>
                    <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
                      Complete any quiz on the Quiz tab to track accuracy offline.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {combinedAttempts.map((qa) => (
                      <li
                        key={qa.id}
                        className="ios-group flex items-center justify-between gap-3 rounded-3xl px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-semibold text-slate-900 dark:text-white">
                            {qa.quizTitle}
                          </p>
                          <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
                            {qa.boardName} · Class {qa.classLevel} · {qa.subject} · {qa.difficulty}
                            {typeof qa.timeSpentSeconds === 'number' && qa.timeSpentSeconds > 0
                              ? ` · ${Math.floor(qa.timeSpentSeconds / 60)}m ${qa.timeSpentSeconds % 60}s`
                              : ''}
                          </p>
                        </div>
                        <div className="shrink-0 text-right tabular-nums">
                          <p className="text-[14.5px] font-bold text-blue-700 dark:text-sky-300">
                            {qa.score}/{qa.totalQuestions}
                          </p>
                          <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                            {qa.percentage}%
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {tab === 'progress' && (
            <div className="space-y-4 px-1">
              <div className="grid grid-cols-3 gap-2">
                <div className="ios-group rounded-2xl p-3 text-center">
                  <p className="text-[20px] font-extrabold text-blue-700 tabular-nums dark:text-sky-300">
                    {totalAnswered > 0 ? `${overallAccuracy}%` : '—'}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Accuracy
                  </p>
                </div>
                <div className="ios-group rounded-2xl p-3 text-center">
                  <p className="text-[20px] font-extrabold text-slate-900 tabular-nums dark:text-white">
                    {combinedAttempts.length}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Quizzes
                  </p>
                </div>
                <div className="ios-group rounded-2xl p-3 text-center">
                  <p className="text-[20px] font-extrabold text-emerald-700 tabular-nums dark:text-emerald-300">
                    {offlineNotesCount}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Offline Notes
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[12px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  <TrendingDown className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                  <span>Weak Chapters to Revise</span>
                </p>

                {weakChapters.length === 0 ? (
                  <div className="ios-group rounded-3xl px-4 py-8 text-center">
                    <Target className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                    <p className="mt-2.5 text-[14px] font-semibold text-slate-800 dark:text-slate-100">
                      No chapter stats yet
                    </p>
                    <p className="mt-1 text-[12.5px] text-slate-500 dark:text-slate-400">
                      Complete a quiz to automatically pinpoint weak chapters and track accuracy over time.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {weakChapters.map((stat) => {
                      const barColor =
                        stat.accuracy < 50
                          ? 'bg-rose-500'
                          : stat.accuracy < 75
                            ? 'bg-amber-500'
                            : 'bg-emerald-500';
                      return (
                        <li key={stat.key} className="ios-group rounded-3xl p-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13.5px] font-semibold text-slate-900 dark:text-white">
                                {stat.chapter}
                              </p>
                              <p className="mt-0.5 text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400">
                                Class {stat.classLevel} · {stat.subject} · {stat.correct}/{stat.attempted} right ({stat.accuracy}%)
                              </p>
                              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/[0.08] dark:bg-white/10">
                                <div
                                  className={`h-full rounded-full ${barColor}`}
                                  style={{ width: `${Math.max(6, stat.accuracy)}%` }}
                                />
                              </div>
                            </div>
                            {onPracticeChapter && (
                              <button
                                type="button"
                                onClick={() => {
                                  onPracticeChapter(stat);
                                  onClose();
                                }}
                                className="aqua-tap inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full bg-blue-600/12 px-3 text-[12px] font-semibold text-blue-700 hover:bg-blue-600/20 dark:bg-sky-500/20 dark:text-sky-300"
                              >
                                <Play className="h-3 w-3" aria-hidden="true" />
                                <span>Practice</span>
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
