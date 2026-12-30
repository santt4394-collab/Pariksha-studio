import { Clock, Eye, FileText, Layers } from 'lucide-react';
import type { PaperConfig } from '../types/paper';
import { getBoardById } from '../data/boards';
import {
  getBookChapterList,
  getBookLabel,
  getEffectiveBlueprint,
  getSubjectCode,
  summarizeSelectedChapters,
} from '../utils/paperLogic';

interface BlueprintPreviewProps {
  config: PaperConfig;
  isGenerating: boolean;
  loadingPhase: string;
  streamProgress?: number | null;
  onPreviewSample: () => void;
}

export function BlueprintPreview({
  config,
  isGenerating,
  loadingPhase,
  streamProgress = null,
  onPreviewSample,
}: BlueprintPreviewProps) {
  const activeBoard = getBoardById(config.boardId);
  const blueprint = getEffectiveBlueprint(config.totalMarks, config.customBlueprint);
  const subjectCode = getSubjectCode(config.classLevel, config.subject);
  const bookLabel = getBookLabel(config.classLevel, config.subject, config.book, activeBoard.id);
  const allChapters = getBookChapterList(config.classLevel, config.subject, config.book, activeBoard.id);
  const chapterSummary = summarizeSelectedChapters(config.selectedChapters, allChapters);

  return (
    <div className="glass-card sheet-enter flex h-full min-h-[550px] flex-col justify-between rounded-3xl p-7 sm:p-8">
      <div>
        <div className="flex items-start justify-between gap-4 border-b border-slate-900/[0.07] pb-5 dark:border-white/[0.08]">
          <div>
            <p className="text-[12.5px] font-semibold text-blue-700 dark:text-sky-400">
              {activeBoard.shortName} · Class {config.classLevel} · {config.subject} ({subjectCode}) ·{' '}
              {config.language === 'Bilingual' ? 'English + Hindi' : config.language}
            </p>
            {config.schoolHeader?.schoolName?.trim() && (
              <p className="mt-1 text-[12px] font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                {config.schoolHeader.schoolName.trim()}
                {config.schoolHeader.examTitle?.trim()
                  ? ` — ${config.schoolHeader.examTitle.trim()}`
                  : ''}
              </p>
            )}
            <h2 className="mt-1.5 text-[28px] font-extrabold tracking-tight text-slate-950 text-balance dark:text-white">
              Paper Blueprint Preview
            </h2>
            {bookLabel && (
              <p className="mt-1 text-[13.5px] font-semibold text-slate-800 dark:text-slate-200">
                {bookLabel}
              </p>
            )}
            <p className="mt-0.5 text-[14px] text-slate-600 dark:text-slate-300">
              {config.customTopic.trim()
                ? `${chapterSummary} — Focus: ${config.customTopic.trim()}`
                : chapterSummary}
            </p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-500 dark:text-slate-400">
              {activeBoard.patternNote}
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600/12 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">
            <FileText className="h-5.5 w-5.5" aria-hidden="true" />
          </div>
        </div>

        {/* Summary Figures */}
        <div className="mt-6 grid grid-cols-3 gap-4 border-b border-slate-900/[0.07] pb-6 dark:border-white/[0.08]">
          <div>
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-slate-500 dark:text-slate-400">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Total Marks
            </span>
            <p className="mt-1 text-[28px] font-extrabold tracking-tight text-slate-950 tabular-nums dark:text-white">
              {blueprint.totalMarks}
            </p>
          </div>
          <div>
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-slate-500 dark:text-slate-400">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Duration
            </span>
            <p className="mt-1 text-[24px] font-extrabold tracking-tight text-slate-950 tabular-nums dark:text-white">
              {config.language === 'Hindi' ? blueprint.timeAllowedHindi : blueprint.timeAllowed}
            </p>
          </div>
          <div>
            <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
              Questions
            </span>
            <p className="mt-1 text-[28px] font-extrabold tracking-tight text-slate-950 tabular-nums dark:text-white">
              {blueprint.totalQuestions}
            </p>
          </div>
        </div>

        {/* Section-by-Section Distribution */}
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between text-[12px] font-medium text-slate-500 dark:text-slate-400">
            <span>
              {config.customBlueprint?.enabled ? 'Custom Section Structure' : 'Section Structure'}
            </span>
            <span>Difficulty: {config.difficulty}</span>
          </div>

          <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
            {blueprint.sections.map((section) => (
              <div
                key={section.code}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-[14.5px] font-semibold text-slate-900 dark:text-white">
                    {config.language === 'Hindi' ? section.hindiTitle : section.title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-slate-500 dark:text-slate-400">
                    {section.description}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-[14.5px] font-bold text-slate-900 dark:text-sky-200">
                    {section.totalMarks} Marks
                  </p>
                  <p className="text-[12px] text-slate-500 dark:text-slate-400">
                    {section.count} × {section.marksPerQuestion}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 border-t border-slate-900/[0.07] pt-5 dark:border-white/[0.08]">
        {isGenerating ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-[13px] font-medium text-blue-700 dark:text-sky-300">
              <span>{loadingPhase}</span>
              <span className="tabular-nums">
                {streamProgress != null && streamProgress > 0
                  ? `${Math.round(streamProgress)}%`
                  : `${activeBoard.shortName} · ${blueprint.totalMarks}M`}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={streamProgress != null ? Math.round(streamProgress) : undefined}
              className="h-2 w-full overflow-hidden rounded-full bg-slate-900/[0.06] dark:bg-white/[0.1]"
            >
              <div
                className="h-full origin-left rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400 transition-transform duration-300 ease-out"
                style={{
                  transform: `scaleX(${Math.min(100, Math.max(8, streamProgress ?? 18)) / 100})`,
                }}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-sm text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
              Generate a fresh {activeBoard.shortName} paper on the left, or open our sample sheet to test editing, timers, and separate Student / Teacher PDFs.
            </p>
            <button
              type="button"
              onClick={onPreviewSample}
              className="aqua-tap inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/75 bg-white/75 px-4 text-[13px] font-semibold text-slate-800 shadow-sm hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
            >
              <Eye className="h-4 w-4 text-blue-600 dark:text-sky-400" aria-hidden="true" />
              <span>Preview Sample Paper</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
