import { CheckCircle2 } from 'lucide-react';
import type { QuestionPaper } from '../types/paper';
import { ALL_CHAPTERS_OPTION } from '../data/syllabus';

interface ExamPaperSheetProps {
  paper: QuestionPaper;
  showAnswerKey: boolean;
}

export function ExamPaperSheet({ paper, showAnswerKey }: ExamPaperSheetProps) {
  const isHindi = paper.language === 'Hindi';

  return (
    <article
      data-testid="exam-paper-sheet"
      aria-label={`${paper.paperTitle} question paper`}
      className="exam-paper sheet-enter mx-auto w-full rounded-[26px] px-5 py-7 text-slate-900 sm:px-9 sm:py-10"
    >
      {/* Official CBSE Exam Header */}
      <header className="border-b-2 border-slate-900 pb-4 text-center">
        <p className="font-sans text-[12px] font-semibold tracking-wide text-slate-600">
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
              {section.questions.map((q) => (
                <div
                  key={q.number}
                  className="py-4 first:pt-1 last:pb-1 print-avoid-break"
                >
                  {/* Case-Based Passage */}
                  {q.passage && (
                    <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-[13.5px] leading-relaxed text-slate-800">
                      <p className="mb-1 font-sans text-[11.5px] font-semibold text-slate-500">
                        {isHindi ? 'स्रोत / अनुच्छेद' : 'Case Passage'}
                      </p>
                      <p>{q.passage}</p>
                    </div>
                  )}

                  {/* Question Stem */}
                  <div className="flex items-start justify-between gap-4">
                    <p className="flex-1 text-[14.5px] leading-relaxed text-slate-900">
                      <span className="mr-1.5 font-sans font-bold text-slate-950 tabular-nums">
                        Q{q.number}.
                      </span>
                      {q.question}
                    </p>
                    <span className="shrink-0 font-sans text-[12.5px] font-semibold text-slate-600 tabular-nums">
                      [{q.marks}]
                    </span>
                  </div>

                  {/* MCQ Options */}
                  {q.options && q.options.length > 0 && (
                    <div className="mt-2.5 grid grid-cols-1 gap-1.5 pl-6 text-[14px] text-slate-800 sm:grid-cols-2">
                      {q.options.map((opt, idx) => {
                        const isCorrectHighlight =
                          showAnswerKey &&
                          q.correctOption &&
                          opt.trim().toLowerCase().startsWith(q.correctOption.trim().toLowerCase());
                        return (
                          <p
                            key={idx}
                            className={`rounded-lg px-2 py-1 leading-snug transition-colors ${
                              isCorrectHighlight
                                ? 'bg-emerald-50 font-semibold text-emerald-900 ring-1 ring-emerald-200'
                                : ''
                            }`}
                          >
                            {opt}
                          </p>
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
                            <p className="flex-1">
                              <span className="mr-1.5 font-sans font-semibold text-slate-900">
                                {sub.label}
                              </span>
                              {sub.text}
                            </p>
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
                        {isHindi ? 'अथवा' : 'OR'}
                      </p>
                      <p className="text-[14.5px] leading-relaxed text-slate-800">
                        {q.internalChoice}
                      </p>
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
              ))}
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
    </article>
  );
}
