import {
  ALL_CHAPTERS_OPTION,
  BOOKS_BY_CLASS,
  NCERT_CHAPTERS,
  SUBJECT_CODES,
  SUBJECTS_BY_CLASS,
} from '../data/syllabus.ts';
import { getBoardSpecificBooks } from '../data/boardSyllabi.ts';
import { getBoardById, INDIAN_BOARDS } from '../data/boards.ts';
import type {
  BlueprintSection,
  BookOption,
  ChapterMasteryStat,
  ClassLevel,
  CustomBlueprintConfig,
  CustomSectionSpec,
  DifficultyLevel,
  PaperBlueprint,
  PaperConfig,
  PaperLanguage,
  PresetTotalMarks,
  QuestionPaper,
  QuizCountOption,
  SubjectName,
  TotalMarksOption,
} from '../types/paper.ts';

export const TOTAL_MARKS_OPTIONS: PresetTotalMarks[] = [20, 40, 80];
export const QUIZ_COUNT_OPTIONS: QuizCountOption[] = [5, 10, 15, 20];
export const LANGUAGE_OPTIONS: PaperLanguage[] = ['English', 'Hindi', 'Bilingual'];
export const DIFFICULTY_OPTIONS: DifficultyLevel[] = ['Easy', 'Medium', 'Hard'];
export const ALL_BOOKS_ID = 'all';
export const NCERT_PDF_PORTAL_URL = 'https://ncert.nic.in/textbook.php';

const SECTION_META: Record<
  'A' | 'B' | 'C' | 'D',
  {
    title: string;
    hindiTitle: string;
    questionType: BlueprintSection['questionType'];
    description: string;
  }
> = {
  A: {
    title: 'Section A — MCQs',
    hindiTitle: 'खंड अ — बहुविकल्पीय प्रश्न',
    questionType: 'MCQ',
    description: 'Objective recall & assertion concepts',
  },
  B: {
    title: 'Section B — Short Answers',
    hindiTitle: 'खंड ब — लघु उत्तरीय प्रश्न',
    questionType: 'Short Answer',
    description: 'Concise definitions, points & numericals',
  },
  C: {
    title: 'Section C — Long Answers',
    hindiTitle: 'खंड स — दीर्घ उत्तरीय प्रश्न',
    questionType: 'Long Answer',
    description: 'Structured derivations & analytical answers',
  },
  D: {
    title: 'Section D — Case-Based',
    hindiTitle: 'खंड द — केस-आधारित प्रश्न',
    questionType: 'Case-Based',
    description: 'Source passages with sub-questions',
  },
};

export function createDefaultCustomBlueprint(baseMarks: TotalMarksOption = 40): CustomBlueprintConfig {
  const preset: PresetTotalMarks =
    baseMarks === 20 || baseMarks === 80 ? baseMarks : 40;
  const bp = getBlueprint(preset);
  return {
    enabled: false,
    timeAllowedMinutes: bp.timeAllowedMinutes,
    sections: bp.sections.map((s) => ({
      code: s.code,
      enabled: s.count > 0,
      count: s.count,
      marksPerQuestion: s.marksPerQuestion,
    })),
  };
}

export function formatMinutesAsDuration(minutes: number): { en: string; hi: string } {
  const clamped = Math.max(15, Math.min(300, Math.round(minutes || 60)));
  const hrs = Math.floor(clamped / 60);
  const mins = clamped % 60;
  if (hrs === 0) {
    return { en: `${mins} Min`, hi: `${mins} मिनट` };
  }
  if (mins === 0) {
    return {
      en: `${hrs} ${hrs === 1 ? 'Hr' : 'Hrs'}`,
      hi: `${hrs} ${hrs === 1 ? 'घंटा' : 'घंटे'}`,
    };
  }
  return {
    en: `${hrs} Hr ${mins} Min`,
    hi: `${hrs} घंटा ${mins} मिनट`,
  };
}

export function getSubjectsForClass(classLevel: ClassLevel): SubjectName[] {
  return SUBJECTS_BY_CLASS[classLevel] ?? SUBJECTS_BY_CLASS['10'];
}

