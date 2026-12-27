import { useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Eye,
  FilePlus2,
  Loader2,
  Square,
  X,
} from 'lucide-react';
import type {
  ClassLevel,
  DifficultyLevel,
  PaperConfig,
  PaperLanguage,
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
  getBookChapterList,
  getBookLabel,
  getBooksForSelection,
  getSubjectsForClass,
  summarizeSelectedChapters,
} from '../utils/paperLogic';
import { LiquidSegmentedToggle } from './LiquidSegmentedToggle';

interface BuilderPanelProps {
  config: PaperConfig;
  isGenerating: boolean;
  loadingPhase: string;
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
  onGenerate: () => void;
  onPreviewSample: () => void;
  onOpenBookPdf: () => void;
}

export function BuilderPanel({
  config,
  isGenerating,
  loadingPhase,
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
  onGenerate,
  onPreviewSample,
  onOpenBookPdf,
}: BuilderPanelProps) {
  const [chaptersOpen, setChaptersOpen] = useState(false);

  const activeBoard = getBoardById(config.boardId);
  const nationalBoards = INDIAN_BOARDS.filter((b) => b.category === 'National');
  const stateBoards = INDIAN_BOARDS.filter((b) => b.category === 'State');

  const subjects = getSubjectsForClass(config.classLevel);
  const books = getBooksForSelection(config.classLevel, config.subject);
  const activeBookId = config.book ?? (books.length === 1 ? books[0].id : ALL_BOOKS_ID);
  const activeBookLabel = getBookLabel(config.classLevel, config.subject, activeBookId);
  const allChapters = getBookChapterList(config.classLevel, config.subject, activeBookId);
  const selectedList = config.selectedChapters ?? allChapters;
  const allSelected = allChapters.length > 0 && selectedList.length >= allChapters.length;
  const chapterSummary = summarizeSelectedChapters(selectedList, allChapters);

  const bookToggleOptions =
    books.length > 1
      ? config.subject === 'Sanskrit'
        ? books.map((b) => ({ value: b.id, label: b.shortLabel }))
        : [
            { value: ALL_BOOKS_ID, label: 'All Parts' },
            ...books.map((b) => ({ value: b.id, label: b.shortLabel })),
          ]
      : [];

  return (
    <div className="flex flex-col gap-2">
      {/* Step 1: Board, Class & Subject Selection Card */}
      <section className="glass-card rounded-[24px] p-3 sm:rounded-[26px] sm:p-3.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold tracking-tight text-slate-900">
            01. Board, Class &amp; Subject
          </h2>
          <span className="truncate text-[12px] font-medium text-blue-700">
            {activeBoard.id === 'cbse' && config.classLevel === '9'
              ? 'New NCERT 2026'
              : activeBoard.shortName}
          </span>
        </div>

        {/* All-India Education Board Picker */}
        <div className="mb-2">
          <label
            htmlFor="board-select"
            className="mb-1 block text-[12px] font-medium text-slate-600"
          >
            Education Board
          </label>
          <div className="relative">
            <select
              id="board-select"
              value={activeBoard.id}
              onChange={(e) => onBoardChange(e.target.value)}
              className="glass-input min-h-[40px] w-full appearance-none truncate rounded-2xl py-2 pr-10 pl-3.5 text-[13px] font-semibold text-slate-900"
            >
              <optgroup label="National Boards">
                {nationalBoards.map((board) => (
                  <option key={board.id} value={board.id}>
                    {board.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="State Boards (All India)">
                {stateBoards.map((board) => (
                  <option key={board.id} value={board.id}>
                    {board.name}
                  </option>
                ))}
              </optgroup>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
          </div>
          {activeBoard.id !== 'cbse' && (
            <p className="mt-1 text-[11.5px] leading-snug text-slate-500 lg:hidden">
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

        <div className="mt-2">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-600">Subject</span>
            <span className="text-[12px] text-slate-500 tabular-nums">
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
                  className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-all duration-200 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/50 ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-[0_8px_18px_-6px_rgba(37,99,235,0.6),inset_0_1px_0_rgba(255,255,255,0.35)]'
                      : 'border border-white/80 bg-white/60 text-slate-700 hover:bg-white/85'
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
      <section className="glass-card rounded-[24px] p-3 sm:rounded-[26px] sm:p-3.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold tracking-tight text-slate-900">
            02. Book, Chapters &amp; Topic
          </h2>
          <button
            type="button"
            onClick={onOpenBookPdf}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-blue-700 hover:text-blue-800"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Book PDF</span>
          </button>
        </div>

        {/* Multi-book picker (Ganita Manjari, Understanding Society, Sharada/Iravati) */}
        {books.length > 1 && (
          <div className="mb-2.5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-slate-600">Textbook</span>
              {activeBookLabel && (
                <span className="truncate text-[11.5px] font-medium text-blue-700">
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
          <p className="mb-2 text-[12px] font-medium text-slate-600">
            Textbook: <span className="font-semibold text-blue-700">{books[0].label}</span>
          </p>
        )}

        {/* Quick 1-Tap Entire Book + Multi-Chapter Selector */}
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-slate-600">Chapters</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSelectAllChapters}
              aria-pressed={allSelected}
              className={`min-h-[28px] whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-semibold transition-colors ${
                allSelected
                  ? 'bg-blue-600 text-white'
                  : 'bg-blue-600/10 text-blue-700 hover:bg-blue-600/20'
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
              className="min-h-[28px] whitespace-nowrap rounded-full bg-slate-900/[0.06] px-2.5 text-[11.5px] font-semibold text-slate-600 hover:bg-slate-900/[0.1] hover:text-slate-900"
            >
              Clear
            </button>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={chaptersOpen}
          onClick={() => setChaptersOpen((prev) => !prev)}
          className="glass-input flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-left text-[13.5px] font-medium text-slate-900"
        >
          <span className="truncate">{chapterSummary}</span>
          {chaptersOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {chaptersOpen && (
          <div
            role="group"
            aria-label="Choose chapters"
            className="mt-2 max-h-[210px] overflow-y-auto rounded-2xl border border-white/85 bg-white/75 p-1.5 shadow-inner"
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
                  className={`flex min-h-[38px] w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] leading-snug transition-colors ${
                    checked
                      ? 'bg-blue-50 font-semibold text-blue-900'
                      : 'text-slate-700 hover:bg-slate-900/[0.04]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  )}
                  <span className="flex-1">{chapter}</span>
                </button>
              );
            })}
          </div>
        )}

        <label htmlFor="custom-topic-input" className="mt-2.5 mb-1 block text-[12px] font-medium text-slate-600">
          Specific Topic <span className="font-normal text-slate-400">(optional)</span>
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
            className="glass-input min-h-[42px] w-full rounded-2xl py-2 pr-10 pl-3.5 text-[13.5px] text-slate-900 placeholder:text-slate-400"
          />
          {config.customTopic && (
            <button
              type="button"
              aria-label="Clear custom topic"
              onClick={() => onCustomTopicChange('')}
              className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/5 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Step 3: Paper Customization Card */}
      <section className="glass-card rounded-[24px] p-3 sm:rounded-[26px] sm:p-3.5">
        <h2 className="mb-1.5 text-[13px] font-semibold tracking-tight text-slate-900">
          03. Customize Paper
        </h2>

        <div className="grid grid-cols-1 gap-2">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <span className="mb-1 block text-[12px] font-medium text-slate-600">
                Language
              </span>
              <LiquidSegmentedToggle<PaperLanguage>
                label="Select language"
                size="sm"
                value={config.language}
                onChange={onLanguageChange}
                options={LANGUAGE_OPTIONS.map((lang) => ({
                  value: lang,
                  label: lang === 'Hindi' ? 'हिंदी' : 'English',
                }))}
              />
            </div>

            <div>
              <span className="mb-1 block text-[12px] font-medium text-slate-600">
                Total Marks
              </span>
              <LiquidSegmentedToggle<TotalMarksOption>
                label="Select total marks"
                size="sm"
                value={config.totalMarks}
                onChange={onTotalMarksChange}
                options={TOTAL_MARKS_OPTIONS.map((m) => ({
                  value: m,
                  label: `${m}`,
                }))}
              />
            </div>
          </div>

          <div>
            <span className="mb-1 block text-[12px] font-medium text-slate-600">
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
      </section>

      {/* Error State Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200/90 bg-rose-50/90 px-4 py-3 text-[13px] leading-relaxed text-rose-800 backdrop-blur-md"
        >
          <p className="font-semibold">Unable to generate paper</p>
          <p className="mt-0.5 text-rose-700">{errorMessage}</p>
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
            <span
              aria-hidden="true"
              className="cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            />
          )}
          {isGenerating ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span className="relative z-10">{loadingPhase}</span>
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
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-white/80 bg-white/55 px-4 text-[13px] font-semibold text-slate-700 backdrop-blur-md transition-colors hover:bg-white/80 hover:text-slate-900 active:scale-[0.98] lg:hidden"
          >
            <Eye className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>Preview Sample Paper</span>
          </button>
        )}
      </div>
    </div>
  );
}
