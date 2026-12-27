import { Clock, Eye, FileText, Layers } from 'lucide-react';
import type { PaperConfig } from '../types/paper';
import { getBoardById } from '../data/boards';
import {
  getBlueprint,
  getBookChapterList,
  getBookLabel,
  getSubjectCode,
  summarizeSelectedChapters,
} from '../utils/paperLogic';

interface BlueprintPreviewProps {
  config: PaperConfig;
  isGenerating: boolean;
  loadingPhase: string;
  onPreviewSample: () => void;
}

export function BlueprintPreview({
  config,
  isGenerating,
  loadingPhase,
  onPreviewSample,
}: BlueprintPreviewProps) {
  const activeBoard = getBoardById(config.boardId);
  const blueprint = getBlueprint(config.totalMarks);
  const subjectCode = getSubjectCode(config.classLevel, config.subject);
  const bookLabel = getBookLabel(config.classLevel, config.subject, config.book);
  const allChapters = getBookChapterList(config.classLevel, config.subject, config.book);
  const chapterSummary = summarizeSelectedChapters(config.selectedChapters, allChapters);

  return (
    <div className="glass-card sheet-enter flex h-full min-h-[540px] flex-col justify-between rounded-[30px] p-7">
      <div>
        <div className="flex items-start justify-between gap-4 border-b border-slate-900/[0.07] pb-5">
          <div>
            <p className="text-[12px] font-semibold text-blue-700">
              {activeBoard.shortName} · Class {config.classLevel} · {config.subject} ({subjectCode}) · {config.language}
            </p>
            <h2 className="mt-1.5 text-[24px] font-bold tracking-tight text-slate-900 text-balance">
              Paper Blueprint Preview
            </h2>
            {bookLabel && (
              <p className="mt-1 text-[13px] font-semibold text-slate-800">{bookLabel}</p>
            )}
            <p className="mt-0.5 text-[14px] text-slate-600">
              {config.customTopic.trim()
                ? `${chapterSummary} — Focus: ${config.customTopic.trim()}`
                : chapterSummary}
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-slate-500">
              {activeBoard.patternNote}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-700">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>

        {/* Summary Figures */}
        <div className="mt-6 grid grid-cols-3 gap-4 border-b border-slate-900/[0.07] pb-6">
          <div>
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-slate-500">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Total Marks
            </span>
            <p className="mt-1 text-[26px] font-bold tracking-tight text-slate-900 tabular-nums">
              {blueprint.totalMarks}
            </p>
          </div>
          <div>
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Duration
            </span>
            <p className="mt-1 text-[22px] font-bold tracking-tight text-slate-900 tabular-nums">
              {config.language === 'Hindi' ? blueprint.timeAllowedHindi : blueprint.timeAllowed}
            </p>
          </div>
          <div>
            <span className="text-[12px] font-medium text-slate-500">Questions</span>
            <p className="mt-1 text-[26px] font-bold tracking-tight text-slate-900 tabular-nums">
              {blueprint.totalQuestions}
            </p>
          </div>
        </div>

        {/* Section-by-Section Distribution */}
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between text-[12px] font-medium text-slate-500">
            <span>Section Structure</span>
            <span>Difficulty: {config.difficulty}</span>
          </div>

          <div className="divide-y divide-slate-900/[0.06]">
            {blueprint.sections.map((section) => (
              <div
                key={section.code}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-slate-900">
                    {config.language === 'Hindi' ? section.hindiTitle : section.title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-slate-500">{section.description}</p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-[14px] font-bold text-slate-900">
                    {section.totalMarks} Marks
                  </p>
                  <p className="text-[12px] text-slate-500">
                    {section.count} × {section.marksPerQuestion}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom area: live generation progress or Sample Preview */}
      <div className="mt-8 border-t border-slate-900/[0.07] pt-5">
        {isGenerating ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-[13px] font-medium text-blue-700">
              <span>{loadingPhase}</span>
              <span>{activeBoard.shortName} · {config.totalMarks}M</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/[0.06]">
              <div className="cta-sheen h-full w-1/2 rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-600" />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-sm text-[13px] leading-relaxed text-slate-600">
              Generate a fresh {activeBoard.shortName} paper on the left, or open our sample sheet to inspect the print layout and answer key.
            </p>
            <button
              type="button"
              onClick={onPreviewSample}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/90 bg-white/75 px-4 text-[13px] font-semibold text-slate-800 shadow-sm transition-all hover:bg-white active:scale-[0.97]"
            >
              <Eye className="h-4 w-4 text-blue-600" aria-hidden="true" />
              <span>Preview Sample Paper</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
