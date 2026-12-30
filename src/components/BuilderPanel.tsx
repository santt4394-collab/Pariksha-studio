import { useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Eye,
  FilePlus2,
  Loader2,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import type {
  ClassLevel,
  CustomBlueprintConfig,
  DifficultyLevel,
  PaperConfig,
  PaperLanguage,
  PresetTotalMarks,
  SchoolHeaderConfig,
  SubjectName,
  TotalMarksOption,
} from '../types/paper';
import { CLASS_LEVELS } from '../data/syllabus';
import { INDIAN_BOARDS, getBoardById } from '../data/boards';
import {
  ALL_BOOKS_ID,
  DIFFICULTY_OPTIONS,
  LANGUAGE_OPTIONS,
  TOTAL_MARKS_OPTIONS,
  createDefaultCustomBlueprint,
  getBookChapterList,
  getBookLabel,
  getBooksForSelection,
  getEffectiveBlueprint,
  getSubjectsForClass,
  hasBoardSpecificSyllabus,
  summarizeSelectedChapters,
} from '../utils/paperLogic';
import { LiquidSegmentedToggle } from './LiquidSegmentedToggle';

interface BuilderPanelProps {
  config: PaperConfig;
  isGenerating: boolean;
  loadingPhase: string;
  streamProgress?: number | null;
  errorMessage: string | null;
  hasActivePaper: boolean;
  onBoardChange: (boardId: string) => void;
  onClassChange: (classLevel: ClassLevel) => void;
  onSubjectChange: (subject: SubjectName) => void;
  onBookChange: (bookId: string) => void;
  onToggleChapter: (chapter: string) => void;
  onSelectAllChapters: () => void;
  onClearChapters: () => void;
  onCustomTopicChange: (topic: string) => void;
  onLanguageChange: (language: PaperLanguage) => void;
  onDifficultyChange: (difficulty: DifficultyLevel) => void;
  onTotalMarksChange: (marks: TotalMarksOption) => void;
  onCustomBlueprintChange: (bp: CustomBlueprintConfig) => void;
  onSchoolHeaderChange: (header: SchoolHeaderConfig) => void;
  onGenerate: () => void;
  onPreviewSample: () => void;
  onOpenBookPdf: () => void;
}

const DEFAULT_HEADER: SchoolHeaderConfig = {
  schoolName: '',
  examTitle: '',
  examDate: '',
  includeRollNo: true,
  includeName: true,
  includeSetCode: false,
  setCode: 'A',
};

const SECTION_SHORT_LABELS: Record<'A' | 'B' | 'C' | 'D', string> = {
  A: 'Sec A · MCQ',
  B: 'Sec B · Short',
  C: 'Sec C · Long',
  D: 'Sec D · Case',
};

export function BuilderPanel({
  config,
  isGenerating,
  loadingPhase,
  streamProgress = null,
  errorMessage,
  hasActivePaper,
  onBoardChange,
  onClassChange,
  onSubjectChange,
  onBookChange,
  onToggleChapter,
  onSelectAllChapters,
  onClearChapters,
  onCustomTopicChange,
  onLanguageChange,
  onDifficultyChange,
  onTotalMarksChange,
  onCustomBlueprintChange,
  onSchoolHeaderChange,
  onGenerate,
  onPreviewSample,
  onOpenBookPdf,
}: BuilderPanelProps) {
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [customBpOpen, setCustomBpOpen] = useState(false);
  const [headerOpen, setHeaderOpen] = useState(false);

  const activeBoard = getBoardById(config.boardId);
  const nationalBoards = INDIAN_BOARDS.filter((b) => b.category === 'National');
  const stateBoards = INDIAN_BOARDS.filter((b) => b.category === 'State');

  const isBoardSpecific = hasBoardSpecificSyllabus(activeBoard.id, config.classLevel, config.subject);
  const subjects = getSubjectsForClass(config.classLevel);
  const books = getBooksForSelection(config.classLevel, config.subject, activeBoard.id);
  const activeBookId = config.book ?? (books.length === 1 ? books[0].id : ALL_BOOKS_ID);
  const activeBookLabel = getBookLabel(config.classLevel, config.subject, activeBookId, activeBoard.id);
  const allChapters = getBookChapterList(config.classLevel, config.subject, activeBookId, activeBoard.id);
  const selectedList = config.selectedChapters ?? allChapters;
  const allSelected = allChapters.length > 0 && selectedList.length >= allChapters.length;
  const chapterSummary = summarizeSelectedChapters(selectedList, allChapters);

  const customBp = config.customBlueprint ?? createDefaultCustomBlueprint(config.totalMarks);
  const effectiveBlueprint = getEffectiveBlueprint(config.totalMarks, config.customBlueprint);
  const header = config.schoolHeader ?? DEFAULT_HEADER;
  const hasHeaderInfo = Boolean(header.schoolName.trim() || header.examTitle.trim() || header.examDate.trim());

  const bookToggleOptions =
    books.length > 1
      ? config.subject === 'Sanskrit'
        ? books.map((b) => ({ value: b.id, label: b.shortLabel }))
        : [
            { value: ALL_BOOKS_ID, label: 'All Parts' },
            ...books.map((b) => ({ value: b.id, label: b.shortLabel })),
          ]
      : [];

  const updateCustomSection = (
    code: 'A' | 'B' | 'C' | 'D',
    patch: Partial<CustomBlueprintConfig['sections'][number]>
  ) => {
    const nextSections = customBp.sections.map((s) =>
      s.code === code ? { ...s, ...patch } : s
    );
    const nextTotal = nextSections
      .filter((s) => s.enabled)
      .reduce((acc, s) => acc + Math.max(0, s.count) * Math.max(0, s.marksPerQuestion), 0);
    onCustomBlueprintChange({
      ...customBp,
      enabled: true,
      sections: nextSections,
    });
    if (nextTotal > 0) {
      onTotalMarksChange(nextTotal);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Step 1: Board, Class & Subject Selection Card */}
      <section className="glass-card rounded-3xl p-3 sm:p-3.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-[13.5px] font-bold tracking-tight text-slate-950 dark:text-white">
            01. Board, Class &amp; Subject
          </h2>
          <span className="truncate text-[12px] font-semibold text-blue-700 dark:text-sky-400">
            {isBoardSpecific
              ? `${activeBoard.shortName} Syllabus`
              : activeBoard.id === 'cbse' && config.classLevel === '9'
                ? 'New NCERT 2026'
                : `${activeBoard.shortName} · NCERT`}
          </span>
        </div>

        {/* All-India Education Board Picker */}
        <div className="mb-2.5">
          <label
            htmlFor="board-select"
            className="mb-1 block text-[12px] font-medium text-slate-600 dark:text-slate-400"
          >
            Education Board
          </label>
          <div className="relative">
            <select
              id="board-select"
              value={activeBoard.id}
              onChange={(e) => onBoardChange(e.target.value)}
              className="glass-input min-h-[42px] w-full appearance-none truncate rounded-2xl py-2 pr-10 pl-3.5 text-[13px] font-semibold"
            >
              <optgroup label="National Boards" className="bg-white text-slate-900 dark:bg-zinc-900 dark:text-white">
                {nationalBoards.map((board) => (
                  <option key={board.id} value={board.id}>
                    {board.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="State Boards (All India)" className="bg-white text-slate-900 dark:bg-zinc-900 dark:text-white">
                {stateBoards.map((board) => (
                  <option key={board.id} value={board.id}>
                    {board.name}
                  </option>
                ))}
              </optgroup>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
          </div>
          {activeBoard.id !== 'cbse' && (
            <p className="mt-1 text-[11.5px] leading-snug text-slate-500 dark:text-slate-400 lg:hidden">
              {activeBoard.patternNote}
            </p>
          )}
        </div>

        <LiquidSegmentedToggle<ClassLevel>
          label="Select class"
          size="sm"
          value={config.classLevel}
          onChange={onClassChange}
          options={CLASS_LEVELS.map((cls) => ({ value: cls, label: `Class ${cls}` }))}
        />

        <div className="mt-2.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-600 dark:text-slate-400">
              Subject
            </span>
            <span className="text-[12px] text-slate-500 tabular-nums dark:text-slate-400">
              {subjects.length} available
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="Select subject"
            className="flex flex-wrap gap-1.5"
          >
            {subjects.map((subject) => {
              const isSelected = config.subject === subject;
              return (
                <button
                  key={subject}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onSubjectChange(subject)}
                  className={`aqua-tap min-h-[38px] shrink-0 whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
                    isSelected
                      ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_8px_20px_-6px_rgba(37,99,235,0.62),inset_0_1px_0_rgba(255,255,255,0.35)] dark:shadow-[0_0_18px_-4px_rgba(59,130,246,0.6)]'
                      : 'border border-white/60 bg-white/55 text-slate-700 hover:bg-white/85 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.12] dark:hover:text-white'
                  }`}
                >
                  {subject}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Step 2: Textbook, Multi-Chapter Picker & Custom Topic Card */}
      <section className="glass-card rounded-3xl p-3 sm:p-3.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <h2 className="text-[13.5px] font-bold tracking-tight text-slate-950 dark:text-white">
            02. Book, Chapters &amp; Topic
          </h2>
          <button
            type="button"
            onClick={onOpenBookPdf}
            className="aqua-tap inline-flex items-center gap-1 text-[12px] font-semibold text-blue-700 hover:text-blue-800 dark:text-sky-400 dark:hover:text-sky-300"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Book PDF</span>
          </button>
        </div>

        {books.length > 1 && (
          <div className="mb-2.5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-slate-600 dark:text-slate-400">
                Textbook
              </span>
              {activeBookLabel && (
                <span className="truncate text-[11.5px] font-semibold text-blue-700 dark:text-sky-400">
                  {activeBookLabel}
                </span>
              )}
            </div>
            <LiquidSegmentedToggle<string>
              label="Select textbook"
              size="sm"
              value={activeBookId}
              onChange={onBookChange}
              options={bookToggleOptions}
            />
          </div>
        )}

        {books.length === 1 && (
          <p className="mb-2 text-[12px] font-medium text-slate-600 dark:text-slate-400">
            Textbook:{' '}
            <span className="font-semibold text-blue-700 dark:text-sky-400">{books[0].label}</span>
          </p>
        )}

        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-slate-600 dark:text-slate-400">
            Chapters
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSelectAllChapters}
              aria-pressed={allSelected}
              className={`aqua-tap min-h-[28px] whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-semibold ${
                allSelected
                  ? 'bg-blue-600 text-white shadow-sm dark:bg-blue-500'
                  : 'bg-blue-600/10 text-blue-700 hover:bg-blue-600/20 dark:bg-sky-500/20 dark:text-sky-300 dark:hover:bg-sky-500/30'
              }`}
            >
              Entire Book
            </button>
            <button
              type="button"
              onClick={() => {
                onClearChapters();
                setChaptersOpen(true);
              }}
              className="aqua-tap min-h-[28px] whitespace-nowrap rounded-full bg-slate-900/[0.06] px-2.5 text-[11.5px] font-semibold text-slate-600 hover:bg-slate-900/[0.1] hover:text-slate-900 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15 dark:hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={chaptersOpen}
          onClick={() => setChaptersOpen((prev) => !prev)}
          className="glass-input aqua-tap flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-left text-[13.5px] font-medium"
        >
          <span className="truncate">{chapterSummary}</span>
          {chaptersOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          )}
        </button>

        {chaptersOpen && (
          <div
            role="group"
            aria-label="Choose chapters"
            className="ios-group mt-2 max-h-[210px] overflow-y-auto rounded-2xl p-1.5"
          >
            {allChapters.map((chapter) => {
              const checked = selectedList.includes(chapter);
              return (
                <button
                  key={chapter}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => onToggleChapter(chapter)}
                  className={`aqua-tap flex min-h-[38px] w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] leading-snug ${
                    checked
                      ? 'bg-blue-500/12 font-semibold text-blue-900 dark:bg-blue-500/22 dark:text-sky-200'
                      : 'text-slate-700 hover:bg-slate-900/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                  )}
                  <span className="flex-1">{chapter}</span>
                </button>
              );
            })}
          </div>
        )}

        <label
          htmlFor="custom-topic-input"
          className="mt-2.5 mb-1 block text-[12px] font-medium text-slate-600 dark:text-slate-400"
        >
          Specific Topic <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span>
        </label>
        <div className="relative">
          <input
            id="custom-topic-input"
            type="text"
            maxLength={160}
            value={config.customTopic}
            onChange={(e) => onCustomTopicChange(e.target.value)}
            placeholder={
              config.subject === 'Sanskrit'
                ? 'e.g., शब्दरूप, सन्धि, अनुवाद'
                : 'e.g., Ohm’s Law numericals'
            }
            className="glass-input min-h-[42px] w-full rounded-2xl py-2 pr-10 pl-3.5 text-[13.5px] placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
          {config.customTopic && (
            <button
              type="button"
              aria-label="Clear custom topic"
              onClick={() => onCustomTopicChange('')}
              className="aqua-tap absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/5 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Step 3: Paper Customization, Custom Blueprint & School Header Card */}
      <section className="glass-card rounded-3xl p-3 sm:p-3.5">
        <h2 className="mb-1.5 text-[13.5px] font-bold tracking-tight text-slate-950 dark:text-white">
          03. Customize Paper
        </h2>

        <div className="grid grid-cols-1 gap-2">
          <div>
            <span className="mb-1 block text-[12px] font-medium text-slate-600 dark:text-slate-400">
              Language
            </span>
            <LiquidSegmentedToggle<PaperLanguage>
              label="Select language"
              size="sm"
              value={config.language}
              onChange={onLanguageChange}
              options={LANGUAGE_OPTIONS.map((lang) => ({
                value: lang,
                label:
                  lang === 'Hindi'
                    ? 'हिंदी'
                    : lang === 'Bilingual'
                      ? 'EN + हिं'
                      : 'English',
              }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="mb-1 block text-[12px] font-medium text-slate-600 dark:text-slate-400">
                Total Marks
              </span>
              <LiquidSegmentedToggle<string>
                label="Select total marks"
                size="sm"
                value={customBp.enabled ? 'custom' : String(config.totalMarks)}
                onChange={(val) => {
                  if (val === 'custom') {
                    setCustomBpOpen(true);
                    const next = { ...customBp, enabled: true };
                    onCustomBlueprintChange(next);
                  } else {
                    const preset = Number(val) as PresetTotalMarks;
                    onCustomBlueprintChange({
                      ...createDefaultCustomBlueprint(preset),
                      enabled: false,
                    });
                    onTotalMarksChange(preset);
                  }
                }}
                options={[
                  ...TOTAL_MARKS_OPTIONS.map((m) => ({ value: String(m), label: `${m}` })),
                  { value: 'custom', label: 'Edit' },
                ]}
              />
            </div>

            <div>
              <span className="mb-1 block text-[12px] font-medium text-slate-600 dark:text-slate-400">
                Difficulty
              </span>
              <LiquidSegmentedToggle<DifficultyLevel>
                label="Select difficulty"
                size="sm"
                value={config.difficulty}
                onChange={onDifficultyChange}
                options={DIFFICULTY_OPTIONS.map((diff) => ({
                  value: diff,
                  label: diff,
                }))}
              />
            </div>
          </div>

          {/* Collapsible Custom Blueprint Builder */}
          <div className="mt-1 rounded-2xl border border-white/60 bg-white/40 dark:border-white/10 dark:bg-white/[0.04]">
            <button
              type="button"
              data-testid="custom-blueprint-toggle"
              aria-expanded={customBpOpen}
              onClick={() => setCustomBpOpen((prev) => !prev)}
              className="aqua-tap flex min-h-[38px] w-full items-center justify-between gap-2 px-3 text-left text-[12px] font-semibold text-slate-800 dark:text-slate-200"
            >
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                <span>Custom Marks &amp; Sections</span>
              </span>
              <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-blue-700 tabular-nums dark:text-sky-400">
                <span>
                  {effectiveBlueprint.totalMarks}M · {effectiveBlueprint.totalQuestions}Q
                </span>
                {customBpOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </span>
            </button>

            {customBpOpen && (
              <div className="space-y-2 border-t border-slate-900/[0.06] px-3 py-2.5 dark:border-white/[0.08]">
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={customBp.enabled}
                      onChange={(e) =>
                        onCustomBlueprintChange({ ...customBp, enabled: e.target.checked })
                      }
                      className="h-4 w-4 rounded accent-blue-600"
                    />
                    <span>Use custom section counts</span>
                  </label>
                  <label className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                    <span>Min:</span>
                    <input
                      type="number"
                      min={15}
                      max={300}
                      step={5}
                      value={customBp.timeAllowedMinutes}
                      onChange={(e) =>
                        onCustomBlueprintChange({
                          ...customBp,
                          enabled: true,
                          timeAllowedMinutes: Number(e.target.value) || 60,
                        })
                      }
                      aria-label="Exam duration in minutes"
                      className="glass-input h-7 w-14 rounded-lg px-2 text-center text-[12px] font-semibold tabular-nums"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-[1fr_54px_54px_38px] items-center gap-1.5 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Section</span>
                  <span className="text-center">Qs</span>
                  <span className="text-center">Marks</span>
                  <span className="text-right">Sum</span>
                </div>

                {customBp.sections.map((sec) => {
                  const rowSum = sec.enabled ? sec.count * sec.marksPerQuestion : 0;
                  return (
                    <div
                      key={sec.code}
                      className="grid grid-cols-[1fr_54px_54px_38px] items-center gap-1.5"
                    >
                      <label className="flex min-w-0 items-center gap-1.5 text-[12px] font-medium text-slate-800 dark:text-slate-200">
                        <input
                          type="checkbox"
                          checked={sec.enabled}
                          onChange={(e) => updateCustomSection(sec.code, { enabled: e.target.checked })}
                          className="h-3.5 w-3.5 shrink-0 accent-blue-600"
                        />
                        <span className="truncate">{SECTION_SHORT_LABELS[sec.code]}</span>
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={40}
                        disabled={!sec.enabled}
                        value={sec.count}
                        aria-label={`Section ${sec.code} question count`}
                        onChange={(e) =>
                          updateCustomSection(sec.code, {
                            count: Math.max(0, Math.min(40, Number(e.target.value) || 0)),
                          })
                        }
                        className="glass-input h-8 w-full rounded-lg px-1.5 text-center text-[12px] font-semibold tabular-nums disabled:opacity-40"
                      />
                      <input
                        type="number"
                        min={1}
                        max={20}
                        disabled={!sec.enabled}
                        value={sec.marksPerQuestion}
                        aria-label={`Section ${sec.code} marks per question`}
                        onChange={(e) =>
                          updateCustomSection(sec.code, {
                            marksPerQuestion: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                          })
                        }
                        className="glass-input h-8 w-full rounded-lg px-1.5 text-center text-[12px] font-semibold tabular-nums disabled:opacity-40"
                      />
                      <span className="text-right text-[12px] font-bold text-slate-700 tabular-nums dark:text-sky-300">
                        {rowSum}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Collapsible School Header Editor */}
          <div className="rounded-2xl border border-white/60 bg-white/40 dark:border-white/10 dark:bg-white/[0.04]">
            <button
              type="button"
              data-testid="school-header-toggle"
              aria-expanded={headerOpen}
              onClick={() => setHeaderOpen((prev) => !prev)}
              className="aqua-tap flex min-h-[38px] w-full items-center justify-between gap-2 px-3 text-left text-[12px] font-semibold text-slate-800 dark:text-slate-200"
            >
              <span className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                <span>School Header &amp; Roll No.</span>
              </span>
              <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                <span>{hasHeaderInfo ? 'Configured' : 'Optional'}</span>
                {headerOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </span>
            </button>

            {headerOpen && (
              <div className="space-y-2 border-t border-slate-900/[0.06] px-3 py-2.5 dark:border-white/[0.08]">
                <input
                  type="text"
                  maxLength={120}
                  value={header.schoolName}
                  onChange={(e) => onSchoolHeaderChange({ ...header, schoolName: e.target.value })}
                  placeholder="School / Coaching Name (e.g., Kendriya Vidyalaya)"
                  aria-label="School name"
                  className="glass-input min-h-[36px] w-full rounded-xl px-3 text-[12.5px]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    maxLength={80}
                    value={header.examTitle}
                    onChange={(e) => onSchoolHeaderChange({ ...header, examTitle: e.target.value })}
                    placeholder="Exam (e.g., Mid-Term 2026)"
                    aria-label="Exam title"
                    className="glass-input min-h-[36px] w-full rounded-xl px-3 text-[12.5px]"
                  />
                  <input
                    type="date"
                    value={header.examDate}
                    onChange={(e) => onSchoolHeaderChange({ ...header, examDate: e.target.value })}
                    aria-label="Exam date"
                    className="glass-input min-h-[36px] w-full rounded-xl px-2.5 text-[12px]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5 text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={header.includeRollNo}
                      onChange={(e) => onSchoolHeaderChange({ ...header, includeRollNo: e.target.checked })}
                      className="h-3.5 w-3.5 accent-blue-600"
                    />
                    <span>Roll No.</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={header.includeName}
                      onChange={(e) => onSchoolHeaderChange({ ...header, includeName: e.target.checked })}
                      className="h-3.5 w-3.5 accent-blue-600"
                    />
                    <span>Student Name</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={header.includeSetCode}
                      onChange={(e) => onSchoolHeaderChange({ ...header, includeSetCode: e.target.checked })}
                      className="h-3.5 w-3.5 accent-blue-600"
                    />
                    <span>Set</span>
                  </label>
                  {header.includeSetCode && (
                    <input
                      type="text"
                      maxLength={8}
                      value={header.setCode ?? 'A'}
                      onChange={(e) => onSchoolHeaderChange({ ...header, setCode: e.target.value })}
                      aria-label="Paper set code"
                      className="glass-input h-7 w-12 rounded-lg px-2 text-center text-[11.5px] font-bold"
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Error State Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200/90 bg-rose-50/90 px-4 py-3 text-[13px] leading-relaxed text-rose-800 backdrop-blur-md dark:border-rose-500/30 dark:bg-rose-950/55 dark:text-rose-200"
        >
          <p className="font-semibold">Unable to generate paper</p>
          <p className="mt-0.5 text-rose-700 dark:text-rose-300">{errorMessage}</p>
        </div>
      )}

      {/* Primary Glowing CTA */}
      <div className="flex flex-col gap-2 pt-0.5">
        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="glass-cta relative flex min-h-[52px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-full px-6 text-[15px] font-semibold tracking-tight text-white disabled:cursor-not-allowed disabled:opacity-90"
        >
          {isGenerating && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 origin-left bg-white/15 transition-transform duration-300 ease-out"
                style={{
                  transform: `scaleX(${Math.min(100, Math.max(6, streamProgress ?? 12)) / 100})`,
                }}
              />
              <span
                aria-hidden="true"
                className="cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
              />
            </>
          )}
          {isGenerating ? (
            <>
              <Loader2 className="relative z-10 h-5 w-5 animate-spin" aria-hidden="true" />
              <span className="relative z-10 tabular-nums">
                {loadingPhase}
                {streamProgress != null && streamProgress > 0
                  ? ` ${Math.round(streamProgress)}%`
                  : ''}
              </span>
            </>
          ) : (
            <>
              <FilePlus2 className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Generate Question Paper</span>
            </>
          )}
        </button>

        {!hasActivePaper && (
          <button
            type="button"
            onClick={onPreviewSample}
            disabled={isGenerating}
            className="aqua-tap flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-white/60 bg-white/55 px-4 text-[13px] font-semibold text-slate-700 backdrop-blur-md hover:bg-white/80 hover:text-slate-900 dark:border-white/15 dark:bg-white/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.14] lg:hidden"
          >
            <Eye className="h-4 w-4 text-slate-500 dark:text-sky-300" aria-hidden="true" />
            <span>Preview Sample Paper</span>
          </button>
        )}
      </div>
    </div>
  );
}