export function getSubjectCode(classLevel: ClassLevel, subject: SubjectName): string {
  return SUBJECT_CODES[classLevel]?.[subject] ?? '000';
}

export function hasBoardSpecificSyllabus(
  boardId: string | undefined,
  classLevel: ClassLevel,
  subject: SubjectName
): boolean {
  return Boolean(getBoardSpecificBooks(boardId, classLevel, subject));
}

export function getBooksForSelection(
  classLevel: ClassLevel,
  subject: SubjectName,
  boardId?: string
): BookOption[] {
  const boardBooks = getBoardSpecificBooks(boardId, classLevel, subject);
  if (boardBooks && boardBooks.length > 0) {
    return boardBooks;
  }
  return BOOKS_BY_CLASS[classLevel]?.[subject] ?? [];
}

/**
 * Returns default book id for a given class+subject+board.
 * Single-book subjects return that book's id; Sanskrit defaults to 'sharada'
 * (since schools prescribe either Sharada or Iravati); multi-part textbooks
 * like Ganita Manjari and Understanding Society default to 'all' (both parts).
 */
export function getDefaultBookForSelection(
  classLevel: ClassLevel,
  subject: SubjectName,
  boardId?: string
): string | undefined {
  const books = getBooksForSelection(classLevel, subject, boardId);
  if (books.length === 0) return undefined;
  if (books.length === 1) return books[0].id;
  if (subject === 'Sanskrit') return books[0].id;
  return ALL_BOOKS_ID;
}

export function getBookLabel(
  classLevel: ClassLevel,
  subject: SubjectName,
  bookId?: string,
  boardId?: string
): string | undefined {
  const books = getBooksForSelection(classLevel, subject, boardId);
  if (books.length === 0) return undefined;
  if (!bookId || bookId === ALL_BOOKS_ID) {
    if (books.length === 1) return books[0].label;
    const baseName = books[0].label.split('—')[0].trim();
    return `${baseName} (Part 1 & 2)`;
  }
  const found = books.find((b) => b.id === bookId);
  return found?.label ?? books[0]?.label;
}

export function getChaptersForSelection(
  classLevel: ClassLevel,
  subject: SubjectName,
  bookId?: string,
  boardId?: string
): string[] {
  const books = getBooksForSelection(classLevel, subject, boardId);
  if (books.length > 0) {
    if (bookId && bookId !== ALL_BOOKS_ID) {
      const selected = books.find((b) => b.id === bookId);
      if (selected) {
        return [ALL_CHAPTERS_OPTION, ...selected.chapters];
      }
    }
    return [ALL_CHAPTERS_OPTION, ...books.flatMap((b) => b.chapters)];
  }
  const chapters = NCERT_CHAPTERS[classLevel]?.[subject] ?? [];
  return [ALL_CHAPTERS_OPTION, ...chapters];
}

/**
 * Returns only the real chapter names (excluding the "All Chapters" sentinel option).
 */
export function getBookChapterList(
  classLevel: ClassLevel,
  subject: SubjectName,
  bookId?: string,
  boardId?: string
): string[] {
  return getChaptersForSelection(classLevel, subject, bookId, boardId).filter(
    (ch) => ch !== ALL_CHAPTERS_OPTION
  );
}

/**
 * Summarizes the selected chapters cleanly for display across the builder,
 * blueprint preview, exam header, and generated prompt.
 */
export function summarizeSelectedChapters(
  selectedChapters: string[] | undefined,
  allChapters: string[]
): string {
  const list = selectedChapters ?? [];
  if (list.length === 0 || (allChapters.length > 0 && list.length >= allChapters.length)) {
    return allChapters.length > 0
      ? `Entire Book (${allChapters.length} chapters)`
      : ALL_CHAPTERS_OPTION;
  }
  if (list.length === 1) {
    return list[0];
  }
  return `${list.length} of ${allChapters.length} chapters selected`;
}

export function toggleChapterSelection(current: string[], chapter: string): string[] {
  if (current.includes(chapter)) {
    return current.filter((item) => item !== chapter);
  }
  return [...current, chapter];
}

