import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpenText, History, UserRound } from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import type {
  AppTab,
  AssistantMessage,
  ChapterMasteryStat,
  ClassLevel,
  CustomBlueprintConfig,
  DifficultyLevel,
  LocalQuizAttempt,
  PaperConfig,
  PaperLanguage,
  PaperSection,
  PdfExportMode,
  QuestionItem,
  QuestionPaper,
  QuizSet,
  SchoolHeaderConfig,
  SubjectName,
  TotalMarksOption,
} from './types/paper';
import { DEFAULT_BOARD_ID } from './data/boards';
import { SAMPLE_QUESTION_PAPER } from './data/samplePaper';
import {
  formatPaperAsPlainText,
  getBookChapterList,
  getDefaultBookForSelection,
  getDefaultSubjectForClass,
  getSubjectsForClass,
  recalculatePaperTotals,
  summarizeSelectedChapters,
  toggleChapterSelection,
} from './utils/paperLogic';
import { BuilderPanel } from './components/BuilderPanel';
import { BlueprintPreview } from './components/BlueprintPreview';
import { ExamPaperSheet } from './components/ExamPaperSheet';
import { FloatingActionBar } from './components/FloatingActionBar';
import { HistorySheet } from './components/HistorySheet';
import { AccountSheet } from './components/AccountSheet';
import { PillNavBar } from './components/PillNavBar';
import { ThemeToggle, type ThemeMode } from './components/ThemeToggle';
import { BookPdfView } from './components/BookPdfView';
import { AiAssistantView } from './components/AiAssistantView';
import { QuizView } from './components/QuizView';
import { auth, googleProvider } from './lib/firebase';
import {
  deleteUserPaper,
  ensureUserProfile,
  loadUserPapers,
  loadUserQuizAttempts,
  saveUserPaper,
  saveUserQuizAttempt,
  type CloudQuizAttempt,
} from './lib/cloudStore';

const STORAGE_KEY = 'pariksha-studio-history-v1';
const THEME_STORAGE_KEY = 'pariksha-theme-v1';
const HEADER_STORAGE_KEY = 'pariksha-paper-header-v1';
const SAVED_QUIZZES_KEY = 'pariksha-saved-quizzes-v1';
const LOCAL_ATTEMPTS_KEY = 'pariksha-quiz-attempts-v1';
const CHAPTER_MASTERY_KEY = 'pariksha-chapter-mastery-v1';
const NOTES_STORAGE_KEY = 'pariksha-chapter-notes-v1';

const DEFAULT_SCHOOL_HEADER: SchoolHeaderConfig = {
  schoolName: '',
  examTitle: '',
  examDate: '',
  includeRollNo: true,
  includeName: true,
  includeSetCode: false,
  setCode: 'A',
};

const LOADING_PHASES = [
  'Mapping board blueprint…',
  'Drafting Sections A–D…',
  'Building marking scheme…',
  'Formatting exam sheet…',
];

