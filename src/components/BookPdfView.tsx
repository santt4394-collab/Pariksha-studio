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

const NOTES_STORAGE_KEY = 'pariksha-chapter-notes-v1';

function loadOfflineNotes(): Record<string, ChapterNotes> {
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, ChapterNotes>) : {};
  } catch {
    return {};
  }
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
  const [notesCache, setNotesCache] = useState<Record<string, ChapterNotes>>(() => loadOfflineNotes());
  const [loadingNotesKey, setLoadingNotesKey] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);

  const [uploadedPdfUrl, setUploadedPdfUrl] = useState<string | null>(null);
  const [uploadedPdfName, setUploadedPdfName] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [savingBookPdf, setSavingBookPdf] = useState(false);
  const [savedBookPdf, setSavedBookPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bookPdfBlobCacheRef = useRef<Map<string, Blob>>(new Map());

  useEffect(() => {
    try {
      const entries = Object.entries(notesCache).slice(-30);
      window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      // Ignore storage quota errors
    }
  }, [notesCache]);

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
  const books = getBooksForSelection(config.classLevel, config.subject, activeBoard.id);
  const activeBookId = config.book ?? (books.length === 1 ? books[0].id : ALL_BOOKS_ID);
  const activeBookLabel =
    getBookLabel(config.classLevel, config.subject, activeBookId, activeBoard.id) ??
    `Class ${config.classLevel} ${config.subject} Textbook`;
  const subjectCode = getSubjectCode(config.classLevel, config.subject);
  const chapters = getBookChapterList(
    config.classLevel,
    config.subject,
    activeBookId,
    activeBoard.id
  );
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

  // Pre-warm the selected book PDF when entering PDF View mode so Save PDF is instant
  useEffect(() => {
    if (mode !== 'pdf') return;
    if (bookPdfBlobCacheRef.current.has(pdfQueryParams)) return;
    const controller = new AbortController();
    fetch(downloadPdfUrl, { signal: controller.signal })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (blob) {
          bookPdfBlobCacheRef.current.set(pdfQueryParams, blob);
        }
      })
      .catch(() => {
        // Silent background warm-up
      });
    return () => controller.abort();
  }, [mode, pdfQueryParams, downloadPdfUrl]);

  const handleSaveBookPdf = async () => {
    if (savingBookPdf) return;
    setPdfError(null);
    setSavedBookPdf(false);

    let blob = bookPdfBlobCacheRef.current.get(pdfQueryParams) ?? null;
    if (!blob) {
      setSavingBookPdf(true);
      try {
        const res = await fetch(downloadPdfUrl);
        if (!res.ok) {
          setPdfError('Could not generate the book PDF right now. Please retry.');
          return;
        }
        blob = await res.blob();
        bookPdfBlobCacheRef.current.set(pdfQueryParams, blob);
      } catch {
        setPdfError('Network error while downloading the book PDF. Please retry.');
        return;
      } finally {
        setSavingBookPdf(false);
      }
    }

    const safeFile = `${activeBoard.id}-class-${config.classLevel}-${config.subject}.pdf`
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, '-');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeFile;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setSavedBookPdf(true);
    window.setTimeout(() => setSavedBookPdf(false), 2000);
  };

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
      const savedNote: ChapterNotes = {
        ...(data.notes as ChapterNotes),
        savedAt: new Date().toISOString(),
      };
      setNotesCache((prev) => ({ ...prev, [noteKey]: savedNote }));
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
        <section className="glass-card rounded-3xl p-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="text-[14.5px] font-bold tracking-tight text-slate-950 dark:text-white">
              In-App Book Library
            </h2>
            <span className="truncate text-[12px] font-semibold text-blue-700 dark:text-sky-400">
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
              className="glass-input min-h-[40px] w-full appearance-none truncate rounded-2xl py-1.5 pr-10 pl-3 text-[12.5px] font-semibold"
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
                  className={`aqua-tap min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3 text-[12px] font-semibold ${
                    isSelected
                      ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_8px_18px_-6px_rgba(37,99,235,0.6)]'
                      : 'border border-white/60 bg-white/55 text-slate-700 hover:bg-white/85 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.12] dark:hover:text-white'
                  }`}
                >
                  {subject}
                </button>
              );
            })}
          </div>

          {books.length > 1 && (
            <div className="mt-2.5">
              <span className="mb-1 block text-[11.5px] font-medium text-slate-600 dark:text-slate-400">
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
        <section className="glass-card rounded-3xl p-4">
          <div className="flex items-start justify-between gap-2 border-b border-slate-900/[0.07] pb-2.5 dark:border-white/[0.08]">
            <div className="min-w-0">
              <h3 className="truncate text-[13.5px] font-bold text-slate-950 dark:text-white">
                {activeBookLabel}
              </h3>
              <p className="mt-0.5 text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400">
                Tap any chapter to open inside reader
              </p>
            </div>
            <button
              type="button"
              onClick={onUseEntireBook}
              className="aqua-tap inline-flex min-h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-blue-600/10 px-2.5 text-[11.5px] font-semibold text-blue-700 hover:bg-blue-600/20 dark:bg-sky-500/20 dark:text-sky-300 dark:hover:bg-sky-500/30"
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
              className={`aqua-tap flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-semibold ${
                activeChapterIdx === 0
                  ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white/75 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white'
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
                  className={`aqua-tap flex min-h-[38px] w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] leading-snug ${
                    isSelected
                      ? 'bg-gradient-to-br from-blue-500 to-indigo-600 font-semibold text-white shadow-sm'
                      : 'text-slate-700 hover:bg-white/75 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-5 shrink-0 text-[11px] font-semibold tabular-nums ${
                      isSelected ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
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
      <section className="glass-card print-only-full flex min-h-[600px] flex-col overflow-hidden rounded-3xl">
        {/* Reader Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-900/[0.08] bg-white/40 px-4 py-3 dark:border-white/[0.08] dark:bg-black/20 sm:px-5">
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
                  className="aqua-tap inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/70 text-slate-700 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[44px] text-center text-[12px] font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(125, z + 10))}
                  aria-label="Zoom in"
                  className="aqua-tap inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/70 text-slate-700 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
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
              className="aqua-tap inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-full border border-white/75 bg-white/75 px-3 text-[12px] font-semibold text-slate-800 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15"
            >
              <FileUp className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
              <span>Open PDF</span>
            </button>

            <button
              type="button"
              onClick={handleSaveBookPdf}
              disabled={savingBookPdf}
              className="aqua-tap inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 px-3.5 text-[12px] font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-75"
            >
              {savingBookPdf ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Preparing…</span>
                </>
              ) : savedBookPdf ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>PDF Saved</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save PDF</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print book page"
              className="aqua-tap inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/75 bg-white/75 text-slate-700 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
            >
              <Printer className="h-4 w-4" />
            </button>
          </div>
        </div>

        {pdfError && (
          <p
            role="alert"
            className="mx-4 mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-[13px] text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/55 dark:text-rose-200"
          >
            {pdfError}
          </p>
        )}

        {/* Mode 1: Crisp In-App Multi-Page Book Reader (zero external links) */}
        {mode === 'reader' && (
          <div className="flex flex-1 flex-col justify-between bg-slate-200/30 p-3 dark:bg-black/30 sm:p-6">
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
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-sans text-[12px] font-bold tracking-wider text-blue-800 uppercase">
                            Chapter Summary
                          </h3>
                          <span className="font-sans text-[11px] font-semibold text-emerald-700">
                            Saved offline
                          </span>
                        </div>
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
                className="aqua-tap inline-flex min-h-[40px] items-center gap-1 rounded-full border border-white/75 bg-white/80 px-4 text-[13px] font-semibold text-slate-800 shadow-sm hover:bg-white disabled:opacity-45 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <span className="text-[12.5px] font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                {activeChapterIdx === 0
                  ? `Cover · ${chapters.length} Chapters`
                  : `Chapter ${activeChapterIdx} of ${chapters.length}`}
              </span>

              <button
                type="button"
                disabled={activeChapterIdx >= chapters.length}
                onClick={() => setActiveChapterIdx((i) => Math.min(chapters.length, i + 1))}
                className="aqua-tap inline-flex min-h-[40px] items-center gap-1 rounded-full border border-white/75 bg-white/80 px-4 text-[13px] font-semibold text-slate-800 shadow-sm hover:bg-white disabled:opacity-45 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Mode 2: Crisp A4 Printable PDF Sheet Preview (works on every WebView & browser) */}
        {mode === 'pdf' && (
          <div className="flex flex-1 flex-col gap-5 bg-slate-300/30 p-3 dark:bg-black/30 sm:p-6">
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
          <div className="flex flex-1 flex-col bg-slate-200/35 p-3 dark:bg-black/30">
            {uploadedPdfUrl ? (
              <div className="flex flex-1 flex-col gap-2">
                <div className="ios-group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[12.5px] font-semibold text-slate-700 dark:text-slate-100">
                  <span className="truncate">{uploadedPdfName}</span>
                  <button
                    type="button"
                    onClick={handleClearLocalPdf}
                    aria-label="Close opened PDF"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-slate-200/70 dark:hover:bg-white/15"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <iframe
                  title={uploadedPdfName ?? 'Local PDF Reader'}
                  src={uploadedPdfUrl}
                  className="h-[68vh] min-h-[500px] w-full rounded-2xl border border-slate-300/70 bg-white shadow-sm dark:border-white/15"
                />
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/55 px-6 py-14 text-center dark:border-white/15 dark:bg-white/[0.04]">
                <FileText className="h-10 w-10 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                <h3 className="mt-3 text-[18px] font-bold text-slate-900 dark:text-white">
                  Open Any PDF From Your Device
                </h3>
                <p className="mt-1.5 max-w-sm text-[13px] text-slate-600 dark:text-slate-300">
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