export function getDefaultSubjectForClass(classLevel: ClassLevel): SubjectName {
  return getSubjectsForClass(classLevel)[0];
}

export function buildCustomBlueprint(custom: CustomBlueprintConfig): PaperBlueprint {
  const rawSections: CustomSectionSpec[] = Array.isArray(custom.sections)
    ? custom.sections
    : [];
  const activeSections: BlueprintSection[] = rawSections
    .filter((s) => s.enabled && Number(s.count) > 0 && Number(s.marksPerQuestion) > 0)
    .map((s) => {
      const meta = SECTION_META[s.code];
      const count = Math.min(40, Math.max(1, Math.round(Number(s.count))));
      const marksPerQuestion = Math.min(20, Math.max(1, Math.round(Number(s.marksPerQuestion))));
      return {
        code: s.code,
        title: meta.title,
        hindiTitle: meta.hindiTitle,
        questionType: meta.questionType,
        count,
        marksPerQuestion,
        totalMarks: count * marksPerQuestion,
        description: meta.description,
      };
    });

  const totalMarks = activeSections.reduce((acc, s) => acc + s.totalMarks, 0);
  const totalQuestions = activeSections.reduce((acc, s) => acc + s.count, 0);
  const autoMinutes = Math.max(20, Math.min(240, Math.round(totalMarks * 2.25)));
  const minutes =
    Number.isFinite(custom.timeAllowedMinutes) && custom.timeAllowedMinutes >= 15
      ? Math.min(300, Math.round(custom.timeAllowedMinutes))
      : autoMinutes;
  const formatted = formatMinutesAsDuration(minutes);

  return {
    totalMarks,
    timeAllowed: formatted.en,
    timeAllowedHindi: formatted.hi,
    timeAllowedMinutes: minutes,
    totalQuestions,
    sections: activeSections,
  };
}

export function getEffectiveBlueprint(
  totalMarks: TotalMarksOption,
  customBlueprint?: CustomBlueprintConfig
): PaperBlueprint {
  if (customBlueprint?.enabled) {
    const built = buildCustomBlueprint(customBlueprint);
    if (built.sections.length > 0 && built.totalMarks > 0) {
      return built;
    }
  }
  return getBlueprint(totalMarks);
}