function loadSavedPapers(): QuestionPaper[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadJsonArray<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function loadSavedHeader(): SchoolHeaderConfig {
  try {
    const raw = window.localStorage.getItem(HEADER_STORAGE_KEY);
    if (!raw) return DEFAULT_SCHOOL_HEADER;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return { ...DEFAULT_SCHOOL_HEADER, ...parsed };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_SCHOOL_HEADER;
}

function getOfflineNotesCount(): number {
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? Object.keys(parsed).length : 0;
  } catch {
    return 0;
  }
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export default function App() {
  const initialBook = getDefaultBookForSelection('9', 'Science', DEFAULT_BOARD_ID);
  const initialChapters = getBookChapterList('9', 'Science', initialBook, DEFAULT_BOARD_ID);

  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [activeTab, setActiveTab] = useState<AppTab>('paper');
  const [config, setConfig] = useState<PaperConfig>(() => ({
    boardId: DEFAULT_BOARD_ID,
    classLevel: '9',
    subject: 'Science',
    book: initialBook,
    chapter: summarizeSelectedChapters(initialChapters, initialChapters),
    selectedChapters: initialChapters,
    customTopic: '',
    language: 'English',
    difficulty: 'Medium',
    totalMarks: 40,
    schoolHeader: loadSavedHeader(),
  }));

  const [activePaper, setActivePaper] = useState<QuestionPaper | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<QuizSet | null>(null);
  const [mobileView, setMobileView] = useState<'builder' | 'paper'>('builder');
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingPhaseIndex, setLoadingPhaseIndex] = useState(0);
  const [streamProgress, setStreamProgress] = useState<number | null>(null);
  const [lastGeneratedMs, setLastGeneratedMs] = useState<number | null>(null);
  const [downloadingMode, setDownloadingMode] = useState<PdfExportMode | null>(null);
  const [pdfDownloadedMode, setPdfDownloadedMode] = useState<PdfExportMode | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [regeneratingKey, setRegeneratingKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [savedPapers, setSavedPapers] = useState<QuestionPaper[]>(() => loadSavedPapers());
  const [savedQuizzes, setSavedQuizzes] = useState<QuizSet[]>(() =>
    loadJsonArray<QuizSet>(SAVED_QUIZZES_KEY)
  );
  const [localQuizAttempts, setLocalQuizAttempts] = useState<LocalQuizAttempt[]>(() =>
    loadJsonArray<LocalQuizAttempt>(LOCAL_ATTEMPTS_KEY)
  );
  const [chapterStats, setChapterStats] = useState<ChapterMasteryStat[]>(() =>
    loadJsonArray<ChapterMasteryStat>(CHAPTER_MASTERY_KEY)
  );
  const [offlineNotesCount, setOfflineNotesCount] = useState<number>(() => getOfflineNotesCount());
  const [quizAttempts, setQuizAttempts] = useState<CloudQuizAttempt[]>([]);
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const outputRef = useRef<HTMLDivElement | null>(null);
  const pdfTimerRef = useRef<number | null>(null);
  const pdfBlobCacheRef = useRef<Map<string, { blob: Blob; filename: string }>>(new Map());

  useEffect(() => {
    return () => {
      if (pdfTimerRef.current !== null) {
        window.clearTimeout(pdfTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#050507' : '#eef4ff');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setQuizAttempts([]);
        setSavedPapers(loadSavedPapers());
        return;
      }
      setAuthError(null);
      try {
        await ensureUserProfile(nextUser, DEFAULT_BOARD_ID, '9');
        const [cloudPapers, cloudAttempts] = await Promise.all([
          loadUserPapers(nextUser.uid),
          loadUserQuizAttempts(nextUser.uid),
        ]);
        setSavedPapers((prev) => {
          const merged = [...cloudPapers];
          for (const localPaper of prev) {
            if (!merged.some((p) => p.id === localPaper.id)) {
              merged.push(localPaper);
            }
          }
          return merged.slice(0, 25);
        });
        setQuizAttempts(cloudAttempts);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('Quota exceeded')) {
          setSyncNotice('Daily cloud sync quota reached. Papers stay saved on this device.');
        }
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPapers.slice(0, 15)));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [savedPapers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_QUIZZES_KEY, JSON.stringify(savedQuizzes.slice(0, 15)));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedQuizzes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_ATTEMPTS_KEY, JSON.stringify(localQuizAttempts.slice(0, 40)));
    } catch {
      // Ignore storage quota errors
    }
  }, [localQuizAttempts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAPTER_MASTERY_KEY, JSON.stringify(chapterStats.slice(0, 60)));
    } catch {
      // Ignore storage quota errors
    }
  }, [chapterStats]);

  useEffect(() => {
    if (historyOpen) {
      setOfflineNotesCount(getOfflineNotesCount());
    }
  }, [historyOpen]);

  useEffect(() => {
    if (!isGenerating) {
      setLoadingPhaseIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingPhaseIndex((prev) => (prev + 1) % LOADING_PHASES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  const applySelection = (
    classLevel: ClassLevel,
    subject: SubjectName,
    book?: string,
    boardId?: string
  ) => {
    const activeBoardId = boardId ?? config.boardId;
    const nextChapters = getBookChapterList(classLevel, subject, book, activeBoardId);
    setConfig((prev) => ({
      ...prev,
      boardId: activeBoardId,
      classLevel,
      subject,
      book,
      selectedChapters: nextChapters,
      chapter: summarizeSelectedChapters(nextChapters, nextChapters),
    }));
    setErrorMessage(null);
  };

  const handleBoardChange = (boardId: string) => {
    const nextBook = getDefaultBookForSelection(config.classLevel, config.subject, boardId);
    applySelection(config.classLevel, config.subject, nextBook, boardId);
  };

  const handleClassChange = (classLevel: ClassLevel) => {
    const allowedSubjects = getSubjectsForClass(classLevel);
    const nextSubject = allowedSubjects.includes(config.subject)
      ? config.subject
      : getDefaultSubjectForClass(classLevel);
    const nextBook = getDefaultBookForSelection(classLevel, nextSubject, config.boardId);
    applySelection(classLevel, nextSubject, nextBook, config.boardId);
  };

  const handleSubjectChange = (subject: SubjectName) => {
    const nextBook = getDefaultBookForSelection(config.classLevel, subject, config.boardId);
    applySelection(config.classLevel, subject, nextBook, config.boardId);
  };

  const handleBookChange = (bookId: string) => {
    applySelection(config.classLevel, config.subject, bookId, config.boardId);
  };

  const handleToggleChapter = (chapter: string) => {
    const allChapters = getBookChapterList(
      config.classLevel,
      config.subject,
      config.book,
      config.boardId
    );
    setConfig((prev) => {
      const current = prev.selectedChapters ?? allChapters;
      const next = toggleChapterSelection(current, chapter);
      return {
        ...prev,
        selectedChapters: next,
        chapter: summarizeSelectedChapters(next, allChapters),
      };
    });
    setErrorMessage(null);
  };

  const handleSelectAllChapters = () => {
    const allChapters = getBookChapterList(
      config.classLevel,
      config.subject,
      config.book,
      config.boardId
    );
    setConfig((prev) => ({
      ...prev,
      selectedChapters: allChapters,
      chapter: summarizeSelectedChapters(allChapters, allChapters),
    }));
    setErrorMessage(null);
  };

  const handleClearChapters = () => {
    const allChapters = getBookChapterList(
      config.classLevel,
      config.subject,
      config.book,
      config.boardId
    );
    setConfig((prev) => ({
      ...prev,
      selectedChapters: [],
      chapter: summarizeSelectedChapters([], allChapters),
    }));
  };

  const handleSchoolHeaderChange = (schoolHeader: SchoolHeaderConfig) => {
    setConfig((prev) => ({ ...prev, schoolHeader }));
    try {
      window.localStorage.setItem(HEADER_STORAGE_KEY, JSON.stringify(schoolHeader));
    } catch {
      // Ignore storage errors
    }
  };

  const handleCustomBlueprintChange = (customBlueprint: CustomBlueprintConfig) => {
    const enabledTotal = customBlueprint.sections
      .filter((s) => s.enabled && s.count > 0 && s.marksPerQuestion > 0)
      .reduce((acc, s) => acc + s.count * s.marksPerQuestion, 0);
    setConfig((prev) => ({
      ...prev,
      customBlueprint,
      totalMarks: customBlueprint.enabled && enabledTotal > 0 ? enabledTotal : prev.totalMarks,
    }));
    setErrorMessage(null);
  };

  const invalidatePaperPdfCache = (paperId: string) => {
    const cache = pdfBlobCacheRef.current;
    for (const k of Array.from(cache.keys())) {
      if (k.startsWith(`${paperId}|`)) {
        cache.delete(k);
      }
    }
  };

  const fetchAndCachePaperPdf = async (
    paper: QuestionPaper,
    exportMode: PdfExportMode
  ): Promise<{ blob: Blob; filename: string }> => {
    const key = `${paper.id}|${exportMode}`;
    const existing = pdfBlobCacheRef.current.get(key);
    if (existing) return existing;

    const response = await fetch('/api/paper-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paper,
        exportMode,
        includeAnswerKey: exportMode !== 'student',
      }),
    });

    if (!response.ok) {
      let message = 'Could not create the PDF right now. Please try again.';
      try {
        const errBody = await response.json();
        if (typeof errBody?.error === 'string' && errBody.error.trim()) {
          message = errBody.error;
        }
      } catch {
        // Keep default error message
      }
      throw new Error(message);
    }

    const blob = await response.blob();
    const disposition = response.headers.get('Content-Disposition') || '';
    const filenameMatch = disposition.match(/filename="?([^";\n]+)"?/i);
    const safeSubject = paper.subject.replace(/[^a-zA-Z0-9_-]+/g, '-');
    const suffix =
      exportMode === 'answer-key'
        ? '-Answer-Key'
        : exportMode === 'combined'
          ? '-With-Key'
          : '-Student';
    const fallbackName = `Pariksha-Class-${paper.classLevel}-${safeSubject}-${paper.maxMarks}M${suffix}.pdf`;
    const filename = filenameMatch?.[1]?.trim() || fallbackName;

    const entry = { blob, filename };
    const cache = pdfBlobCacheRef.current;
    if (cache.size >= 12) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(key, entry);
    return entry;
  };

  const prefetchPaperPdf = (paper: QuestionPaper, exportMode: PdfExportMode = 'student') => {
    const key = `${paper.id}|${exportMode}`;
    if (pdfBlobCacheRef.current.has(key)) return;
    void fetchAndCachePaperPdf(paper, exportMode).catch(() => {
      // Silent background warm-up; user download path handles visible errors
    });
  };

  const applyGeneratedPaper = (generated: QuestionPaper, elapsedMs: number | null) => {
    setActivePaper(generated);
    setLastGeneratedMs(elapsedMs);
    setShowAnswerKey(false);
    setCopied(false);
    setPdfError(null);
    setPdfDownloadedMode(null);
    setMobileView('paper');
    setSavedPapers((prev) =>
      [generated, ...prev.filter((p) => p.id !== generated.id)].slice(0, 25)
    );

    // Pre-warm Student PDF in the background so download triggers instantaneously
    prefetchPaperPdf(generated, 'student');

    if (authReady && user) {
      void ensureUserProfile(user, config.boardId, config.classLevel)
        .then(() => saveUserPaper(user.uid, generated))
        .catch(() => {
          setSyncNotice('Could not sync this paper to the cloud right now.');
        });
    }

    window.setTimeout(() => {
      outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleGenerate = async () => {
    const allChapters = getBookChapterList(
      config.classLevel,
      config.subject,
      config.book,
      config.boardId
    );
    if ((config.selectedChapters ?? []).length === 0) {
      setErrorMessage('Please select at least one chapter or tap "Entire Book" to cover all chapters.');
      return;
    }

    setIsGenerating(true);
    setStreamProgress(6);
    setErrorMessage(null);
    setPdfError(null);
    setPdfDownloadedMode(null);

    const startedAt = performance.now();

    try {
      const response = await fetch('/api/generate-paper?stream=1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...config,
          chapter: summarizeSelectedChapters(config.selectedChapters, allChapters),
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let receivedDone = false;
        let receivedError = false;

        const processChunk = (rawEvent: string) => {
          const dataLines = rawEvent
            .split(/\r?\n/)
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim());
          if (dataLines.length === 0) return;

          const payloadText = dataLines.join('\n');
          let event: {
            type?: string;
            pct?: number;
            sectionCount?: number;
            paper?: QuestionPaper;
            elapsedMs?: number;
            error?: string;
          };
          try {
            event = JSON.parse(payloadText);
          } catch {
            return;
          }

          if (event.type === 'progress') {
            if (typeof event.pct === 'number' && Number.isFinite(event.pct)) {
              const nextPct = Math.min(97, Math.max(8, event.pct));
              setStreamProgress((prev) => Math.max(prev ?? 0, nextPct));
              if (nextPct >= 82) {
                setLoadingPhaseIndex(3);
              } else if (nextPct >= 55) {
                setLoadingPhaseIndex(2);
              } else if (nextPct >= 22) {
                setLoadingPhaseIndex(1);
              }
            }
          } else if (event.type === 'done' && event.paper) {
            receivedDone = true;
            setStreamProgress(100);
            const elapsed =
              typeof event.elapsedMs === 'number' && Number.isFinite(event.elapsedMs)
                ? event.elapsedMs
                : Math.round(performance.now() - startedAt);
            applyGeneratedPaper(event.paper, elapsed);
          } else if (event.type === 'error') {
            receivedError = true;
            setErrorMessage(
              event.error || 'Could not generate the question paper right now. Please try again.'
            );
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split(/\r?\n\r?\n/);
          buffer = events.pop() ?? '';
          for (const evt of events) {
            if (evt.trim()) processChunk(evt);
          }
        }

        if (buffer.trim()) {
          processChunk(buffer);
        }

        if (!receivedDone && !receivedError) {
          setErrorMessage('The paper stream ended early. Please try generating again.');
        }
        return;
      }

      const data = await response.json();

      if (!response.ok || !data.paper) {
        setErrorMessage(
          data?.error || 'Could not generate the question paper right now. Please try again.'
        );
        return;
      }

      const headerMs = Number(response.headers.get('X-Paper-Time-Ms'));
      const elapsed =
        Number.isFinite(headerMs) && headerMs > 0
          ? headerMs
          : Math.round(performance.now() - startedAt);
      applyGeneratedPaper(data.paper as QuestionPaper, elapsed);
    } catch {
      setErrorMessage('Network error while contacting the generator server. Please retry.');
    } finally {
      setIsGenerating(false);
      setStreamProgress(null);
    }
  };

  const handlePreviewSample = () => {
    setErrorMessage(null);
    setPdfError(null);
    setPdfDownloadedMode(null);
    setLastGeneratedMs(null);
    const withHeader: QuestionPaper = {
      ...SAMPLE_QUESTION_PAPER,
      schoolHeader:
        config.schoolHeader?.schoolName || config.schoolHeader?.examTitle
          ? config.schoolHeader
          : SAMPLE_QUESTION_PAPER.schoolHeader,
    };
    setActivePaper(withHeader);
    setShowAnswerKey(false);
    setCopied(false);
    setActiveTab('paper');
    setMobileView('paper');
    window.setTimeout(() => {
      outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleEditQuestion = (sectionCode: PaperSection['code'], updated: QuestionItem) => {
    if (!activePaper) return;
    const nextSections = activePaper.sections.map((section) => {
      if (section.code !== sectionCode) return section;
      return {
        ...section,
        questions: section.questions.map((q) => (q.number === updated.number ? updated : q)),
      };
    });
    const nextPaper = recalculatePaperTotals({ ...activePaper, sections: nextSections });
    invalidatePaperPdfCache(activePaper.id);
    setActivePaper(nextPaper);
    setPdfDownloadedMode(null);
    setSavedPapers((prev) => [nextPaper, ...prev.filter((p) => p.id !== nextPaper.id)].slice(0, 25));
    if (authReady && user && !nextPaper.isSample) {
      void saveUserPaper(user.uid, nextPaper).catch(() => {
        setSyncNotice('Could not sync edited paper to cloud storage.');
      });
    }
  };

  const handleRegenerateQuestion = async (
    sectionCode: PaperSection['code'],
    questionNumber: number
  ) => {
    if (!activePaper || regeneratingKey) return;
    const targetSection = activePaper.sections.find((s) => s.code === sectionCode);
    const targetQuestion = targetSection?.questions.find((q) => q.number === questionNumber);
    if (!targetSection || !targetQuestion) return;

    const key = `${sectionCode}-${questionNumber}`;
    setRegeneratingKey(key);
    setPdfError(null);

    try {
      const response = await fetch('/api/regenerate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paper: activePaper,
          sectionCode,
          questionNumber,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.question) {
        setPdfError(data?.error || 'Could not regenerate this question right now.');
        return;
      }
      handleEditQuestion(sectionCode, {
        ...(data.question as QuestionItem),
        number: questionNumber,
        marks: targetQuestion.marks,
      });
    } catch {
      setPdfError('Network error while regenerating this question. Please retry.');
    } finally {
      setRegeneratingKey(null);
    }
  };

  const handleCopyPaper = async () => {
    if (!activePaper) return;
    const text = formatPaperAsPlainText(activePaper, showAnswerKey);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async (mode: PdfExportMode = 'student') => {
    if (!activePaper || downloadingMode !== null) return;
    setPdfError(null);
    setPdfDownloadedMode(null);
    if (pdfTimerRef.current !== null) {
      window.clearTimeout(pdfTimerRef.current);
      pdfTimerRef.current = null;
    }

    const cacheKey = `${activePaper.id}|${mode}`;
    const cached = pdfBlobCacheRef.current.get(cacheKey);
    if (!cached) {
      setDownloadingMode(mode);
    }

    try {
      const { blob, filename } = cached ?? (await fetchAndCachePaperPdf(activePaper, mode));

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);

      setPdfDownloadedMode(mode);
      pdfTimerRef.current = window.setTimeout(() => {
        setPdfDownloadedMode(null);
        pdfTimerRef.current = null;
      }, 2400);
    } catch (err) {
      const message =
        err instanceof Error && err.message.trim()
          ? err.message
          : 'Network error while preparing your PDF. Please retry.';
      setPdfError(message);
    } finally {
      setDownloadingMode(null);
    }
  };

  const handleDeleteSaved = (id: string) => {
    invalidatePaperPdfCache(id);
    setSavedPapers((prev) => prev.filter((item) => item.id !== id));
    if (authReady && user) {
      void deleteUserPaper(user.uid, id).catch(() => {
        setSyncNotice('Could not delete the paper from cloud storage.');
      });
    }
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    setSyncNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setAccountOpen(false);
    } catch {
      setAuthError('Google sign-in was cancelled or blocked. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailAuth = async (
    mode: 'signin' | 'signup',
    email: string,
    password: string
  ) => {
    setAuthBusy(true);
    setAuthError(null);
    setSyncNotice(null);
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      setAccountOpen(false);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Email sign-in is not enabled for this Firebase project yet. Please use Continue with Google.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setAuthError('Incorrect email or password. Please try again.');
      } else if (code === 'auth/email-already-in-use') {
        setAuthError('An account with this email already exists. Switch to Sign In.');
      } else if (code === 'auth/weak-password') {
        setAuthError('Please choose a stronger password (at least 6 characters).');
      } else {
        setAuthError('Could not complete email sign-in. Please use Continue with Google.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setSyncNotice(null);
      setAuthError(null);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleQuizComplete = (
    quiz: QuizSet,
    score: number,
    totalQuestions: number,
    timeSpentSeconds: number,
    answers: Record<number, number>
  ) => {
    const nowIso = new Date().toISOString();
    const attempt: LocalQuizAttempt = {
      id: `attempt-${Date.now()}`,
      quizId: quiz.id,
      quizTitle: quiz.quizTitle,
      boardId: quiz.boardId,
      boardName: quiz.boardName,
      classLevel: quiz.classLevel,
      subject: quiz.subject,
      difficulty: quiz.difficulty,
      score,
      totalQuestions,
      percentage: totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0,
      timeSpentSeconds,
      completedAt: nowIso,
    };
    setLocalQuizAttempts((prev) => [attempt, ...prev].slice(0, 40));

    // Update weak-chapter mastery stats offline
    setChapterStats((prev) => {
      const map = new Map(prev.map((item) => [item.key, { ...item }]));
      for (const q of quiz.questions) {
        const chapterName = (q.topic || quiz.chapterSummary || quiz.subject).trim();
        const key = `${quiz.boardId}|${quiz.classLevel}|${quiz.subject}|${chapterName.toLowerCase()}`;
        const existing = map.get(key) ?? {
          key,
          boardId: quiz.boardId,
          classLevel: quiz.classLevel,
          subject: quiz.subject,
          chapter: chapterName,
          attempted: 0,
          correct: 0,
          lastAttemptAt: nowIso,
        };
        existing.attempted += 1;
        if (answers[q.number] === q.correctIndex) {
          existing.correct += 1;
        }
        existing.lastAttemptAt = nowIso;
        map.set(key, existing);
      }
      return Array.from(map.values());
    });

    if (!authReady || !user) return;
    void ensureUserProfile(user, config.boardId, config.classLevel)
      .then(() => saveUserQuizAttempt(user.uid, quiz, score, totalQuestions))
      .then((saved) => {
        setQuizAttempts((prev) => [saved, ...prev].slice(0, 25));
      })
      .catch(() => {
        setSyncNotice('Could not save quiz score to the cloud right now.');
      });
  };

  const handleQuizChange = (quiz: QuizSet | null) => {
    setActiveQuiz(quiz);
    if (quiz && !quiz.isSample) {
      setSavedQuizzes((prev) => [quiz, ...prev.filter((q) => q.id !== quiz.id)].slice(0, 15));
    }
  };

  const isViewingMobilePaper =
    activeTab === 'paper' && mobileView === 'paper' && Boolean(activePaper);

  return (
    <div className="liquid-mesh-bg relative min-h-screen overflow-x-clip text-slate-900 dark:text-slate-100">
      {/* Ambient floating mesh orbs behind glass */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="mesh-orb-a absolute -top-24 -left-24 h-[440px] w-[440px] rounded-full bg-sky-300/45 blur-[96px] dark:bg-sky-500/22" />
        <div className="mesh-orb-b absolute top-1/4 -right-24 h-[480px] w-[480px] rounded-full bg-indigo-300/40 blur-[110px] dark:bg-indigo-500/24" />
        <div className="mesh-orb-a absolute -bottom-24 left-1/3 h-[400px] w-[400px] rounded-full bg-teal-200/40 blur-[96px] dark:bg-teal-400/14" />
        <div className="mesh-orb-b absolute bottom-10 -left-16 hidden h-[340px] w-[340px] rounded-full bg-fuchsia-400/15 blur-[110px] dark:block" />
      </div>

      {/* Unified Floating iOS 27 Liquid Glass Top Navigation Capsule */}
      <header className="no-print sticky top-0 z-30 flex justify-center px-3 pt-3 sm:px-5 lg:pt-4">
        <div className="glass-liquid-dock flex h-[58px] w-full max-w-[1040px] items-center justify-between gap-2 rounded-full px-2.5 sm:px-3.5 lg:w-auto lg:min-w-[920px] lg:gap-3.5">
          {/* Left: App Brand / Mobile Back */}
          <div className="flex min-w-0 items-center gap-2.5 pl-0.5">
            {isViewingMobilePaper && activePaper ? (
              <button
                type="button"
                onClick={() => setMobileView('builder')}
                aria-label="Back to paper builder"
                className="aqua-tap flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/75 text-slate-800 shadow-sm hover:bg-white dark:bg-white/10 dark:text-white dark:hover:bg-white/15 lg:hidden"
              >
                <ArrowLeft className="h-[18px] w-[18px]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('paper');
                  setMobileView('builder');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-label="Pariksha Studio home"
                className="aqua-tap flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 text-white shadow-[0_8px_20px_-4px_rgba(37,99,235,0.58),inset_0_1px_0_rgba(255,255,255,0.45)]"
              >
                <BookOpenText className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}

            <h1 className="truncate whitespace-nowrap text-[15.5px] font-bold tracking-tight text-slate-950 dark:text-white">
              {isViewingMobilePaper && activePaper ? (
                <span className="lg:hidden">
                  Class {activePaper.classLevel} · {activePaper.subject}
                </span>
              ) : null}
              <span className={isViewingMobilePaper && activePaper ? 'hidden lg:inline' : ''}>
                Pariksha Studio
              </span>
            </h1>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-slate-900/[0.08] dark:bg-white/[0.12] lg:block"
          />

          {/* Center: Desktop Liquid Pill Navigation Bar */}
          <PillNavBar
            activeTab={activeTab}
            onChange={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            variant="desktop"
          />

          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-slate-900/[0.08] dark:bg-white/[0.12] lg:block"
          />

          {/* Right: Control Center Theme Toggle + Saved + Account Avatar Badge */}
          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle theme={theme} onToggle={toggleTheme} compact />

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              aria-label={`Saved papers (${savedPapers.length})`}
              className="aqua-tap inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/70 bg-white/65 px-2.5 text-[12.5px] font-semibold text-slate-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] hover:bg-white dark:border-white/15 dark:bg-white/[0.08] dark:text-slate-100 dark:shadow-none dark:hover:bg-white/[0.14] sm:px-3"
            >
              <History className="h-4 w-4 text-blue-600 dark:text-sky-400" aria-hidden="true" />
              <span className="hidden sm:inline">Saved</span>
              {savedPapers.length > 0 && (
                <span className="text-[12px] font-bold text-blue-700 tabular-nums dark:text-sky-300">
                  {savedPapers.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setAccountOpen(true);
              }}
              aria-label={
                user ? `Account (${user.displayName || user.email})` : 'Open sign in and settings'
              }
              data-testid="account-trigger"
              className="aqua-tap flex h-[38px] w-[38px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/80 bg-gradient-to-br from-blue-500 to-indigo-600 text-[13px] font-bold text-white shadow-[0_8px_18px_-4px_rgba(37,99,235,0.52),inset_0_1px_0_rgba(255,255,255,0.4)] dark:border-white/25"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : user ? (
                (user.displayName || user.email || 'U').charAt(0).toUpperCase()
              ) : (
                <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Shell */}
      <main className="relative z-10 mx-auto max-w-7xl px-3 pt-3.5 pb-32 sm:px-5 lg:pt-5 lg:pb-12">
        {syncNotice && (
          <div
            role="status"
            className="no-print mx-auto mb-3 flex max-w-2xl items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/85 px-4 py-2.5 text-[12.5px] font-medium text-amber-900 backdrop-blur-md dark:border-amber-400/25 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <span>{syncNotice}</span>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              className="shrink-0 font-semibold text-amber-800 hover:underline dark:text-amber-300"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'paper' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[415px_minmax(0,1fr)] lg:items-start lg:gap-7 xl:grid-cols-[435px_minmax(0,1fr)]">
            {/* Left Column: Step-by-Step Builder */}
            <div
              className={`no-print lg:sticky lg:top-[84px] ${
                isViewingMobilePaper ? 'hidden lg:block' : 'block'
              }`}
            >
              <BuilderPanel
                config={config}
                isGenerating={isGenerating}
                loadingPhase={LOADING_PHASES[loadingPhaseIndex]}
                streamProgress={streamProgress}
                errorMessage={errorMessage}
                hasActivePaper={Boolean(activePaper)}
                onBoardChange={handleBoardChange}
                onClassChange={handleClassChange}
                onSubjectChange={handleSubjectChange}
                onBookChange={handleBookChange}
                onToggleChapter={handleToggleChapter}
                onSelectAllChapters={handleSelectAllChapters}
                onClearChapters={handleClearChapters}
                onCustomTopicChange={(customTopic) =>
                  setConfig((prev) => ({ ...prev, customTopic }))
                }
                onLanguageChange={(language: PaperLanguage) =>
                  setConfig((prev) => ({ ...prev, language }))
                }
                onDifficultyChange={(difficulty: DifficultyLevel) =>
                  setConfig((prev) => ({ ...prev, difficulty }))
                }
                onTotalMarksChange={(totalMarks: TotalMarksOption) =>
                  setConfig((prev) => ({ ...prev, totalMarks }))
                }
                onCustomBlueprintChange={handleCustomBlueprintChange}
                onSchoolHeaderChange={handleSchoolHeaderChange}
                onGenerate={handleGenerate}
                onPreviewSample={handlePreviewSample}
                onOpenBookPdf={() => setActiveTab('pdf')}
              />
            </div>

            {/* Right Column: Live Blueprint Preview or Printable Exam Sheet */}
            <div
              ref={outputRef}
              className={`print-only-full scroll-mt-[88px] ${
                isViewingMobilePaper ? 'block' : 'hidden lg:block'
              }`}
            >
              {activePaper ? (
                <div>
                  <ExamPaperSheet
                    paper={activePaper}
                    showAnswerKey={showAnswerKey}
                    isDownloadingPdf={downloadingMode !== null}
                    downloadingMode={downloadingMode}
                    pdfDownloadedMode={pdfDownloadedMode}
                    pdfError={pdfError}
                    generatedInMs={lastGeneratedMs}
                    regeneratingKey={regeneratingKey}
                    onDownloadPdf={handleDownloadPdf}
                    onEditQuestion={handleEditQuestion}
                    onRegenerateQuestion={handleRegenerateQuestion}
                  />
                  <FloatingActionBar
                    showAnswerKey={showAnswerKey}
                    copied={copied}
                    isDownloadingPdf={downloadingMode !== null}
                    pdfDownloaded={pdfDownloadedMode !== null}
                    onToggleAnswerKey={() => {
                      setShowAnswerKey((prev) => {
                        const next = !prev;
                        if (activePaper) {
                          prefetchPaperPdf(activePaper, next ? 'combined' : 'student');
                        }
                        return next;
                      });
                      setPdfDownloadedMode(null);
                      setPdfError(null);
                    }}
                    onCopy={handleCopyPaper}
                    onPrint={handlePrint}
                    onDownloadPdf={handleDownloadPdf}
                  />
                </div>
              ) : (
                <BlueprintPreview
                  config={config}
                  isGenerating={isGenerating}
                  loadingPhase={LOADING_PHASES[loadingPhaseIndex]}
                  streamProgress={streamProgress}
                  onPreviewSample={handlePreviewSample}
                />
              )}
            </div>
          </div>
        )}

        {activeTab === 'quiz' && (
          <QuizView
            config={config}
            quiz={activeQuiz}
            savedQuizzes={savedQuizzes}
            onQuizChange={handleQuizChange}
            onSelectSavedQuiz={(sq) => setActiveQuiz(sq)}
            onQuizComplete={handleQuizComplete}
            onOpenPaperTab={() => {
              setActiveTab('paper');
              setMobileView('builder');
            }}
          />
        )}

        {activeTab === 'pdf' && (
          <BookPdfView
            config={config}
            onBoardChange={handleBoardChange}
            onClassChange={handleClassChange}
            onSubjectChange={handleSubjectChange}
            onBookChange={handleBookChange}
            onUseEntireBook={() => {
              handleSelectAllChapters();
              setActiveTab('paper');
              setMobileView('builder');
            }}
            onPracticeChapterQuiz={(chapter) => {
              setConfig((prev) => ({
                ...prev,
                selectedChapters: [chapter],
                chapter,
              }));
              setActiveQuiz(null);
              setActiveTab('quiz');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'assistant' && (
          <AiAssistantView
            config={config}
            messages={assistantMessages}
            onMessagesChange={setAssistantMessages}
            onOpenPaperTab={() => {
              setActiveTab('paper');
              setMobileView('builder');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenQuizTab={() => {
              setActiveTab('quiz');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      {/* Mobile Floating Pill-Shaped Bottom Navigation Bar */}
      {!isViewingMobilePaper && (
        <PillNavBar
          activeTab={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          variant="mobile"
        />
      )}

      <HistorySheet
        open={historyOpen}
        user={user}
        authBusy={authBusy}
        papers={savedPapers}
        quizAttempts={quizAttempts}
        localQuizAttempts={localQuizAttempts}
        savedQuizzes={savedQuizzes}
        chapterStats={chapterStats}
        offlineNotesCount={offlineNotesCount}
        onClose={() => setHistoryOpen(false)}
        onSelect={(paper) => {
          setActivePaper(paper);
          setLastGeneratedMs(null);
          setShowAnswerKey(false);
          setCopied(false);
          setPdfError(null);
          setPdfDownloadedMode(null);
          setActiveTab('paper');
          setMobileView('paper');
        }}
        onDelete={handleDeleteSaved}
        onOpenSavedQuiz={(sq) => {
          setActiveQuiz(sq);
          setActiveTab('quiz');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onDeleteSavedQuiz={(id) => {
          setSavedQuizzes((prev) => prev.filter((q) => q.id !== id));
        }}
        onPracticeChapter={(stat) => {
          setConfig((prev) => ({
            ...prev,
            boardId: stat.boardId,
            classLevel: stat.classLevel,
            subject: stat.subject,
            selectedChapters: [stat.chapter],
            chapter: stat.chapter,
          }));
          setActiveQuiz(null);
          setActiveTab('quiz');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSignIn={() => {
          setHistoryOpen(false);
          setAuthError(null);
          setAccountOpen(true);
        }}
        onSignOut={handleSignOut}
      />

      <AccountSheet
        open={accountOpen}
        user={user}
        authBusy={authBusy}
        authError={authError}
        theme={theme}
        config={config}
        savedCount={savedPapers.length}
        quizCount={Math.max(quizAttempts.length, localQuizAttempts.length)}
        onClose={() => setAccountOpen(false)}
        onToggleTheme={toggleTheme}
        onGoogleSignIn={handleSignIn}
        onEmailAuth={handleEmailAuth}
        onSignOut={handleSignOut}
        onOpenLibrary={() => setHistoryOpen(true)}
      />
    </div>
  );
}
