import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  KeyRound,
  Loader2,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react';
import type {
  PaperSection,
  PdfExportMode,
  QuestionItem,
  QuestionPaper,
} from '../types/paper';
import { ALL_CHAPTERS_OPTION } from '../data/syllabus';
import { parseTimeAllowedToMinutes } from '../utils/paperLogic';

interface ExamPaperSheetProps {
  paper: QuestionPaper;
  showAnswerKey: boolean;
  isDownloadingPdf?: boolean;
  downloadingMode?: PdfExportMode | null;
  pdfDownloadedMode?: PdfExportMode | null;
  pdfError?: string | null;
  generatedInMs?: number | null;
  regeneratingKey?: string | null;
  onDownloadPdf?: (mode: PdfExportMode) => void;
  onEditQuestion?: (sectionCode: PaperSection['code'], updated: QuestionItem) => void;
  onRegenerateQuestion?: (sectionCode: PaperSection['code'], questionNumber: number) => void;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ExamPaperSheet({
  paper,
  showAnswerKey,
  isDownloadingPdf = false,
  downloadingMode = null,
  pdfDownloadedMode = null,
  pdfError = null,
  generatedInMs = null,
  regeneratingKey = null,
  onDownloadPdf,
  onEditQuestion,
  onRegenerateQuestion,
}: ExamPaperSheetProps) {
  const isHindi = paper.language === 'Hindi';
  const isBilingual = paper.language === 'Bilingual';
  const sh = paper.schoolHeader;

  const totalTimerSeconds = parseTimeAllowedToMinutes(paper.timeAllowed) * 60;
  const [timerOpen, setTimerOpen] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(totalTimerSeconds);

  const [editing, setEditing] = useState<{
    sectionCode: PaperSection['code'];
    draft: QuestionItem;
  } | null>(null);

  useEffect(() => {
    setRemainingSeconds(totalTimerSeconds);
    setTimerRunning(false);
  }, [paper.id, totalTimerSeconds]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const formattedSeconds =
    generatedInMs != null && generatedInMs > 0
      ? `${(generatedInMs / 1000).toFixed(1)}s`
      : null;

  const hasStudentBar = Boolean(
    sh?.includeName || sh?.includeRollNo || sh?.examDate?.trim() || sh?.includeSetCode
  );

  const handleSaveEdit = () => {
    if (!editing || !onEditQuestion) return;
    onEditQuestion(editing.sectionCode, editing.draft);
    setEditing(null);
  };

  return (
    <article
      data-testid="exam-paper-sheet"
      aria-label={`${paper.paperTitle} question paper`}
      className="exam-paper sheet-enter mx-auto w-full rounded-[26px] px-5 py-7 text-slate-900 sm:px-9 sm:py-10"
    >
      {/* Inline PDF Download & Practice Timer Toolbar */}
      {onDownloadPdf && (
        <div className="no-print mb-5 border-b border-slate-200 pb-4 font-sans">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2 text-[12.5px] font-medium text-slate-600">
              <span>
                {paper.isSample ? (
                  `Sample · ${paper.maxMarks}M`
                ) : formattedSeconds ? (
                  <>
                    Done in <strong className="font-semibold text-slate-900 tabular-nums">{formattedSeconds}</strong>
                  </>
                ) : (
                  `A4 PDF Ready · ${paper.maxMarks}M`
                )}
              </span>

              <button
                type="button"
                data-testid="paper-timer-toggle"
                onClick={() => {
                  setTimerOpen((prev) => !prev);
                  if (!timerOpen) setTimerRunning(true);
                }}
                className={`aqua-tap inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold tabular-nums transition-colors ${
                  timerOpen
                    ? remainingSeconds <= 60
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-blue-100 text-blue-800'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{timerOpen ? formatCountdown(remainingSeconds) : 'Mock Timer'}</span>
              </button>

              {timerOpen && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
                    onClick={() => setTimerRunning((r) => !r)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    aria-label="Reset timer"
                    onClick={() => {
                      setTimerRunning(false);
                      setRemainingSeconds(totalTimerSeconds);
                    }}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Separate Student Paper & Teacher Answer Key PDF buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onDownloadPdf('student')}
                disabled={isDownloadingPdf}
                data-testid="paper-download-student-pdf-btn"
                className={`aqua-tap inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-80 ${
                  pdfDownloadedMode === 'student'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_8px_18px_-6px_rgba(37,99,235,0.5)] hover:from-blue-600 hover:to-indigo-700'
                }`}
              >
                {downloadingMode === 'student' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Saving…</span>
                  </>
                ) : pdfDownloadedMode === 'student' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Student PDF</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onDownloadPdf('answer-key')}
                disabled={isDownloadingPdf}
                data-testid="paper-download-key-pdf-btn"
                className={`aqua-tap inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[12.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-80 ${
                  pdfDownloadedMode === 'answer-key'
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                {downloadingMode === 'answer-key' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Saving…</span>
                  </>
                ) : pdfDownloadedMode === 'answer-key' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Answer Key PDF</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {pdfError && (
            <div
              role="alert"
              className="mt-2.5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12.5px] font-medium text-rose-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{pdfError}</span>
            </div>
          )}
        </div>
      )}

      {/* Official Exam Header with optional Custom School Header */}
      <header className="border-b-2 border-slate-900 pb-4 text-center">
        {isBilingual && (
          <p className="mb-1.5 font-sans text-[11px] font-bold tracking-widest text-blue-700 uppercase">
            Bilingual Examination Paper (English / हिंदी)
          </p>
        )}
        {sh?.schoolName?.trim() && (
          <p className="font-sans text-[17px] font-extrabold tracking-tight text-slate-950 uppercase sm:text-[20px]">
            {sh.schoolName.trim()}
          </p>
        )}
        {sh?.examTitle?.trim() && (
          <p className="mt-0.5 font-sans text-[13px] font-bold text-slate-700">
            {sh.examTitle.trim()}
          </p>
        )}
        <p className="mt-1 font-sans text-[12px] font-semibold tracking-wide text-slate-600">
          {paper.boardSubtitle}
        </p>
        <h2 className="mt-1.5 text-[21px] leading-snug font-bold tracking-tight text-slate-950 sm:text-[24px] text-balance">
          {paper.paperTitle}
        </h2>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-sans text-[12.5px] font-medium text-slate-700">
          {paper.boardName && (
            <>
              <span className="font-semibold text-slate-900">{paper.boardName}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{isHindi ? `कक्षा ${paper.classLevel}` : `Class ${paper.classLevel}`}</span>
          <span aria-hidden="true">·</span>
          <span>
            {paper.subject} ({paper.subjectCode})
          </span>
          <span aria-hidden="true">·</span>
          <span>{paper.difficulty}</span>
          {paper.isSample && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-blue-700">Sample Template</span>
            </>
          )}
        </div>

        {(paper.bookLabel || paper.chapter !== ALL_CHAPTERS_OPTION || (paper.customTopic ?? '').trim()) && (
          <p className="mt-1.5 font-sans text-[12px] text-slate-500">
            {paper.bookLabel ? `${paper.bookLabel} · ` : ''}
            {paper.chapter !== ALL_CHAPTERS_OPTION ? paper.chapter : 'Full Syllabus'}
            {(paper.customTopic ?? '').trim() ? ` — ${(paper.customTopic ?? '').trim()}` : ''}
          </p>
        )}

        {hasStudentBar && (
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 font-sans text-[12px] font-semibold text-slate-800">
            {sh?.includeName && <span>Name: ___________________</span>}
            {sh?.includeRollNo && <span>Roll No.: ___________</span>}
            {sh?.examDate?.trim() && <span>Date: {sh.examDate.trim()}</span>}
            {sh?.includeSetCode && <span>Set: {sh.setCode?.trim() || 'A'}</span>}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-slate-300 pt-3 font-sans text-[13px] font-bold text-slate-900 tabular-nums">
          <span>
            {isHindi ? `समय: ${paper.timeAllowed}` : `Time Allowed: ${paper.timeAllowed}`}
          </span>
          <span>
            {isHindi ? `अधिकतम अंक: ${paper.maxMarks}` : `Maximum Marks: ${paper.maxMarks}`}
          </span>
        </div>
      </header>

      {/* General Instructions */}
      {paper.generalInstructions.length > 0 && (
        <section className="mt-5 border-b border-slate-200 pb-4">
          <h3 className="font-sans text-[13px] font-bold text-slate-900">
            {isHindi ? 'सामान्य निर्देश:' : 'General Instructions:'}
          </h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13.5px] leading-relaxed text-slate-700">
            {paper.generalInstructions.map((instruction, index) => (
              <li key={index}>{instruction}</li>
            ))}
          </ol>
        </section>
      )}

      {/* Question Sections A–D */}
      <div className="mt-6 space-y-8">
        {paper.sections.map((section) => (
          <section key={section.code} className="space-y-4">
            <div className="border-b border-slate-900/15 pb-2 print-avoid-break">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[16px] font-bold tracking-tight text-slate-950 sm:text-[17px]">
                  {section.title}
                </h3>
                <span className="font-sans text-[12.5px] font-semibold text-slate-700 tabular-nums">
                  {section.marksSummary}
                </span>
              </div>
              {section.instruction && (
                <p className="mt-1 font-sans text-[12.5px] italic text-slate-600">
                  {section.instruction}
                </p>
              )}
            </div>

            <div className="divide-y divide-slate-100">
              {section.questions.map((q) => {
                const qRegenKey = `${section.code}-${q.number}`;
                const isRegenThis = regeneratingKey === qRegenKey;

                return (
                  <div
                    key={q.number}
                    className={`group py-4 first:pt-1 last:pb-1 print-avoid-break ${
                      isRegenThis ? 'opacity-60' : ''
                    }`}
                  >
                    {/* Case-Based Passage */}
                    {q.passage && (
                      <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-[13.5px] leading-relaxed text-slate-800">
                        <p className="mb-1 font-sans text-[11.5px] font-semibold text-slate-500">
                          {isHindi ? 'स्रोत / अनुच्छेद' : isBilingual ? 'Case Passage / अनुच्छेद' : 'Case Passage'}
                        </p>
                        {isBilingual && q.passageHi ? (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:divide-x sm:divide-slate-200">
                            <p>{q.passage}</p>
                            <p className="sm:pl-3">{q.passageHi}</p>
                          </div>
                        ) : (
                          <p>{q.passage}</p>
                        )}
                      </div>
                    )}

                    {/* Question Stem + Marks + Edit/Regenerate Controls */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {isBilingual && q.questionHi ? (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:divide-x sm:divide-slate-200">
                            <p className="text-[14px] leading-relaxed text-slate-900">
                              <span className="mr-1.5 font-sans font-bold text-slate-950 tabular-nums">
                                Q{q.number}.
                              </span>
                              {q.question}
                            </p>
                            <p className="text-[14px] leading-relaxed text-slate-900 sm:pl-3">
                              <span className="mr-1.5 font-sans font-bold text-slate-950 tabular-nums">
                                प्र{q.number}.
                              </span>
                              {q.questionHi}
                            </p>
                          </div>
                        ) : (
                          <p className="text-[14.5px] leading-relaxed text-slate-900">
                            <span className="mr-1.5 font-sans font-bold text-slate-950 tabular-nums">
                              Q{q.number}.
                            </span>
                            {q.question}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="font-sans text-[12.5px] font-semibold text-slate-600 tabular-nums">
                          [{q.marks}]
                        </span>
                        {(onEditQuestion || onRegenerateQuestion) && (
                          <div className="no-print flex items-center gap-0.5 opacity-80 transition-opacity sm:opacity-45 sm:group-hover:opacity-100">
                            {onEditQuestion && (
                              <button
                                type="button"
                                data-testid={`edit-q-${q.number}`}
                                onClick={() =>
                                  setEditing({
                                    sectionCode: section.code,
                                    draft: {
                                      ...q,
                                      options: q.options ? [...q.options] : undefined,
                                      optionsHi: q.optionsHi ? [...q.optionsHi] : undefined,
                                      markingPoints: q.markingPoints ? [...q.markingPoints] : undefined,
                                    },
                                  })
                                }
                                title="Edit question"
                                aria-label={`Edit question ${q.number}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {onRegenerateQuestion && (
                              <button
                                type="button"
                                data-testid={`regen-q-${q.number}`}
                                disabled={Boolean(regeneratingKey)}
                                onClick={() => onRegenerateQuestion(section.code, q.number)}
                                title="Regenerate this question"
                                aria-label={`Regenerate question ${q.number}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40"
                              >
                                {isRegenThis ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                                ) : (
                                  <RefreshCw className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* MCQ Options */}
                    {q.options && q.options.length > 0 && (
                      <div
                        className={`mt-2.5 pl-6 text-[14px] text-slate-800 ${
                          isBilingual && q.optionsHi?.length
                            ? 'space-y-1'
                            : 'grid grid-cols-1 gap-1.5 sm:grid-cols-2'
                        }`}
                      >
                        {q.options.map((opt, idx) => {
                          const isCorrectHighlight =
                            showAnswerKey &&
                            q.correctOption &&
                            opt.trim().toLowerCase().startsWith(q.correctOption.trim().toLowerCase());
                          const hiOpt = isBilingual ? q.optionsHi?.[idx] : undefined;
                          return (
                            <div
                              key={idx}
                              className={`rounded-lg px-2 py-1 leading-snug transition-colors ${
                                isCorrectHighlight
                                  ? 'bg-emerald-50 font-semibold text-emerald-900 ring-1 ring-emerald-200'
                                  : ''
                              } ${hiOpt ? 'grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3' : ''}`}
                            >
                              <span>{opt}</span>
                              {hiOpt && <span className="text-slate-700">{hiOpt}</span>}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Case-Based Sub-Questions */}
                    {q.subQuestions && q.subQuestions.length > 0 && (
                      <div className="mt-3 space-y-2.5 pl-5">
                        {q.subQuestions.map((sub, idx) => (
                          <div key={idx} className="text-[14px] leading-relaxed text-slate-800">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1">
                                {isBilingual && sub.textHi ? (
                                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3">
                                    <p>
                                      <span className="mr-1.5 font-sans font-semibold text-slate-900">
                                        {sub.label}
                                      </span>
                                      {sub.text}
                                    </p>
                                    <p>
                                      <span className="mr-1.5 font-sans font-semibold text-slate-900">
                                        {sub.label}
                                      </span>
                                      {sub.textHi}
                                    </p>
                                  </div>
                                ) : (
                                  <p>
                                    <span className="mr-1.5 font-sans font-semibold text-slate-900">
                                      {sub.label}
                                    </span>
                                    {sub.text}
                                  </p>
                                )}
                              </div>
                              <span className="shrink-0 font-sans text-[12px] text-slate-500 tabular-nums">
                                [{sub.marks}]
                              </span>
                            </div>
                            {showAnswerKey && (
                              <p className="mt-1 rounded-lg bg-emerald-50/90 px-3 py-1.5 font-sans text-[12.5px] text-emerald-900">
                                <span className="font-semibold">
                                  {isHindi ? 'उत्तर:' : 'Ans:'}{' '}
                                </span>
                                {sub.answer}
                                {isBilingual && sub.answerHi ? ` / ${sub.answerHi}` : ''}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Internal Choice (OR) */}
                    {q.internalChoice && (
                      <div className="mt-3 pl-6">
                        <p className="my-1 font-sans text-[12px] font-bold tracking-wide text-slate-500">
                          {isHindi ? 'अथवा' : isBilingual ? 'OR / अथवा' : 'OR'}
                        </p>
                        {isBilingual && q.internalChoiceHi ? (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:divide-x sm:divide-slate-200">
                            <p className="text-[14px] leading-relaxed text-slate-800">
                              {q.internalChoice}
                            </p>
                            <p className="text-[14px] leading-relaxed text-slate-800 sm:pl-3">
                              {q.internalChoiceHi}
                            </p>
                          </div>
                        ) : (
                          <p className="text-[14.5px] leading-relaxed text-slate-800">
                            {q.internalChoice}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Answer Key & Marking Scheme (revealed inline) */}
                    {showAnswerKey && !(q.subQuestions && q.subQuestions.length > 0) && (
                      <div
                        data-testid={`answer-q-${q.number}`}
                        className="mt-3 ml-6 rounded-xl border border-emerald-200/80 bg-emerald-50/75 px-3.5 py-2.5 font-sans text-[13px] leading-relaxed text-emerald-950"
                      >
                        <p className="flex items-center gap-1.5 font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{isHindi ? 'उत्तर कुंजी' : 'Answer Key'}</span>
                        </p>
                        <p className="mt-1">{q.answer}</p>
                        {isBilingual && q.answerHi && (
                          <p className="mt-1 text-emerald-900">{q.answerHi}</p>
                        )}
                        {q.markingPoints && q.markingPoints.length > 0 && (
                          <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[12px] text-emerald-900/90">
                            {q.markingPoints.map((pt, idx) => (
                              <li key={idx}>{pt}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Footer End Marker */}
      <footer className="mt-8 border-t border-slate-300 pt-3 text-center font-sans text-[12px] font-medium text-slate-500">
        {isHindi ? '— प्रश्न पत्र समाप्त —' : '— End of Question Paper —'}
        {showAnswerKey && (
          <span className="ml-2 text-emerald-700">
            ({isHindi ? 'उत्तर कुंजी सहित' : 'Answer Key Included'})
          </span>
        )}
      </footer>

      {/* Inline Question Edit Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit question ${editing.draft.number}`}
          className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 font-sans backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-[16px] font-bold text-slate-950">
                Edit Question {editing.draft.number} (Section {editing.sectionCode})
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close editor"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 text-[13px]">
              <div className="grid grid-cols-[1fr_90px] gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold text-slate-600">
                    Question Text
                  </span>
                  <textarea
                    rows={3}
                    value={editing.draft.question}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        draft: { ...editing.draft, question: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-[13px] text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold text-slate-600">
                    Marks
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={editing.draft.marks}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        draft: {
                          ...editing.draft,
                          marks: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-[13px] font-bold text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none"
                  />
                </label>
              </div>

              {isBilingual && (
                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold text-slate-600">
                    Hindi Translation (हिंदी)
                  </span>
                  <textarea
                    rows={2}
                    value={editing.draft.questionHi ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        draft: { ...editing.draft, questionHi: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-[13px] text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </label>
              )}

              {editing.draft.options && editing.draft.options.length > 0 && (
                <div className="space-y-1.5">
                  <span className="block text-[12px] font-semibold text-slate-600">
                    Options
                  </span>
                  {editing.draft.options.map((opt, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const nextOpts = [...(editing.draft.options ?? [])];
                        nextOpts[idx] = e.target.value;
                        setEditing({
                          ...editing,
                          draft: { ...editing.draft, options: nextOpts },
                        });
                      }}
                      className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-[12.5px] text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  ))}
                </div>
              )}

              <label className="block">
                <span className="mb-1 block text-[12px] font-semibold text-slate-600">
                  Answer Key
                </span>
                <textarea
                  rows={2}
                  value={editing.draft.answer}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: { ...editing.draft, answer: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-[13px] text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </label>

              {editing.draft.internalChoice !== undefined && (
                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold text-slate-600">
                    Internal Choice (OR)
                  </span>
                  <textarea
                    rows={2}
                    value={editing.draft.internalChoice ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        draft: {
                          ...editing.draft,
                          internalChoice: e.target.value || undefined,
                        },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-[13px] text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </label>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-h-[38px] rounded-full border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="save-edited-question-btn"
                onClick={handleSaveEdit}
                className="min-h-[38px] rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 px-5 text-[13px] font-semibold text-white shadow-sm hover:brightness-105"
              >
                Save Question
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