export function getBlueprint(totalMarks: TotalMarksOption): PaperBlueprint {
  if (totalMarks === 20) {
    const sections: PaperBlueprint['sections'] = [
      {
        code: 'A',
        title: 'Section A — MCQs',
        hindiTitle: 'खंड अ — बहुविकल्पीय प्रश्न',
        questionType: 'MCQ',
        count: 5,
        marksPerQuestion: 1,
        totalMarks: 5,
        description: 'Objective recall & assertion concepts',
      },
      {
        code: 'B',
        title: 'Section B — Short Answers',
        hindiTitle: 'खंड ब — लघु उत्तरीय प्रश्न',
        questionType: 'Short Answer',
        count: 3,
        marksPerQuestion: 2,
        totalMarks: 6,
        description: 'Concise definitions & formulas',
      },
      {
        code: 'C',
        title: 'Section C — Long Answer',
        hindiTitle: 'खंड स — दीर्घ उत्तरीय प्रश्न',
        questionType: 'Long Answer',
        count: 1,
        marksPerQuestion: 5,
        totalMarks: 5,
        description: 'In-depth derivation or reasoning',
      },
      {
        code: 'D',
        title: 'Section D — Case-Based',
        hindiTitle: 'खंड द — केस-आधारित प्रश्न',
        questionType: 'Case-Based',
        count: 1,
        marksPerQuestion: 4,
        totalMarks: 4,
        description: '1 passage with 4 sub-questions',
      },
    ];
    return {
      totalMarks: 20,
      timeAllowed: '45 Min',
      timeAllowedHindi: '45 मिनट',
      timeAllowedMinutes: 45,
      totalQuestions: 10,
      sections,
    };
  }

  if (totalMarks === 40) {
    const sections: PaperBlueprint['sections'] = [
      {
        code: 'A',
        title: 'Section A — MCQs',
        hindiTitle: 'खंड अ — बहुविकल्पीय प्रश्न',
        questionType: 'MCQ',
        count: 10,
        marksPerQuestion: 1,
        totalMarks: 10,
        description: 'Conceptual & numerical MCQs',
      },
      {
        code: 'B',
        title: 'Section B — Short Answers',
        hindiTitle: 'खंड ब — लघु उत्तरीय प्रश्न',
        questionType: 'Short Answer',
        count: 5,
        marksPerQuestion: 2,
        totalMarks: 10,
        description: '40–60 word focused responses',
      },
      {
        code: 'C',
        title: 'Section C — Long Answers',
        hindiTitle: 'खंड स — दीर्घ उत्तरीय प्रश्न',
        questionType: 'Long Answer',
        count: 3,
        marksPerQuestion: 4,
        totalMarks: 12,
        description: 'Step-by-step analysis with choice',
      },
      {
        code: 'D',
        title: 'Section D — Case-Based',
        hindiTitle: 'खंड द — केस-आधारित प्रश्न',
        questionType: 'Case-Based',
        count: 2,
        marksPerQuestion: 4,
        totalMarks: 8,
        description: '2 passages with 4 sub-parts each',
      },
    ];
    return {
      totalMarks: 40,
      timeAllowed: '1 Hr 30 Min',
      timeAllowedHindi: '1 घंटा 30 मिनट',
      timeAllowedMinutes: 90,
      totalQuestions: 20,
      sections,
    };
  }

  const sections: PaperBlueprint['sections'] = [
    {
      code: 'A',
      title: 'Section A — MCQs',
      hindiTitle: 'खंड अ — बहुविकल्पीय प्रश्न',
      questionType: 'MCQ',
      count: 20,
      marksPerQuestion: 1,
      totalMarks: 20,
      description: '16 MCQs + 4 Assertion-Reason style',
    },
    {
      code: 'B',
      title: 'Section B — Short Answers',
      hindiTitle: 'खंड ब — लघु उत्तरीय प्रश्न',
      questionType: 'Short Answer',
      count: 10,
      marksPerQuestion: 2,
      totalMarks: 20,
      description: 'Core syllabus explanations & problems',
    },
    {
      code: 'C',
      title: 'Section C — Long Answers',
      hindiTitle: 'खंड स — दीर्घ उत्तरीय प्रश्न',
      questionType: 'Long Answer',
      count: 6,
      marksPerQuestion: 5,
      totalMarks: 30,
      description: 'Analytical derivations & essays',
    },
    {
      code: 'D',
      title: 'Section D — Case-Based',
      hindiTitle: 'खंड द — केस-आधारित प्रश्न',
      questionType: 'Case-Based',
      count: 2,
      marksPerQuestion: 5,
      totalMarks: 10,
      description: '2 source passages with 5 marks each',
    },
  ];
  return {
    totalMarks: 80,
    timeAllowed: '3 Hrs',
    timeAllowedHindi: '3 घंटे',
    timeAllowedMinutes: 180,
    totalQuestions: 38,
    sections,
  };
}

export function recalculatePaperTotals(paper: QuestionPaper): QuestionPaper {
  let qNum = 1;
  let totalMarks = 0;
  const sections = paper.sections.map((section) => {
    let secMarks = 0;
    const questions = section.questions.map((q) => {
      const m = Math.max(1, Number(q.marks) || 1);
      secMarks += m;
      const updated = { ...q, number: qNum, marks: m };
      qNum += 1;
      return updated;
    });
    totalMarks += secMarks;
    return {
      ...section,
      marksSummary: `${secMarks} Marks`,
      questions,
    };
  });
  return {
    ...paper,
    maxMarks: totalMarks,
    sections,
  };
}

export function computeWeakChapters(
  stats: ChapterMasteryStat[],
  limit = 6
): Array<ChapterMasteryStat & { accuracy: number }> {
  return stats
    .filter((s) => s.attempted > 0)
    .map((s) => ({
      ...s,
      accuracy: Math.round((s.correct / s.attempted) * 100),
    }))
    .sort((a, b) => {
      if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
      return b.attempted - a.attempted;
    })
    .slice(0, limit);
}

