import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FileUp,
  ListChecks,
  Loader2,
  Printer,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ChapterNotes, ClassLevel, PaperConfig, SubjectName } from '../types/paper';
import { CLASS_LEVELS } from '../data/syllabus';
import { INDIAN_BOARDS, getBoardById } from '../data/boards';
import {
  ALL_BOOKS_ID,
  getBlueprint,
  getBookChapterList,
  getBookLabel,
  getBooksForSelection,
  getSubjectCode,
  getSubjectsForClass,
} from '../utils/paperLogic';
import { LiquidSegmentedToggle } from './LiquidSegmentedToggle';

type ReaderMode = 'reader' | 'pdf' | 'local';

interface BookPdfViewProps {
  config: PaperConfig;
  onBoardChange: (boardId: string) => void;
  onClassChange: (classLevel: ClassLevel) => void;
  onSubjectChange: (subject: SubjectName) => void;
  onBookChange: (bookId: string) => void;
  onUseEntireBook: () => void;
  onPracticeChapterQuiz: (chapter: string) => void;
}

export function BookPdfView({
  config,
  onBoardChange,
  onClassChange,
  onSubjectChange,
  onBookChange,
  onUseEntireBook,
  onPracticeChapterQuiz,
}: BookPdfViewProps) {
  const [mode, setMode] = useState<ReaderMode>('reader');
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0); // 0 = Cover / TOC, 1..N = Chapter
  const [zoom, setZoom] = useState<number>(100);
  const [notesCache, setNotesCache] = useState<Record<string, ChapterNotes>>({});
  const [loadingNotesKey, setLoadingNotesKey] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);

  const [uploadedPdfUrl, setUploadedPdfUrl] = useState<string | null>(null);
  const [uploadedPdfName, setUploadedPdfName] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (uploadedPdfUrl) {
        URL.revokeObjectURL(uploadedPdfUrl);
      }
    };
  }, [uploadedPdfUrl]);

  const activeBoard = getBoardById(config.boardId);
  const nationalBoards = INDIAN_BOARDS.filter((b) => b.category === 'National');
  const stateBoards = INDIAN_BOARDS.filter((b) => b.category === 'State');

  const subjects = getSubjectsForClass(config.classLevel);
  const books = getBooksForSelection(config.classLevel, config.subject);
  const activeBookId = config.book ?? (books.length === 1 ? books[0].id : ALL_BOOKS_ID);
  const activeBookLabel =
    getBookLabel(config.classLevel, config.subject, activeBookId) ??
    `Class ${config.classLevel} ${config.subject} Textbook`;
  const subjectCode = getSubjectCode(config.classLevel, config.subject);
  const chapters = getBookChapterList(config.classLevel, config.subject, activeBookId);
  const blueprint40 = getBlueprint(40);
  const blueprint80 = getBlueprint(80);

  // Reset to cover page if book/subject/class changes past current chapter count
  useEffect(() => {
    if (activeChapterIdx > chapters.length) {
      setActiveChapterIdx(0);
    }
    setNotesError(null);
  }, [config.boardId, config.classLevel, config.subject, activeBookId, chapters.length, activeChapterIdx]);

  const selectedChapter =
    activeChapterIdx > 0 && activeChapterIdx <= chapters.length
      ? chapters[activeChapterIdx - 1]
      : undefined;

  const pdfQueryParams = useMemo(() => {
    const params = new URLSearchParams({
      boardId: activeBoard.id,
      classLevel: config.classLevel,
      subject: config.subject,
    });
    if (activeBookId && activeBookId !== ALL_BOOKS_ID) {
      params.set('book', activeBookId);
    }
    if (selectedChapter) {
      params.set('chapter', selectedChapter);
    }
    return params.toString();
  }, [activeBoard.id, config.classLevel, config.subject, activeBookId, selectedChapter]);

  const downloadPdfUrl = `/api/book-pdf?${pdfQueryParams}&download=1`;

  const noteKey = `${activeBoard.id}|${config.classLevel}|${config.subject}|${activeBookId}|${selectedChapter ?? ''}|${config.language}`;
  const currentNotes = selectedChapter ? notesCache[noteKey] : undefined;

  const handleLoadChapterNotes = async () => {
    if (!selectedChapter) return;
    setLoadingNotesKey(noteKey);
    setNotesError(null);

    try {
      const response = await fetch('/api/chapter-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardId: activeBoard.id,
          classLevel: config.classLevel,
          subject: config.subject,
          book: activeBookId === ALL_BOOKS_ID ? undefined : activeBookId,
          chapter: selectedChapter,
          language: config.language,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.notes) {
        setNotesError(data?.error || 'Could not load chapter notes right now.');
        return;
      }
      setNotesCache((prev) => ({ ...prev, [noteKey]: data.notes as ChapterNotes }));
    } catch {
      setNotesError('Network error while generating chapter notes. Please retry.');
    } finally {
      setLoadingNotesKey(null);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setPdfError('Please choose a valid PDF file.');
      return;
    }
    setPdfError(null);
    if (uploadedPdfUrl) {
      URL.revokeObjectURL(uploadedPdfUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setUploadedPdfUrl(nextUrl);
    setUploadedPdfName(file.name);
    setMode('local');
    event.target.value = '';
  };

  const handleClearLocalPdf = () => {
    if (uploadedPdfUrl) {
      URL.revokeObjectURL(uploadedPdfUrl);
    }
    setUploadedPdfUrl(null);
    setUploadedPdfName(null);
    setPdfError(null);
    setMode('reader');
  };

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
    <div className="sheet-enter grid grid-cols-1 gap-4 lg:grid-cols-[370px_minmax(0,1fr)] lg:items-start lg:gap-6">
      {/* Left: Book Shelf / Board & Chapter Navigation */}
      <div className="no-print flex flex-col gap-3">
        <section className="glass-card rounded-[26px] p-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-bold tracking-tight text-slate-900">
              In-App Book Library
            </h2>
            <span className="truncate text-[12px] font-semibold text-blue-700">
              {activeBoard.id === 'cbse' && config.classLevel === '9'
                ? 'New NCERT 2026'
                : activeBoard.shortName}
            </span>
          </div>

          <div className="relative mb-2.5">
            <select
              aria-label="Select education board for book PDF"
              value={activeBoard.id}
              onChange={(e) => onBoardChange(e.target.value)}
              className="glass-input min-h-[38px] w-full appearance-none truncate rounded-2xl py-1.5 pr-10 pl-3 text-[12.5px] font-semibold text-slate-900"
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

          <LiquidSegmentedToggle<ClassLevel>
            label="Select class for book PDF"
            size="sm"
            value={config.classLevel}
            onChange={(cls) => {
              setActiveChapterIdx(0);
              onClassChange(cls);
            }}
            options={CLASS_LEVELS.map((cls) => ({ value: cls, label: `Class ${cls}` }))}
          />

          <div
            role="radiogroup"
            aria-label="Select subject for book PDF"
            className="mt-2.5 flex flex-wrap gap-1.5"
          >
            {subjects.map((subject) => {
              const isSelected = config.subject === subject;
              return (
                <button
                  key={subject}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setActiveChapterIdx(0);
                    onSubjectChange(subject);
                  }}
                  className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3 text-[12px] font-semibold transition-all duration-200 active:scale-[0.96] ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-[0_8px_18px_-6px_rgba(37,99,235,0.6)]'
                      : 'border border-white/80 bg-white/60 text-slate-700 hover:bg-white/85'
                  }`}
                >
                  {subject}
                </button>
              );
            })}
          </div>

          {books.length > 1 && (
            <div className="mt-2.5">
              <span className="mb-1 block text-[11.5px] font-medium text-slate-600">
                Textbook Part / Edition
              </span>
              <LiquidSegmentedToggle<string>
                label="Select textbook edition"
                size="sm"
                value={activeBookId}
                onChange={(id) => {
                  setActiveChapterIdx(0);
                  onBookChange(id);
                }}
                options={bookToggleOptions}
              />
            </div>
          )}
        </section>

        {/* Interactive Chapter Index */}
        <section className="glass-card rounded-[26px] p-4">
          <div className="flex items-start justify-between gap-2 border-b border-slate-900/[0.07] pb-2.5">
            <div className="min-w-0">
              <h3 className="truncate text-[13.5px] font-bold text-slate-900">
                {activeBookLabel}
              </h3>
              <p className="mt-0.5 text-[11.5px] text-slate-500 tabular-nums">
                Tap any chapter to open inside reader
              </p>
            </div>
            <button
              type="button"
              onClick={onUseEntireBook}
              className="inline-flex min-h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-blue-600/10 px-2.5 text-[11.5px] font-semibold text-blue-700 transition-colors hover:bg-blue-600/20"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Use in Paper</span>
            </button>
          </div>

          <div className="mt-2 max-h-[310px] space-y-1 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => {
                setActiveChapterIdx(0);
                if (mode === 'local') setMode('reader');
              }}
              className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-semibold transition-colors ${
                activeChapterIdx === 0
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white/75'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Book Cover &amp; Contents</span>
            </button>

            {chapters.map((chapter, idx) => {
              const pageNum = idx + 1;
              const isSelected = activeChapterIdx === pageNum;
              return (
                <button
                  key={chapter}
                  type="button"
                  onClick={() => {
                    setActiveChapterIdx(pageNum);
                    if (mode === 'local') setMode('reader');
                  }}
                  className={`flex min-h-[38px] w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] leading-snug transition-colors ${
                    isSelected
                      ? 'bg-blue-600 font-semibold text-white shadow-sm'
                      : 'text-slate-700 hover:bg-white/75'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-5 shrink-0 text-[11px] font-semibold tabular-nums ${
                      isSelected ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {pageNum}.
                  </span>
                  <span className="flex-1">{chapter}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Right: Direct In-App Book PDF Reader */}
      <section className="glass-card print-only-full flex min-h-[600px] flex-col overflow-hidden rounded-[28px]">
        {/* Reader Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-900/[0.08] bg-white/45 px-4 py-3 sm:px-5">
          <div className="w-full sm:w-auto sm:min-w-[230px]">
            <LiquidSegmentedToggle<ReaderMode>
              label="Book viewer mode"
              size="sm"
              value={mode}
              onChange={(next) => {
                if (next === 'local' && !uploadedPdfUrl) {
                  fileInputRef.current?.click();
                  return;
                }
                setMode(next);
              }}
              options={[
                { value: 'reader', label: 'Reader' },
                { value: 'pdf', label: 'PDF View' },
                { value: 'local', label: 'My PDF' },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {mode === 'reader' && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(85, z - 10))}
                  aria-label="Zoom out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/70 text-slate-700 hover:bg-white"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[44px] text-center text-[12px] font-semibold text-slate-600 tabular-nums">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(125, z + 10))}
                  aria-label="Zoom in"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/70 text-slate-700 hover:bg-white"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-full border border-white/85 bg-white/75 px-3 text-[12px] font-semibold text-slate-800 hover:bg-white"
            >
              <FileUp className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
              <span>Open PDF</span>
            </button>

            <a
              href={downloadPdfUrl}
              download
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-600 px-3.5 text-[12px] font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save PDF</span>
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print book page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/85 bg-white/75 text-slate-700 hover:bg-white"
            >
              <Printer className="h-4 w-4" />
            </button>
          </div>
        </div>

        {pdfError && (
          <p
            role="alert"
            className="mx-4 mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-[13px] text-rose-700"
          >
            {pdfError}
          </p>
        )}

        {/* Mode 1: Crisp In-App Multi-Page Book Reader (zero external links) */}
        {mode === 'reader' && (
          <div className="flex flex-1 flex-col justify-between bg-slate-200/35 p-3 sm:p-6">
            <div
              className="exam-paper mx-auto w-full max-w-[780px] rounded-[20px] p-5 transition-all sm:p-9"
              style={{ fontSize: `${zoom}%` }}
            >
              {activeChapterIdx === 0 ? (
                /* Cover & Table of Contents Sheet */
                <div>
                  <div className="rounded-2xl bg-gradient-to-br from-blue-800 via-blue-700 to-indigo-700 px-6 py-8 text-white shadow-sm sm:px-8 sm:py-10">
                    <p className="font-sans text-[11px] font-semibold tracking-widest text-blue-100 uppercase">
                      {activeBoard.shortName} · In-App Textbook Edition
                    </p>
                    <h2 className="mt-2.5 text-[24px] leading-tight font-bold sm:text-[30px] text-balance">
                      {activeBookLabel}
                    </h2>
                    <p className="mt-2 font-sans text-[13.5px] font-medium text-blue-100">
                      Class {config.classLevel} · {config.subject} (Code {subjectCode}) · {chapters.length} Chapters
                    </p>
                  </div>

                  <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 font-sans">
                    <p className="text-[11px] font-bold tracking-wider text-blue-700 uppercase">
                      {activeBoard.name}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-700">
                      {activeBoard.patternNote}
                    </p>
                  </div>

                  {/* Quick Blueprint Grid */}
                  <div className="mt-5 font-sans">
                    <h3 className="text-[13px] font-bold tracking-tight text-slate-900">
                      Exam Blueprint Reference
                    </h3>
                    <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">
                      <table className="w-full text-left text-[12.5px]">
                        <thead className="bg-slate-100 text-slate-700">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Section</th>
                            <th className="px-3 py-2 font-semibold">Type</th>
                            <th className="px-3 py-2 font-semibold tabular-nums">40 Marks</th>
                            <th className="px-3 py-2 font-semibold tabular-nums">80 Marks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                          {blueprint40.sections.map((sec, idx) => {
                            const sec80 = blueprint80.sections[idx];
                            return (
                              <tr key={sec.code}>
                                <td className="px-3 py-2 font-semibold text-slate-900">
                                  Section {sec.code}
                                </td>
                                <td className="px-3 py-2">{sec.questionType}</td>
                                <td className="px-3 py-2 tabular-nums">
                                  {sec.count} × {sec.marksPerQuestion} = {sec.totalMarks}M
                                </td>
                                <td className="px-3 py-2 tabular-nums">
                                  {sec80.count} × {sec80.marksPerQuestion} = {sec80.totalMarks}M
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Clickable Table of Contents */}
                  <div className="mt-6 font-sans">
                    <h3 className="mb-2 text-[13px] font-bold tracking-tight text-slate-900">
                      Table of Contents ({chapters.length} Chapters)
                    </h3>
                    <div className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-white">
                      {chapters.map((ch, idx) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setActiveChapterIdx(idx + 1)}
                          className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-[13px] text-slate-800 transition-colors hover:bg-blue-50/70"
                        >
                          <span className="flex items-start gap-2.5">
                            <span className="w-6 shrink-0 font-semibold text-blue-700 tabular-nums">
                              {idx + 1}.
                            </span>
                            <span className="font-medium leading-snug">{ch}</span>
                          </span>
                          <span className="shrink-0 text-[11.5px] font-medium text-slate-400 tabular-nums">
                            Ch {idx + 1} →
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* Focused Chapter Reading Page */
                <div className="space-y-5">
                  <header className="border-b-2 border-slate-900 pb-4">
                    <p className="font-sans text-[11.5px] font-bold tracking-wider text-blue-700 uppercase">
                      {activeBoard.shortName} · Class {config.classLevel} · {config.subject} · Chapter {activeChapterIdx}
                    </p>
                    <h2 className="mt-1.5 text-[22px] leading-snug font-bold text-slate-950 sm:text-[26px]">
                      {selectedChapter}
                    </h2>
                    <p className="mt-1 font-sans text-[12.5px] text-slate-500">
                      {activeBookLabel}
                    </p>
                  </header>

                  {/* Action Row for Direct Reading / Quiz */}
                  <div className="no-print flex flex-wrap items-center gap-2 font-sans">
                    <button
                      type="button"
                      onClick={handleLoadChapterNotes}
                      disabled={loadingNotesKey === noteKey}
                      className="glass-cta inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-full px-4 text-[13px] font-semibold text-white disabled:opacity-80"
                    >
                      {loadingNotesKey === noteKey ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Loading Chapter Notes…</span>
                        </>
                      ) : (
                        <>
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {currentNotes ? 'Refresh Chapter Notes' : 'Read Full Chapter Notes'}
                          </span>
                        </>
                      )}
                    </button>
                    {selectedChapter && (
                      <button
                        type="button"
                        onClick={() => onPracticeChapterQuiz(selectedChapter)}
                        className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-4 text-[13px] font-semibold text-slate-800 hover:bg-slate-100"
                      >
                        <ListChecks className="h-4 w-4 text-blue-600" aria-hidden="true" />
                        <span>Practice Quiz</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMode('pdf')}
                      className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <FileText className="h-4 w-4 text-slate-500" aria-hidden="true" />
                      <span>Open Chapter PDF</span>
                    </button>
                  </div>

                  {notesError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 font-sans text-[13px] text-rose-800"
                    >
                      {notesError}
                    </div>
                  )}

                  {currentNotes ? (
                    <div className="space-y-5 text-[15px] leading-relaxed text-slate-800">
                      <section className="rounded-2xl border border-blue-100 bg-blue-50/55 p-4">
                        <h3 className="font-sans text-[12px] font-bold tracking-wider text-blue-800 uppercase">
                          Chapter Summary
                        </h3>
                        <p className="mt-1.5">{currentNotes.overview}</p>
                      </section>

                      <section>
                        <h3 className="font-sans text-[14px] font-bold text-slate-900">
                          Key Concepts &amp; Core Takeaways
                        </h3>
                        <ul className="mt-2 list-disc space-y-1.5 pl-5">
                          {currentNotes.keyConcepts.map((pt, i) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                      </section>

                      <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                        <h3 className="font-sans text-[14px] font-bold text-slate-900">
                          Important Formulas, Terms &amp; Rules
                        </h3>
                        <ul className="mt-2 space-y-1.5 font-sans text-[13.5px] text-slate-800">
                          {currentNotes.formulasOrTerms.map((item, i) => (
                            <li key={i} className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/70">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </section>

                      <section>
                        <h3 className="font-sans text-[14px] font-bold text-slate-900">
                          Frequently Asked Exam Questions
                        </h3>
                        <div className="mt-2.5 space-y-3">
                          {currentNotes.importantQuestions.map((iq, i) => (
                            <div
                              key={i}
                              className="rounded-xl border border-slate-200 bg-white p-3.5"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <p className="font-medium text-slate-900">
                                  Q{i + 1}. {iq.question}
                                </p>
                                <span className="shrink-0 font-sans text-[12px] font-semibold text-blue-700 tabular-nums">
                                  [{iq.marks}M]
                                </span>
                              </div>
                              <p className="mt-1.5 font-sans text-[12.5px] text-slate-600">
                                <strong className="text-slate-800">Answer Hint:</strong> {iq.hint}
                              </p>
                            </div>
                          ))}
                        </div>
                      </section>

                      <p className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 font-sans text-[13px] text-emerald-900">
                        <strong>Exam Tip:</strong> {currentNotes.examTip}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 font-sans text-[13.5px] leading-relaxed text-slate-700">
                      <h3 className="font-bold text-slate-900">Chapter Study &amp; Revision Sheet</h3>
                      <p className="mt-1.5">
                        Tap <strong>Read Full Chapter Notes</strong> above to load complete textbook notes, key terms, formulas, and frequently tested {activeBoard.shortName} exam questions right here in the app — or tap <strong>Open Chapter PDF</strong> to view the printable PDF sheet directly.
                      </p>
                      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <span className="block text-[11px] font-semibold text-slate-500">
                            STEP 1
                          </span>
                          <span className="mt-0.5 block font-semibold text-slate-900">
                            Read Concepts
                          </span>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <span className="block text-[11px] font-semibold text-slate-500">
                            STEP 2
                          </span>
                          <span className="mt-0.5 block font-semibold text-slate-900">
                            Revise Key Terms
                          </span>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <span className="block text-[11px] font-semibold text-slate-500">
                            STEP 3
                          </span>
                          <span className="mt-0.5 block font-semibold text-slate-900">
                            Solve Quiz &amp; Paper
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Page Turn Bar */}
            <div className="no-print mt-4 flex items-center justify-between gap-2 px-1">
              <button
                type="button"
                disabled={activeChapterIdx === 0}
                onClick={() => setActiveChapterIdx((i) => Math.max(0, i - 1))}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-white/85 bg-white/80 px-4 text-[13px] font-semibold text-slate-800 shadow-sm hover:bg-white disabled:opacity-45"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <span className="text-[12.5px] font-semibold text-slate-600 tabular-nums">
                {activeChapterIdx === 0
                  ? `Cover · ${chapters.length} Chapters`
                  : `Chapter ${activeChapterIdx} of ${chapters.length}`}
              </span>

              <button
                type="button"
                disabled={activeChapterIdx >= chapters.length}
                onClick={() => setActiveChapterIdx((i) => Math.min(chapters.length, i + 1))}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-white/85 bg-white/80 px-4 text-[13px] font-semibold text-slate-800 shadow-sm hover:bg-white disabled:opacity-45"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Mode 2: Crisp A4 Printable PDF Sheet Preview (works on every WebView & browser) */}
        {mode === 'pdf' && (
          <div className="flex flex-1 flex-col gap-5 bg-slate-300/35 p-3 sm:p-6">
            {/* A4 Sheet 1: Cover & Blueprint */}
            <div className="exam-paper mx-auto w-full max-w-[740px] rounded-[14px] p-6 sm:p-10">
              <div className="rounded-xl bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-700 px-6 py-7 text-white">
                <p className="font-sans text-[10.5px] font-semibold tracking-[0.14em] text-blue-100 uppercase">
                  Pariksha Studio · In-App Book &amp; Syllabus PDF
                </p>
                <h2 className="mt-2.5 text-[24px] leading-tight font-bold sm:text-[28px]">
                  {activeBookLabel}
                </h2>
                <p className="mt-2 font-sans text-[13px] text-blue-100">
                  Class {config.classLevel} · {config.subject} (Code {subjectCode}) · {activeBoard.shortName}
                </p>
              </div>

              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 font-sans">
                <p className="text-[10.5px] font-bold tracking-wider text-blue-700 uppercase">
                  Education Board &amp; Syllabus Pattern
                </p>
                <p className="mt-1 text-[14px] font-bold text-slate-900">{activeBoard.name}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-slate-700">
                  {activeBoard.patternNote}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 font-sans">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <span className="block text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                    Chapters
                  </span>
                  <span className="mt-1 block text-[20px] font-bold text-slate-900 tabular-nums">
                    {selectedChapter ? 1 : chapters.length}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <span className="block text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                    Region
                  </span>
                  <span className="mt-1 block truncate text-[14px] font-bold text-slate-900">
                    {activeBoard.region}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <span className="block text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                    Curriculum
                  </span>
                  <span className="mt-1 block text-[14px] font-bold text-slate-900">
                    {activeBoard.usesNcertCore ? 'NCERT Core' : 'State Board'}
                  </span>
                </div>
              </div>

              <div className="mt-5 font-sans">
                <h3 className="text-[13px] font-bold text-slate-900">
                  Exam Paper Blueprint Reference
                </h3>
                <div className="mt-2 overflow-hidden rounded-lg border border-slate-200">
                  <table className="w-full text-left text-[12px]">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Section</th>
                        <th className="px-3 py-2 font-semibold">Format</th>
                        <th className="px-3 py-2 font-semibold tabular-nums">40 Marks</th>
                        <th className="px-3 py-2 font-semibold tabular-nums">80 Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                      {blueprint40.sections.map((sec, idx) => {
                        const sec80 = blueprint80.sections[idx];
                        return (
                          <tr key={sec.code}>
                            <td className="px-3 py-2 font-semibold text-slate-900">
                              Section {sec.code}
                            </td>
                            <td className="px-3 py-2">{sec.questionType}</td>
                            <td className="px-3 py-2 tabular-nums">
                              {sec.count} × {sec.marksPerQuestion} = {sec.totalMarks}M
                            </td>
                            <td className="px-3 py-2 tabular-nums">
                              {sec80.count} × {sec80.marksPerQuestion} = {sec80.totalMarks}M
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="mt-7 border-t border-slate-200 pt-3 text-center font-sans text-[11px] text-slate-400">
                Pariksha Studio · {activeBoard.shortName} Class {config.classLevel} {config.subject} · Page 1 of 2
              </p>
            </div>

            {/* A4 Sheet 2: Full Chapter Index & Study Checklist */}
            <div className="exam-paper mx-auto w-full max-w-[740px] rounded-[14px] p-6 sm:p-10">
              <header className="border-b border-slate-300 pb-3 font-sans">
                <p className="text-[10.5px] font-bold tracking-wider text-blue-700 uppercase">
                  {activeBoard.shortName} · Class {config.classLevel} · {config.subject}
                </p>
                <h3 className="mt-1 text-[20px] font-bold text-slate-950">
                  {selectedChapter ? 'Focused Chapter Sheet' : 'Complete Chapter Index & Checklist'}
                </h3>
              </header>

              <div className="mt-4 space-y-2.5 font-sans">
                {(selectedChapter ? [selectedChapter] : chapters).map((chapterTitle, idx) => (
                  <div
                    key={chapterTitle}
                    className="print-avoid-break flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 py-2.5"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[12px] font-bold text-blue-800 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold leading-snug text-slate-900">
                        {chapterTitle}
                      </p>
                      <p className="mt-1 text-[11.5px] text-slate-500">
                        ☐ Concepts read &nbsp;&nbsp; ☐ Formulas / terms revised &nbsp;&nbsp; ☐ Quiz completed
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 font-sans text-[11px] text-slate-400">
                <span>
                  Pariksha Studio · {activeBoard.shortName} Class {config.classLevel} {config.subject} · Page 2 of 2
                </span>
                <a
                  href={downloadPdfUrl}
                  download
                  className="no-print font-semibold text-blue-700 hover:underline"
                >
                  Download PDF file →
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Mode 3: Student's Own Local PDF Opened Right Inside the App */}
        {mode === 'local' && (
          <div className="flex flex-1 flex-col bg-slate-200/40 p-3">
            {uploadedPdfUrl ? (
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/85 bg-white/80 px-3 py-2 text-[12.5px] font-semibold text-slate-700">
                  <span className="truncate">{uploadedPdfName}</span>
                  <button
                    type="button"
                    onClick={handleClearLocalPdf}
                    aria-label="Close opened PDF"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-slate-200/70"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <iframe
                  title={uploadedPdfName ?? 'Local PDF Reader'}
                  src={uploadedPdfUrl}
                  className="h-[68vh] min-h-[500px] w-full rounded-2xl border border-slate-300/70 bg-white shadow-sm"
                />
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center">
                <FileText className="h-10 w-10 text-blue-600" aria-hidden="true" />
                <h3 className="mt-3 text-[17px] font-bold text-slate-900">
                  Open Any PDF From Your Device
                </h3>
                <p className="mt-1.5 max-w-sm text-[13px] text-slate-600">
                  Already have a chapter PDF saved on your phone or laptop? Open and read it directly inside Pariksha Studio.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="glass-cta mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[13.5px] font-semibold text-white"
                >
                  <FileUp className="h-4 w-4" aria-hidden="true" />
                  <span>Choose PDF File</span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