export function parseTimeAllowedToMinutes(timeAllowed: string | undefined): number {
  if (!timeAllowed) return 45;
  const text = timeAllowed.toLowerCase();
  let total = 0;
  const hrMatch = text.match(/(\d+)\s*(?:hr|hrs|hour|hours|घंटा|घंटे)/);
  const minMatch = text.match(/(\d+)\s*(?:min|mins|minute|minutes|मिनट)/);
  if (hrMatch) total += Number(hrMatch[1]) * 60;
  if (minMatch) total += Number(minMatch[1]);
  if (total > 0) return Math.min(300, Math.max(5, total));
  const plain = Number(text.replace(/[^0-9]/g, ''));
  if (plain > 0 && plain <= 300) return plain;
  return 45;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validatePaperConfig(config: Partial<PaperConfig>): ValidationResult {
  if (config.boardId && !INDIAN_BOARDS.some((b) => b.id === config.boardId)) {
    return { valid: false, error: 'Please select a valid Indian education board.' };
  }

  if (!config.classLevel || !['9', '10', '11', '12'].includes(config.classLevel)) {
    return { valid: false, error: 'Please select a valid class (9, 10, 11, or 12).' };
  }

  const validSubjects = getSubjectsForClass(config.classLevel);
  if (!config.subject || !validSubjects.includes(config.subject)) {
    return {
      valid: false,
      error: `Selected subject is not available for Class ${config.classLevel}.`,
    };
  }

  if (config.book && config.book !== ALL_BOOKS_ID) {
    const validBooks = getBooksForSelection(config.classLevel, config.subject, config.boardId);
    if (validBooks.length > 0 && !validBooks.some((b) => b.id === config.book)) {
      return {
        valid: false,
        error: `Selected book is not valid for Class ${config.classLevel} ${config.subject}.`,
      };
    }
  }

  if (config.selectedChapters && !Array.isArray(config.selectedChapters)) {
    return { valid: false, error: 'Selected chapters must be a valid list.' };
  }

  if ((config.selectedChapters?.length ?? 0) > 40) {
    return { valid: false, error: 'Too many chapters selected.' };
  }

  if (!config.language || !LANGUAGE_OPTIONS.includes(config.language)) {
    return { valid: false, error: 'Please choose English, Hindi, or Bilingual medium.' };
  }

  if (!config.difficulty || !DIFFICULTY_OPTIONS.includes(config.difficulty)) {
    return { valid: false, error: 'Please choose Easy, Medium, or Hard difficulty.' };
  }

  if (config.customBlueprint?.enabled) {
    const bp = buildCustomBlueprint(config.customBlueprint);
    if (bp.sections.length === 0) {
      return { valid: false, error: 'Enable at least one section in your custom blueprint.' };
    }
    if (bp.totalMarks < 5 || bp.totalMarks > 200) {
      return { valid: false, error: 'Custom total marks must be between 5 and 200.' };
    }
    if (bp.totalQuestions > 60) {
      return { valid: false, error: 'Custom paper cannot exceed 60 total questions.' };
    }
  } else if (!config.totalMarks || !TOTAL_MARKS_OPTIONS.includes(config.totalMarks as PresetTotalMarks)) {
    return { valid: false, error: 'Total marks must be 20, 40, or 80 (or enable Custom Blueprint).' };
  }

  if ((config.customTopic ?? '').length > 160) {
    return { valid: false, error: 'Custom topic must be 160 characters or fewer.' };
  }

  return { valid: true };
}

export function formatPaperAsPlainText(paper: QuestionPaper, includeAnswerKey: boolean): string {
  const lines: string[] = [];
  const board = paper.boardName || (paper.boardId ? getBoardById(paper.boardId).shortName : undefined);
  const sh = paper.schoolHeader;
  if (sh?.schoolName?.trim()) {
    lines.push(sh.schoolName.trim().toUpperCase());
  }
  if (sh?.examTitle?.trim()) {
    lines.push(sh.examTitle.trim());
  }
  lines.push(paper.paperTitle.toUpperCase());
  lines.push(`${paper.boardSubtitle}`);
  const headerExtras: string[] = [];
  if (sh?.examDate?.trim()) headerExtras.push(`Date: ${sh.examDate.trim()}`);
  if (sh?.includeSetCode) headerExtras.push(`Set: ${sh.setCode?.trim() || 'A'}`);
  if (sh?.includeRollNo) headerExtras.push('Roll No.: ____________');
  if (sh?.includeName) headerExtras.push('Name: ________________________');
  if (headerExtras.length > 0) {
    lines.push(headerExtras.join(' | '));
  }
  lines.push(
    `${board ? `Board: ${board} | ` : ''}Class: ${paper.classLevel} | Subject: ${paper.subject} (${paper.subjectCode}) | Difficulty: ${paper.difficulty}`
  );
  if (paper.bookLabel) {
    lines.push(`Textbook: ${paper.bookLabel}`);
  }
  lines.push(`Time Allowed: ${paper.timeAllowed} | Maximum Marks: ${paper.maxMarks}`);
  if (paper.selectedChapters && paper.selectedChapters.length > 1) {
    lines.push(`Chapters Covered (${paper.selectedChapters.length}): ${paper.selectedChapters.join('; ')}`);
  } else if (paper.chapter && paper.chapter !== ALL_CHAPTERS_OPTION) {
    lines.push(`Chapter: ${paper.chapter}`);
  }
  const topicText = (paper.customTopic ?? '').trim();
  if (topicText) {
    lines.push(`Focus Topic: ${topicText}`);
  }
  lines.push('');
  lines.push(paper.language === 'Hindi' ? 'सामान्य निर्देश:' : 'General Instructions:');
  paper.generalInstructions.forEach((inst, idx) => {
    lines.push(`${idx + 1}. ${inst}`);
  });
  lines.push('');

  const isBilingual = paper.language === 'Bilingual';

  for (const section of paper.sections) {
    lines.push('────────────────────────────────────────');
    lines.push(`${section.title} [${section.marksSummary}]`);
    if (section.instruction) {
      lines.push(section.instruction);
    }
    lines.push('');

    for (const q of section.questions) {
      if (q.passage) {
        lines.push(`Passage for Q${q.number}:`);
        lines.push(q.passage);
        if (isBilingual && q.passageHi) {
          lines.push(`अनुच्छेद: ${q.passageHi}`);
        }
      }
      lines.push(`Q${q.number}. ${q.question} [${q.marks} ${q.marks === 1 ? 'Mark' : 'Marks'}]`);
      if (isBilingual && q.questionHi) {
        lines.push(`    [हिं] ${q.questionHi}`);
      }
      if (q.options && q.options.length > 0) {
        q.options.forEach((opt, i) => {
          const hiOpt = isBilingual && q.optionsHi?.[i] ? `  |  ${q.optionsHi[i]}` : '';
          lines.push(`   ${opt}${hiOpt}`);
        });
      }
      if (q.subQuestions && q.subQuestions.length > 0) {
        q.subQuestions.forEach((sub) => {
          lines.push(`   ${sub.label} ${sub.text} [${sub.marks}]`);
          if (isBilingual && sub.textHi) {
            lines.push(`      [हिं] ${sub.textHi}`);
          }
        });
      }
      if (q.internalChoice) {
        lines.push(`   OR`);
        lines.push(`   ${q.internalChoice}`);
        if (isBilingual && q.internalChoiceHi) {
          lines.push(`   अथवा: ${q.internalChoiceHi}`);
        }
      }
      if (includeAnswerKey) {
        lines.push(`   Answer: ${q.answer}`);
        if (isBilingual && q.answerHi) {
          lines.push(`   उत्तर: ${q.answerHi}`);
        }
        if (q.subQuestions && q.subQuestions.length > 0) {
          q.subQuestions.forEach((sub) => {
            lines.push(`   ${sub.label} Key: ${sub.answer}`);
          });
        }
        if (q.markingPoints && q.markingPoints.length > 0) {
          lines.push(`   Marking Scheme: ${q.markingPoints.join(' | ')}`);
        }
      }
      lines.push('');
    }
  }

  return lines.join('\n').trim();
}
