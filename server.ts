import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { DEFAULT_BOARD_ID, getBoardById } from './src/data/boards.ts';
import {
  QUIZ_COUNT_OPTIONS,
  getBlueprint,
  getBookChapterList,
  getBookLabel,
  getEffectiveBlueprint,
  getSubjectCode,
  summarizeSelectedChapters,
  validatePaperConfig,
} from './src/utils/paperLogic.ts';
import crypto from 'crypto';
import type {
  AssistantMessage,
  AssistantMode,
  AssistantSource,
  ChapterNotes,
  ClassLevel,
  PaperConfig,
  PaperSection,
  PdfExportMode,
  QuestionItem,
  QuestionPaper,
  QuizCountOption,
  QuizSet,
  SchoolHeaderConfig,
  SubjectName,
} from './src/types/paper.ts';
import PDFDocument from 'pdfkit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LATIN_REG = '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf';
const LATIN_BOLD = '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf';
const DEVA_REG = '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf';
const DEVA_BOLD = '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf';
const HAS_DEVANAGARI_REGEX = /[\u0900-\u097F]/;

// Preload font files into RAM once at startup to avoid disk I/O and re-reads per PDF request
function loadFontBuffer(filePath: string): Buffer | null {
  try {
    return fs.existsSync(filePath) ? fs.readFileSync(filePath) : null;
  } catch {
    return null;
  }
}

const FONT_BUFFERS = {
  latinReg: loadFontBuffer(LATIN_REG),
  latinBold: loadFontBuffer(LATIN_BOLD),
  devaReg: loadFontBuffer(DEVA_REG),
  devaBold: loadFontBuffer(DEVA_BOLD),
};

interface CachedPdfEntry {
  buffer: Buffer;
  filename: string;
}

class LruPdfCache {
  private readonly store = new Map<string, CachedPdfEntry>();
  private readonly maxEntries: number;

  constructor(maxEntries: number) {
    this.maxEntries = maxEntries;
  }

  get(key: string): CachedPdfEntry | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    this.store.delete(key);
    this.store.set(key, entry);
    return entry;
  }

  set(key: string, entry: CachedPdfEntry): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, entry);
  }
}

const bookPdfCache = new LruPdfCache(40);
const paperPdfCache = new LruPdfCache(30);
const inFlightPdfBuilds = new Map<string, Promise<Buffer>>();

function pdfDocToBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer | Uint8Array) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}

async function getOrBuildPdfBuffer(
  cache: LruPdfCache,
  cacheKey: string,
  filename: string,
  factory: () => PDFKit.PDFDocument
): Promise<{ buffer: Buffer; filename: string; cacheHit: boolean; elapsedMs: number }> {
  const t0 = Date.now();
  const cached = cache.get(cacheKey);
  if (cached) {
    return { buffer: cached.buffer, filename: cached.filename, cacheHit: true, elapsedMs: Date.now() - t0 };
  }

  let pending = inFlightPdfBuilds.get(cacheKey);
  if (!pending) {
    pending = pdfDocToBuffer(factory())
      .then((buffer) => {
        cache.set(cacheKey, { buffer, filename });
        return buffer;
      })
      .finally(() => {
        inFlightPdfBuilds.delete(cacheKey);
      });
    inFlightPdfBuilds.set(cacheKey, pending);
  }

  const buffer = await pending;
  return { buffer, filename, cacheHit: false, elapsedMs: Date.now() - t0 };
}

function paperHasDevanagari(paper: QuestionPaper, includeAnswerKey: boolean): boolean {
  if (paper.language === 'Hindi' || paper.language === 'Bilingual') return true;
  if (
    HAS_DEVANAGARI_REGEX.test(paper.paperTitle || '') ||
    HAS_DEVANAGARI_REGEX.test(paper.boardSubtitle || '') ||
    HAS_DEVANAGARI_REGEX.test(paper.bookLabel || '') ||
    HAS_DEVANAGARI_REGEX.test(paper.chapter || '') ||
    HAS_DEVANAGARI_REGEX.test(paper.schoolHeader?.schoolName || '') ||
    HAS_DEVANAGARI_REGEX.test(paper.schoolHeader?.examTitle || '')
  ) {
    return true;
  }
  for (const inst of paper.generalInstructions || []) {
    if (HAS_DEVANAGARI_REGEX.test(inst)) return true;
  }
  for (const sec of paper.sections || []) {
    if (HAS_DEVANAGARI_REGEX.test(sec.title || '') || HAS_DEVANAGARI_REGEX.test(sec.instruction || '')) {
      return true;
    }
    for (const q of sec.questions || []) {
      if (
        HAS_DEVANAGARI_REGEX.test(q.question || '') ||
        HAS_DEVANAGARI_REGEX.test(q.questionHi || '') ||
        HAS_DEVANAGARI_REGEX.test(q.passage || '') ||
        HAS_DEVANAGARI_REGEX.test(q.passageHi || '') ||
        HAS_DEVANAGARI_REGEX.test(q.internalChoice || '') ||
        HAS_DEVANAGARI_REGEX.test(q.internalChoiceHi || '') ||
        (includeAnswerKey && (HAS_DEVANAGARI_REGEX.test(q.answer || '') || HAS_DEVANAGARI_REGEX.test(q.answerHi || '')))
      ) {
        return true;
      }
      for (const opt of [...(q.options || []), ...(q.optionsHi || [])]) {
        if (HAS_DEVANAGARI_REGEX.test(String(opt))) return true;
      }
      for (const sub of q.subQuestions || []) {
        if (
          HAS_DEVANAGARI_REGEX.test(sub.text || '') ||
          HAS_DEVANAGARI_REGEX.test(sub.textHi || '') ||
          (includeAnswerKey && (HAS_DEVANAGARI_REGEX.test(sub.answer || '') || HAS_DEVANAGARI_REGEX.test(sub.answerHi || '')))
        ) {
          return true;
        }
      }
      if (includeAnswerKey) {
        for (const pt of q.markingPoints || []) {
          if (HAS_DEVANAGARI_REGEX.test(pt)) return true;
        }
      }
    }
  }
  return false;
}

interface BookPdfRequest {
  boardId: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  book?: string;
  chapter?: string;
}

function getSafePdfFilename(req: BookPdfRequest): string {
  const board = getBoardById(req.boardId);
  const raw = `${board.id}-class-${req.classLevel}-${req.subject}-${req.book || 'full-book'}`;
  return `${raw.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-')}.pdf`;
}

function registerPdfFonts(doc: PDFKit.PDFDocument, needsDevanagari: boolean) {
  const hasLatin = Boolean(FONT_BUFFERS.latinReg && FONT_BUFFERS.latinBold);
  const hasDeva =
    needsDevanagari && Boolean(FONT_BUFFERS.devaReg && FONT_BUFFERS.devaBold);

  if (hasLatin) {
    doc.registerFont('Latin', FONT_BUFFERS.latinReg!);
    doc.registerFont('LatinBold', FONT_BUFFERS.latinBold!);
  }
  if (hasDeva) {
    doc.registerFont('Deva', FONT_BUFFERS.devaReg!);
    doc.registerFont('DevaBold', FONT_BUFFERS.devaBold!);
  }

  return {
    pick: (text: string, bold = false) => {
      if (hasDeva && HAS_DEVANAGARI_REGEX.test(text)) {
        return bold ? 'DevaBold' : 'Deva';
      }
      if (hasLatin) return bold ? 'LatinBold' : 'Latin';
      return bold ? 'Helvetica-Bold' : 'Helvetica';
    },
    latin: (bold = false) =>
      hasLatin ? (bold ? 'LatinBold' : 'Latin') : bold ? 'Helvetica-Bold' : 'Helvetica',
  };
}

function createBookPdfDocument(req: BookPdfRequest): PDFKit.PDFDocument {
  const board = getBoardById(req.boardId);
  const subjectCode = getSubjectCode(req.classLevel, req.subject);
  const bookLabel =
    getBookLabel(req.classLevel, req.subject, req.book, req.boardId) ??
    `Class ${req.classLevel} ${req.subject} Textbook`;
  const allChapters = getBookChapterList(req.classLevel, req.subject, req.book, req.boardId);
  const focusedChapters =
    req.chapter && allChapters.includes(req.chapter) ? [req.chapter] : allChapters;
  const bp40 = getBlueprint(40);
  const bp80 = getBlueprint(80);

  const needsDeva =
    HAS_DEVANAGARI_REGEX.test(bookLabel) ||
    HAS_DEVANAGARI_REGEX.test(board.name) ||
    focusedChapters.some((ch) => HAS_DEVANAGARI_REGEX.test(ch));

  const doc = new PDFDocument({
    size: 'A4',
    margin: 48,
    compress: false,
    bufferPages: true,
    info: {
      Title: `${board.shortName} Class ${req.classLevel} ${req.subject} — ${bookLabel}`,
      Author: 'Pariksha Studio',
      Subject: `${board.name} Syllabus & Chapter Book`,
    },
  });

  const fonts = registerPdfFonts(doc, needsDeva);
  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const contentWidth = pageWidth - 96;

  // Cover page
  doc.rect(0, 0, pageWidth, 210).fill('#1e40af');
  doc.rect(0, 198, pageWidth, 12).fill('#3b82f6');

  doc
    .fillColor('#dbeafe')
    .font(fonts.latin(true))
    .fontSize(10.5)
    .text('PARIKSHA STUDIO  ·  IN-APP BOOK & SYLLABUS EDITION', 48, 52, {
      characterSpacing: 1.1,
    });

  doc
    .fillColor('#ffffff')
    .font(fonts.pick(bookLabel, true))
    .fontSize(26)
    .text(bookLabel, 48, 86, { width: contentWidth });

  doc
    .fillColor('#eff6ff')
    .font(fonts.latin(false))
    .fontSize(13)
    .text(
      `Class ${req.classLevel}  ·  ${req.subject} (Code ${subjectCode})`,
      48,
      doc.y + 12,
      { width: contentWidth }
    );

  // Board Metadata Card
  const cardTop = 248;
  doc.roundedRect(48, cardTop, contentWidth, 124, 14).fillAndStroke('#f1f5f9', '#cbd5e1');

  doc
    .fillColor('#1d4ed8')
    .font(fonts.latin(true))
    .fontSize(9.5)
    .text('EDUCATION BOARD & SYLLABUS PATTERN', 68, cardTop + 20);

  doc
    .fillColor('#0f172a')
    .font(fonts.pick(board.name, true))
    .fontSize(15)
    .text(board.name, 68, cardTop + 38, { width: contentWidth - 40 });

  doc
    .fillColor('#334155')
    .font(fonts.latin(false))
    .fontSize(10.5)
    .text(board.patternNote, 68, doc.y + 8, {
      width: contentWidth - 40,
      lineGap: 3,
    });

  // Quick Stat Cards
  const statsY = 402;
  const statGap = 14;
  const statW = (contentWidth - statGap * 2) / 3;
  const stats = [
    { label: 'CHAPTERS INDEXED', value: `${focusedChapters.length}` },
    { label: 'REGION', value: board.region },
    { label: 'CURRICULUM BASE', value: board.usesNcertCore ? 'NCERT Aligned' : 'State Board' },
  ];

  stats.forEach((item, idx) => {
    const x = 48 + idx * (statW + statGap);
    doc.roundedRect(x, statsY, statW, 74, 12).fillAndStroke('#ffffff', '#e2e8f0');
    doc
      .fillColor('#64748b')
      .font(fonts.latin(true))
      .fontSize(8)
      .text(item.label, x + 16, statsY + 18, { width: statW - 32 });
    doc
      .fillColor('#0f172a')
      .font(fonts.latin(true))
      .fontSize(14)
      .text(item.value, x + 16, statsY + 36, { width: statW - 32 });
  });

  // Exam Blueprint Summary Table
  const bpTop = 508;
  doc
    .fillColor('#0f172a')
    .font(fonts.latin(true))
    .fontSize(13)
    .text('Exam Paper Blueprint Reference', 48, bpTop);

  let tableY = bpTop + 26;
  doc.roundedRect(48, tableY, contentWidth, 28, 6).fill('#e2e8f0');
  doc.fillColor('#0f172a').font(fonts.latin(true)).fontSize(9.5);
  doc.text('Section', 62, tableY + 9);
  doc.text('Format', 195, tableY + 9);
  doc.text('40 Marks Paper', 350, tableY + 9);
  doc.text('80 Marks Paper', 455, tableY + 9);
  tableY += 32;

  bp40.sections.forEach((sec, idx) => {
    const sec80 = bp80.sections[idx];
    if (idx % 2 === 1) {
      doc.rect(48, tableY - 4, contentWidth, 26).fill('#f8fafc');
    }
    doc.fillColor('#0f172a').font(fonts.latin(true)).fontSize(9.5);
    doc.text(`Section ${sec.code}`, 62, tableY + 3);
    doc.fillColor('#334155').font(fonts.latin(false)).fontSize(9.5);
    doc.text(sec.questionType, 195, tableY + 3);
    doc.text(`${sec.count} × ${sec.marksPerQuestion} = ${sec.totalMarks}M`, 350, tableY + 3);
    doc.text(`${sec80.count} × ${sec80.marksPerQuestion} = ${sec80.totalMarks}M`, 455, tableY + 3);
    tableY += 26;
  });

  doc
    .fillColor('#64748b')
    .font(fonts.latin(false))
    .fontSize(9.5)
    .text(
      'This in-app textbook guide compiles the complete indexed chapter syllabus, study checklist, and exam blueprint for quick reading, revision, and printing directly inside Pariksha Studio.',
      48,
      pageHeight - 108,
      { width: contentWidth, lineGap: 3, align: 'center' }
    );

  // Chapter Index & Study Guide Pages
  doc.addPage();
  doc
    .fillColor('#1d4ed8')
    .font(fonts.latin(true))
    .fontSize(9.5)
    .text(
      `${board.shortName.toUpperCase()}  ·  CLASS ${req.classLevel}  ·  ${req.subject.toUpperCase()}`,
      48,
      46
    );

  doc
    .fillColor('#0f172a')
    .font(fonts.pick(bookLabel, true))
    .fontSize(19)
    .text(
      focusedChapters.length === 1
        ? 'Focused Chapter Study Sheet'
        : 'Complete Textbook Chapter Index',
      48,
      64
    );

  doc
    .moveTo(48, 96)
    .lineTo(pageWidth - 48, 96)
    .strokeColor('#cbd5e1')
    .lineWidth(1)
    .stroke();

  let cursorY = 114;
  focusedChapters.forEach((chapterTitle, idx) => {
    const chapterNum = idx + 1;
    const estHeight = 68;
    if (cursorY + estHeight > pageHeight - 72) {
      doc.addPage();
      cursorY = 56;
    }

    doc.roundedRect(48, cursorY, contentWidth, 58, 10).fillAndStroke('#f8fafc', '#e2e8f0');
    doc.roundedRect(62, cursorY + 13, 30, 30, 8).fill('#dbeafe');
    doc
      .fillColor('#1d4ed8')
      .font(fonts.latin(true))
      .fontSize(11)
      .text(`${chapterNum}`, 62, cursorY + 22, { width: 30, align: 'center' });

    doc
      .fillColor('#0f172a')
      .font(fonts.pick(chapterTitle, true))
      .fontSize(11.5)
      .text(chapterTitle, 106, cursorY + 14, {
        width: contentWidth - 150,
        ellipsis: true,
        lineBreak: false,
      });

    doc
      .fillColor('#475569')
      .font(fonts.latin(false))
      .fontSize(9)
      .text(
        '[  ] Concepts read     [  ] Formulas / terms revised     [  ] Practice quiz done',
        106,
        cursorY + 34,
        { width: contentWidth - 124 }
      );

    cursorY += 68;
  });

  if (cursorY + 120 > pageHeight - 64) {
    doc.addPage();
    cursorY = 56;
  } else {
    cursorY += 12;
  }

  doc.roundedRect(48, cursorY, contentWidth, 98, 12).fillAndStroke('#eff6ff', '#bfdbfe');
  doc
    .fillColor('#1e40af')
    .font(fonts.latin(true))
    .fontSize(11)
    .text('Board Exam Preparation Checklist', 66, cursorY + 16);

  const tips = [
    `• Practice MCQs from every chapter to match ${board.shortName} objective weightage.`,
    '• Write short answers in crisp 2–3 key points and highlight formulas or definitions.',
    '• Use the Quiz tab to test each chapter and the Paper tab for full-book final mock exams.',
  ];
  let tipY = cursorY + 38;
  tips.forEach((tip) => {
    doc
      .fillColor('#1e293b')
      .font(fonts.latin(false))
      .fontSize(9.5)
      .text(tip, 66, tipY, { width: contentWidth - 36 });
    tipY += 17;
  });

  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc
      .fillColor('#94a3b8')
      .font(fonts.latin(false))
      .fontSize(8.5)
      .text(
        `Pariksha Studio  ·  ${board.shortName} Class ${req.classLevel} ${req.subject}  ·  Page ${i + 1} of ${range.count}`,
        48,
        pageHeight - 34,
        { width: contentWidth, align: 'center', lineBreak: false }
      );
  }

  return doc;
}

function getSafePaperPdfFilename(paper: QuestionPaper, exportMode: PdfExportMode): string {
  const safeSubject = String(paper.subject || 'exam')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const safeClass = String(paper.classLevel || '9').replace(/[^0-9]+/g, '') || '9';
  const safeMarks = Number(paper.maxMarks) || 40;
  const suffix =
    exportMode === 'answer-key'
      ? 'teacher-answer-key'
      : exportMode === 'combined'
        ? 'paper-and-key'
        : 'student-paper';
  return `exam-class-${safeClass}-${safeSubject}-${safeMarks}m-${suffix}.pdf`;
}

function createQuestionPaperPdfDocument(
  paper: QuestionPaper,
  exportMode: PdfExportMode
): PDFKit.PDFDocument {
  const isHindi = paper.language === 'Hindi';
  const isBilingual = paper.language === 'Bilingual';
  const includeQuestions = exportMode === 'student' || exportMode === 'combined';
  const includeAnswerKey = exportMode === 'answer-key' || exportMode === 'combined';
  const needsDeva = paperHasDevanagari(paper, includeAnswerKey);
  const sh = paper.schoolHeader;

  const doc = new PDFDocument({
    size: 'A4',
    margin: 40,
    compress: false,
    bufferPages: true,
    info: {
      Title:
        exportMode === 'answer-key'
          ? `Answer Key — ${paper.paperTitle || `Class ${paper.classLevel} ${paper.subject}`}`
          : paper.paperTitle || `Class ${paper.classLevel} ${paper.subject} Question Paper`,
      Author: sh?.schoolName?.trim() || 'Pariksha Studio',
      Subject: `${paper.boardSubtitle || 'Board Exam Paper'} (${paper.maxMarks} Marks)`,
    },
  });

  const fonts = registerPdfFonts(doc, needsDeva);
  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const marginX = 40;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 52;

  const ensureSpace = (needed: number) => {
    if (doc.y + needed > bottomLimit) {
      doc.addPage();
    }
  };

  // Helper to draw side-by-side bilingual text block
  const drawBilingualRow = (
    enText: string,
    hiText: string | undefined,
    x: number,
    width: number,
    fontSize: number,
    color = '#0f172a',
    bold = false
  ): number => {
    const startY = doc.y;
    if (!isBilingual || !hiText?.trim()) {
      doc
        .fillColor(color)
        .font(fonts.pick(enText, bold))
        .fontSize(fontSize)
        .text(enText, x, startY, { width, lineGap: 1.8 });
      return doc.y;
    }

    const colGap = 12;
    const colW = (width - colGap) / 2;
    doc
      .fillColor(color)
      .font(fonts.pick(enText, bold))
      .fontSize(fontSize - 0.5)
      .text(enText, x, startY, { width: colW, lineGap: 1.6 });
    const leftEnd = doc.y;

    doc
      .fillColor(color)
      .font(fonts.pick(hiText, bold))
      .fontSize(fontSize - 0.5)
      .text(hiText, x + colW + colGap, startY, { width: colW, lineGap: 1.6 });
    const rightEnd = doc.y;

    // Subtle vertical divider between English and Hindi columns
    const rowBottom = Math.max(leftEnd, rightEnd);
    doc
      .moveTo(x + colW + colGap / 2, startY)
      .lineTo(x + colW + colGap / 2, rowBottom)
      .strokeColor('#e2e8f0')
      .lineWidth(0.5)
      .stroke();

    doc.y = rowBottom;
    return rowBottom;
  };

  const title = paper.paperTitle || `Class ${paper.classLevel} ${paper.subject} Examination`;
  const sections = Array.isArray(paper.sections) ? paper.sections : [];

  // Shared School Header block
  const drawSchoolBanner = (badgeLabel?: string) => {
    doc.y = 36;
    if (badgeLabel) {
      doc
        .fillColor(exportMode === 'answer-key' ? '#065f46' : '#1d4ed8')
        .font(fonts.latin(true))
        .fontSize(8)
        .text(badgeLabel, marginX, doc.y, { width: contentWidth, align: 'center', characterSpacing: 0.8 });
      doc.y += 4;
    }
    if (sh?.schoolName?.trim()) {
      doc
        .fillColor('#0f172a')
        .font(fonts.pick(sh.schoolName.trim(), true))
        .fontSize(15)
        .text(sh.schoolName.trim().toUpperCase(), marginX, doc.y, { width: contentWidth, align: 'center' });
      doc.y += 2;
    }
    if (sh?.examTitle?.trim()) {
      doc
        .fillColor('#334155')
        .font(fonts.pick(sh.examTitle.trim(), true))
        .fontSize(10.5)
        .text(sh.examTitle.trim(), marginX, doc.y, { width: contentWidth, align: 'center' });
      doc.y += 2;
    }
  };

  if (includeQuestions) {
    drawSchoolBanner(isBilingual ? 'BILINGUAL EXAMINATION PAPER (ENGLISH / हिंदी)' : undefined);

    const subtitle = paper.boardSubtitle || `${paper.boardName || 'CBSE'} Pattern`;
    doc
      .fillColor('#475569')
      .font(fonts.pick(subtitle, true))
      .fontSize(9)
      .text(subtitle, marginX, doc.y, { width: contentWidth, align: 'center' });

    doc
      .fillColor('#0f172a')
      .font(fonts.pick(title, true))
      .fontSize(15.5)
      .text(title, marginX, doc.y + 3, { width: contentWidth, align: 'center' });

    const metaParts = [
      paper.boardName,
      isHindi ? `कक्षा ${paper.classLevel}` : `Class ${paper.classLevel}`,
      `${paper.subject} (${paper.subjectCode || '000'})`,
      paper.difficulty,
    ].filter(Boolean);
    const metaLine = metaParts.join('  ·  ');
    doc
      .fillColor('#334155')
      .font(fonts.pick(metaLine, false))
      .fontSize(9)
      .text(metaLine, marginX, doc.y + 4, { width: contentWidth, align: 'center' });

    const scopeParts = [
      paper.bookLabel,
      paper.chapter && paper.chapter !== 'All Chapters (Full Syllabus)' ? paper.chapter : 'Full Syllabus',
      paper.customTopic?.trim() ? `Focus: ${paper.customTopic.trim()}` : '',
    ].filter(Boolean);
    if (scopeParts.length > 0) {
      const scopeLine = scopeParts.join('  ·  ');
      doc
        .fillColor('#64748b')
        .font(fonts.pick(scopeLine, false))
        .fontSize(8)
        .text(scopeLine, marginX, doc.y + 2, { width: contentWidth, align: 'center' });
    }

    // Optional Date / Set / Name / Roll No. student fill bar
    const hasStudentFields = Boolean(
      sh?.examDate?.trim() || sh?.includeRollNo || sh?.includeName || sh?.includeSetCode
    );
    if (hasStudentFields) {
      const boxY = doc.y + 8;
      doc.roundedRect(marginX, boxY, contentWidth, 24, 5).fillAndStroke('#f8fafc', '#cbd5e1');
      const items: string[] = [];
      if (sh?.includeName) items.push('Name: ______________________');
      if (sh?.includeRollNo) items.push('Roll No.: ____________');
      if (sh?.examDate?.trim()) items.push(`Date: ${sh.examDate.trim()}`);
      if (sh?.includeSetCode) items.push(`Set: ${sh.setCode?.trim() || 'A'}`);
      doc
        .fillColor('#1e293b')
        .font(fonts.latin(true))
        .fontSize(8.2)
        .text(items.join('     '), marginX + 10, boxY + 8, { width: contentWidth - 20, align: 'center' });
      doc.y = boxY + 26;
    }

    const barY = doc.y + 8;
    doc.moveTo(marginX, barY).lineTo(pageWidth - marginX, barY).strokeColor('#cbd5e1').lineWidth(0.75).stroke();

    const timeText = isHindi ? `समय: ${paper.timeAllowed}` : `Time Allowed: ${paper.timeAllowed}`;
    const marksText = isHindi ? `अधिकतम अंक: ${paper.maxMarks}` : `Maximum Marks: ${paper.maxMarks}`;
    doc
      .fillColor('#0f172a')
      .font(fonts.pick(timeText, true))
      .fontSize(9.2)
      .text(timeText, marginX, barY + 5, { width: contentWidth / 2, align: 'left' });
    doc
      .fillColor('#0f172a')
      .font(fonts.pick(marksText, true))
      .fontSize(9.2)
      .text(marksText, marginX + contentWidth / 2, barY + 5, {
        width: contentWidth / 2,
        align: 'right',
      });

    const thickRuleY = barY + 22;
    doc
      .moveTo(marginX, thickRuleY)
      .lineTo(pageWidth - marginX, thickRuleY)
      .strokeColor('#0f172a')
      .lineWidth(1.4)
      .stroke();
    doc.y = thickRuleY + 10;

    // General Instructions
    if (Array.isArray(paper.generalInstructions) && paper.generalInstructions.length > 0) {
      const instrHeading = isHindi ? 'सामान्य निर्देश:' : 'General Instructions:';
      doc
        .fillColor('#0f172a')
        .font(fonts.pick(instrHeading, true))
        .fontSize(9.5)
        .text(instrHeading, marginX, doc.y);
      doc.y += 3;

      paper.generalInstructions.forEach((inst, idx) => {
        ensureSpace(16);
        const line = `${idx + 1}. ${inst}`;
        doc
          .fillColor('#334155')
          .font(fonts.pick(line, false))
          .fontSize(8.6)
          .text(line, marginX + 10, doc.y, { width: contentWidth - 10, lineGap: 1.6 });
        doc.y += 1.5;
      });

      const sepY = doc.y + 5;
      doc.moveTo(marginX, sepY).lineTo(pageWidth - marginX, sepY).strokeColor('#e2e8f0').lineWidth(0.75).stroke();
      doc.y = sepY + 10;
    }

    // Question Sections
    sections.forEach((section) => {
      ensureSpace(54);
      const headerY = doc.y;
      const secTitle = section.title || `Section ${section.code}`;
      const secMarks = section.marksSummary || '';

      doc
        .fillColor('#0f172a')
        .font(fonts.pick(secTitle, true))
        .fontSize(11)
        .text(secTitle, marginX, headerY, { width: contentWidth * 0.72 });
      const afterTitleY = doc.y;

      if (secMarks) {
        doc
          .fillColor('#334155')
          .font(fonts.pick(secMarks, true))
          .fontSize(9.2)
          .text(secMarks, marginX + contentWidth * 0.72, headerY + 1, {
            width: contentWidth * 0.28,
            align: 'right',
          });
      }
      doc.y = afterTitleY;

      if (section.instruction) {
        doc
          .fillColor('#64748b')
          .font(fonts.pick(section.instruction, false))
          .fontSize(8.2)
          .text(section.instruction, marginX, doc.y + 2, { width: contentWidth, lineGap: 1.4 });
      }

      const lineY = doc.y + 4;
      doc.moveTo(marginX, lineY).lineTo(pageWidth - marginX, lineY).strokeColor('#cbd5e1').lineWidth(0.8).stroke();
      doc.y = lineY + 8;

      const questions = Array.isArray(section.questions) ? section.questions : [];
      questions.forEach((q) => {
        ensureSpace(44);

        // Case-based passage box
        if (q.passage) {
          const passageLabel = isHindi ? 'स्रोत / अनुच्छेद' : isBilingual ? 'Case Passage / अनुच्छेद' : 'Case Passage';
          doc.font(fonts.pick(q.passage, false)).fontSize(8.4);
          const pHeight = isBilingual && q.passageHi
            ? Math.max(
                doc.heightOfString(q.passage, { width: (contentWidth - 36) / 2, lineGap: 1.6 }),
                doc.font(fonts.pick(q.passageHi, false)).heightOfString(q.passageHi, { width: (contentWidth - 36) / 2, lineGap: 1.6 })
              )
            : doc.heightOfString(q.passage, { width: contentWidth - 24, lineGap: 1.8 });
          const boxH = pHeight + 26;
          ensureSpace(boxH + 22);

          const boxY = doc.y;
          doc.roundedRect(marginX, boxY, contentWidth, boxH, 6).fillAndStroke('#f8fafc', '#cbd5e1');
          doc
            .fillColor('#64748b')
            .font(fonts.pick(passageLabel, true))
            .fontSize(7.5)
            .text(passageLabel, marginX + 12, boxY + 7, { width: contentWidth - 24 });
          doc.y = boxY + 19;
          drawBilingualRow(q.passage, q.passageHi, marginX + 12, contentWidth - 24, 8.6, '#1e293b', false);
          doc.y = boxY + boxH + 7;
        }

        // Question stem + right-aligned marks
        const stemY = doc.y;
        const qEn = `Q${q.number}. ${q.question}`;
        const qHi = isBilingual && q.questionHi ? `प्र${q.number}. ${q.questionHi}` : undefined;
        const mLabel = `[${q.marks}]`;

        doc
          .fillColor('#475569')
          .font(fonts.latin(true))
          .fontSize(8.8)
          .text(mLabel, pageWidth - marginX - 30, stemY, { width: 30, align: 'right' });

        doc.y = stemY;
        const afterStemY = drawBilingualRow(qEn, qHi, marginX, contentWidth - 34, 9.4, '#0f172a', false);
        doc.y = Math.max(afterStemY, stemY + 13);

        // MCQ options
        if (Array.isArray(q.options) && q.options.length > 0) {
          doc.y += 3;
          if (isBilingual && Array.isArray(q.optionsHi) && q.optionsHi.length > 0) {
            q.options.forEach((opt, i) => {
              ensureSpace(16);
              drawBilingualRow(
                String(opt),
                q.optionsHi?.[i] ? String(q.optionsHi[i]) : undefined,
                marginX + 14,
                contentWidth - 48,
                8.8,
                '#1e293b',
                false
              );
              doc.y += 2;
            });
          } else {
            const useTwoCol = q.options.length === 4 && q.options.every((opt) => String(opt).length <= 42);
            if (useTwoCol) {
              const colW = (contentWidth - 28) / 2;
              for (let row = 0; row < 2; row++) {
                ensureSpace(20);
                const rowY = doc.y;
                const leftOpt = String(q.options[row * 2] ?? '');
                const rightOpt = String(q.options[row * 2 + 1] ?? '');

                doc
                  .fillColor('#1e293b')
                  .font(fonts.pick(leftOpt, false))
                  .fontSize(8.9)
                  .text(leftOpt, marginX + 16, rowY, { width: colW, lineGap: 1.4 });
                const leftEnd = doc.y;

                doc
                  .fillColor('#1e293b')
                  .font(fonts.pick(rightOpt, false))
                  .fontSize(8.9)
                  .text(rightOpt, marginX + 16 + colW + 12, rowY, { width: colW, lineGap: 1.4 });
                const rightEnd = doc.y;

                doc.y = Math.max(leftEnd, rightEnd) + 2.5;
              }
            } else {
              q.options.forEach((opt) => {
                ensureSpace(15);
                const optText = String(opt);
                doc
                  .fillColor('#1e293b')
                  .font(fonts.pick(optText, false))
                  .fontSize(8.9)
                  .text(optText, marginX + 16, doc.y, { width: contentWidth - 16, lineGap: 1.4 });
                doc.y += 1.5;
              });
            }
          }
        }

        // Case-based sub-questions
        if (Array.isArray(q.subQuestions) && q.subQuestions.length > 0) {
          doc.y += 3;
          q.subQuestions.forEach((sub) => {
            ensureSpace(18);
            const subY = doc.y;
            doc
              .fillColor('#64748b')
              .font(fonts.latin(false))
              .fontSize(8.2)
              .text(`[${sub.marks}]`, pageWidth - marginX - 30, subY, { width: 30, align: 'right' });
            doc.y = subY;
            const subEn = `${sub.label} ${sub.text}`;
            const subHi = isBilingual && sub.textHi ? `${sub.label} ${sub.textHi}` : undefined;
            const subEnd = drawBilingualRow(subEn, subHi, marginX + 14, contentWidth - 48, 8.9, '#1e293b', false);
            doc.y = Math.max(subEnd, subY + 12) + 2.5;
          });
        }

        // Internal choice (OR)
        if (q.internalChoice) {
          ensureSpace(26);
          const orWord = isHindi ? 'अथवा' : isBilingual ? 'OR / अथवा' : 'OR';
          doc
            .fillColor('#64748b')
            .font(fonts.pick(orWord, true))
            .fontSize(8.2)
            .text(orWord, marginX + 14, doc.y + 2, { width: contentWidth - 14 });
          doc.y += 1.5;
          drawBilingualRow(
            q.internalChoice,
            isBilingual ? q.internalChoiceHi : undefined,
            marginX + 14,
            contentWidth - 48,
            9.0,
            '#1e293b',
            false
          );
        }

        doc.y += 8.5;
      });

      doc.y += 6;
    });

    // End marker on Question Paper
    ensureSpace(26);
    const endMarker = isHindi ? '— प्रश्न पत्र समाप्त —' : '— End of Question Paper —';
    doc.moveTo(marginX, doc.y + 3).lineTo(pageWidth - marginX, doc.y + 3).strokeColor('#cbd5e1').lineWidth(0.75).stroke();
    doc
      .fillColor('#64748b')
      .font(fonts.pick(endMarker, true))
      .fontSize(8.8)
      .text(endMarker, marginX, doc.y + 10, { width: contentWidth, align: 'center' });
  }

  // Separate Teacher Answer Key & Marking Scheme (standalone or appended)
  if (includeAnswerKey) {
    if (includeQuestions) {
      doc.addPage();
    } else {
      drawSchoolBanner('TEACHER COPY · CONFIDENTIAL ANSWER KEY & MARKING SCHEME');
    }

    const keyHeading = isHindi ? 'उत्तर कुंजी एवं अंक योजना' : 'Answer Key & Marking Scheme';
    doc
      .fillColor('#065f46')
      .font(fonts.pick(keyHeading, true))
      .fontSize(15)
      .text(keyHeading, marginX, includeQuestions ? 40 : doc.y + 2, {
        width: contentWidth,
        align: includeQuestions ? 'left' : 'center',
      });
    const keySub = `${title}  ·  ${paper.boardName || 'CBSE'} Class ${paper.classLevel} ${paper.subject}  ·  ${paper.maxMarks} Marks`;
    doc
      .fillColor('#475569')
      .font(fonts.pick(keySub, false))
      .fontSize(8.8)
      .text(keySub, marginX, doc.y + 3, {
        width: contentWidth,
        align: includeQuestions ? 'left' : 'center',
      });
    const keyRuleY = doc.y + 8;
    doc
      .moveTo(marginX, keyRuleY)
      .lineTo(pageWidth - marginX, keyRuleY)
      .strokeColor('#10b981')
      .lineWidth(1.3)
      .stroke();
    doc.y = keyRuleY + 12;

    sections.forEach((section) => {
      ensureSpace(34);
      const secName = section.title || `Section ${section.code}`;
      doc
        .fillColor('#0f172a')
        .font(fonts.pick(secName, true))
        .fontSize(10.5)
        .text(`${secName}  [${section.marksSummary}]`, marginX, doc.y, { width: contentWidth });
      doc.y += 4;

      const questions = Array.isArray(section.questions) ? section.questions : [];
      questions.forEach((q) => {
        ensureSpace(24);
        const ansEn = `Q${q.number} [${q.marks}M]: ${q.answer || ''}`;
        const ansHi = isBilingual && q.answerHi ? `प्र${q.number}: ${q.answerHi}` : undefined;
        drawBilingualRow(ansEn, ansHi, marginX + 6, contentWidth - 6, 9.0, '#0f172a', false);

        if (Array.isArray(q.subQuestions) && q.subQuestions.length > 0) {
          q.subQuestions.forEach((sub) => {
            ensureSpace(15);
            const subEn = `${sub.label} ${sub.answer} [${sub.marks}M]`;
            const subHi = isBilingual && sub.answerHi ? `${sub.label} ${sub.answerHi}` : undefined;
            drawBilingualRow(subEn, subHi, marginX + 18, contentWidth - 18, 8.6, '#334155', false);
          });
        }

        if (Array.isArray(q.markingPoints) && q.markingPoints.length > 0) {
          q.markingPoints.forEach((pt) => {
            ensureSpace(13);
            const ptText = `• ${pt}`;
            doc
              .fillColor('#065f46')
              .font(fonts.pick(ptText, false))
              .fontSize(8.3)
              .text(ptText, marginX + 18, doc.y + 1, { width: contentWidth - 18, lineGap: 1.2 });
          });
        }

        doc.y += 6.5;
      });

      doc.y += 6;
    });
  }

  // Page Footer on every page
  const range = doc.bufferedPageRange();
  const modeFooter =
    exportMode === 'answer-key'
      ? 'Teacher Answer Key'
      : exportMode === 'combined'
        ? 'Paper + Key'
        : 'Student Paper';
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const footerText = `${sh?.schoolName?.trim() || 'Pariksha Studio'}  ·  ${paper.boardName || 'CBSE'} Class ${paper.classLevel} ${paper.subject}  ·  ${modeFooter}  ·  Page ${i + 1} of ${range.count}`;
    doc
      .fillColor('#94a3b8')
      .font(fonts.pick(footerText, false))
      .fontSize(7.8)
      .text(footerText, marginX, pageHeight - 28, {
        width: contentWidth,
        align: 'center',
        lineBreak: false,
      });
  }

  return doc;
}

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const singleQuestionJsonSchema = {
  type: 'object',
  properties: {
    question: { type: 'string' },
    questionHi: { type: 'string' },
    options: { type: 'array', items: { type: 'string' } },
    optionsHi: { type: 'array', items: { type: 'string' } },
    correctOption: { type: 'string' },
    passage: { type: 'string' },
    passageHi: { type: 'string' },
    subQuestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          text: { type: 'string' },
          textHi: { type: 'string' },
          marks: { type: 'integer' },
          answer: { type: 'string' },
          answerHi: { type: 'string' },
        },
        required: ['label', 'text', 'marks', 'answer'],
      },
    },
    internalChoice: { type: 'string' },
    internalChoiceHi: { type: 'string' },
    answer: { type: 'string' },
    answerHi: { type: 'string' },
    markingPoints: { type: 'array', items: { type: 'string' } },
  },
  required: ['question', 'answer'],
};

const paperJsonSchema = {
  type: 'object',
  properties: {
    paperTitle: { type: 'string' },
    boardSubtitle: { type: 'string' },
    generalInstructions: { type: 'array', items: { type: 'string' } },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          code: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
          title: { type: 'string' },
          instruction: { type: 'string' },
          marksSummary: { type: 'string' },
          type: {
            type: 'string',
            enum: ['MCQ', 'Short Answer', 'Long Answer', 'Case-Based'],
          },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                number: { type: 'integer' },
                marks: { type: 'integer' },
                question: { type: 'string' },
                questionHi: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                optionsHi: { type: 'array', items: { type: 'string' } },
                correctOption: { type: 'string' },
                passage: { type: 'string' },
                passageHi: { type: 'string' },
                subQuestions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      label: { type: 'string' },
                      text: { type: 'string' },
                      textHi: { type: 'string' },
                      marks: { type: 'integer' },
                      answer: { type: 'string' },
                      answerHi: { type: 'string' },
                    },
                    required: ['label', 'text', 'marks', 'answer'],
                  },
                },
                internalChoice: { type: 'string' },
                internalChoiceHi: { type: 'string' },
                answer: { type: 'string' },
                answerHi: { type: 'string' },
                markingPoints: { type: 'array', items: { type: 'string' } },
              },
              required: ['number', 'marks', 'question', 'answer'],
            },
          },
        },
        required: ['code', 'title', 'instruction', 'marksSummary', 'type', 'questions'],
      },
    },
  },
  required: ['paperTitle', 'boardSubtitle', 'generalInstructions', 'sections'],
};

function buildPrompt(config: PaperConfig, bookLabel?: string) {
  const board = getBoardById(config.boardId);
  const blueprint = getEffectiveBlueprint(config.totalMarks, config.customBlueprint);
  const subjectCode = getSubjectCode(config.classLevel, config.subject);
  const sectionSpec = blueprint.sections
    .map(
      (s) =>
        `- Section ${s.code} (${s.questionType}): exactly ${s.count} question(s), ${s.marksPerQuestion} mark(s) each (total ${s.totalMarks} marks). Title hint: "${
          config.language === 'Hindi' ? s.hindiTitle : s.title
        }".`
    )
    .join('\n');

  const allBookChapters = getBookChapterList(config.classLevel, config.subject, config.book, board.id);
  const activeChapters =
    config.selectedChapters && config.selectedChapters.length > 0
      ? config.selectedChapters
      : allBookChapters;
  const coversEntireBook =
    allBookChapters.length > 0 && activeChapters.length >= allBookChapters.length;

  const chapterScopeLine = coversEntireBook
    ? `Chapter Scope: ENTIRE BOOK (${allBookChapters.length} chapters) — Distribute questions evenly across the whole textbook for a comprehensive Final Exam paper:\n  ${allBookChapters.join(' | ')}`
    : activeChapters.length === 1
      ? `Chapter Scope: ${activeChapters[0]}`
      : `Chapter Scope (${activeChapters.length} selected chapters — cover ALL of these evenly):\n  ${activeChapters.join(' | ')}`;

  const focusLines = [
    `Education Board: ${board.name}`,
    `Board Exam Pattern Guidance: ${board.patternNote}`,
    bookLabel ? `Prescribed Textbook Reference: ${bookLabel}` : null,
    chapterScopeLine,
    config.customTopic.trim()
      ? `Specific Focus Topic (MUST prioritize heavily): ${config.customTopic.trim()}`
      : `Specific Focus Topic: Balanced ${board.shortName} syllabus coverage across the selected chapter(s).`,
  ]
    .filter(Boolean)
    .join('\n');

  const sanskritNote =
    config.subject === 'Sanskrit'
      ? `\n- Sanskrit Curriculum Note: Use authentic Sanskrit words, sentences, shlokas, and prose passages in Devanagari script aligned with ${board.shortName} (${
          bookLabel || 'Class 9 Sanskrit'
        }). Write instructions/explanations in ${config.language}.`
      : '';

  const languageDirective =
    config.language === 'Bilingual'
      ? '(BILINGUAL SIDE-BY-SIDE MODE: Write "question", "options", "passage", "internalChoice", "answer", and subQuestion "text"/"answer" in clear academic ENGLISH, AND simultaneously fill "questionHi", "optionsHi", "passageHi", "internalChoiceHi", "answerHi", and subQuestion "textHi"/"answerHi" with accurate Devanagari HINDI translations of EVERY question! Keep titles/instructions in English with Hindi labels where helpful.)'
      : config.language === 'Hindi'
        ? '(Write ALL titles, instructions, questions, options, passages, sub-questions, answers, and marking points in clear, academic Devanagari Hindi! Keep standard symbols/numbers/SI units readable.)'
        : '(Write ALL text in clear, formal academic English, except Devanagari passages/terms when the subject is Hindi or Sanskrit.)';

  const caseSection = blueprint.sections.find((s) => s.code === 'D');

  return `Create a strictly authentic ${board.name} Board-pattern Question Paper with complete Answer Key & Marking Scheme.

Paper Parameters:
- Board: ${board.name} (${board.region})
- Class: Class ${config.classLevel}${config.classLevel === '9' && board.usesNcertCore ? ' (New NEP 2020 / NCF-SE 2023 NCERT syllabus where applicable)' : ''}
- Subject: ${config.subject} (Subject Code: ${subjectCode})
- Language: ${config.language} ${languageDirective}${sanskritNote}
- Difficulty Level: ${config.difficulty} ${
    config.difficulty === 'Easy'
      ? '(Focus on direct textbook recall, straightforward definitions, basic one-step applications.)'
      : config.difficulty === 'Hard'
        ? '(Include HOTS, multi-step numericals/derivations, assertion-reason, and analytical synthesis.)'
        : '(Balanced mix of competency-based, application, and standard board questions.)'
  }
- Maximum Marks: ${blueprint.totalMarks}
- Time Allowed: ${config.language === 'Hindi' ? blueprint.timeAllowedHindi : blueprint.timeAllowed}
${focusLines}

Exact Section Blueprint (STRICTLY follow these counts and marks so the total sums to ${blueprint.totalMarks}):
${sectionSpec}

Quality & Speed Requirements:
1. Number questions sequentially from 1 to ${blueprint.totalQuestions}.
2. Every MCQ (Section A): 4 options formatted "(a) ...", "(b) ...", "(c) ...", "(d) ...", matching "correctOption", and a crisp 1-sentence "answer".
3. Short Answers (Section B): accurate 2–3 line "answer" and 2 short "markingPoints".
4. Long Answers (Section C): clear structured "answer", 2–3 concise "markingPoints", and 1 "internalChoice" (OR question) on a Section C item.
${caseSection ? `5. Case-Based (Section D): focused 45–70 word "passage" and "subQuestions" summing to ${caseSection.marksPerQuestion} marks with crisp answers.` : '5. Keep all answers crisp, accurate, and aligned with the board marking scheme.'}
6. Use Unicode symbols (×, ÷, −, ², ³, √, π, θ, →, Δ, H₂O, CO₂, ₹); avoid raw LaTeX $.
7. Return compact valid JSON matching the schema.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/book-pdf', async (req: Request, res: Response) => {
    const boardId = String(req.query.boardId ?? DEFAULT_BOARD_ID);
    const classLevel = String(req.query.classLevel ?? '9') as ClassLevel;
    const subject = String(req.query.subject ?? 'Science') as SubjectName;
    const book = req.query.book ? String(req.query.book) : undefined;
    const chapter = req.query.chapter ? String(req.query.chapter) : undefined;
    const isDownload = req.query.download === '1';

    const validation = validatePaperConfig({
      boardId,
      classLevel,
      subject,
      book,
      language: 'English',
      difficulty: 'Medium',
      totalMarks: 40,
    });
    if (!validation.valid) {
      res.status(400).json({ error: validation.error, code: 'INVALID_REQUEST' });
      return;
    }

    try {
      const pdfReq = { boardId, classLevel, subject, book, chapter };
      const filename = getSafePdfFilename(pdfReq);
      const cacheKey = `${boardId}|${classLevel}|${subject}|${book || ''}|${chapter || ''}`;
      const result = await getOrBuildPdfBuffer(bookPdfCache, cacheKey, filename, () =>
        createBookPdfDocument(pdfReq)
      );

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', String(result.buffer.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-PDF-Cache', result.cacheHit ? 'HIT' : 'MISS');
      res.setHeader('X-PDF-Time-Ms', String(result.elapsedMs));
      res.setHeader(
        'Content-Disposition',
        `${isDownload ? 'attachment' : 'inline'}; filename="${result.filename}"`
      );
      res.end(result.buffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'PDF generation failed.';
      console.error('[/api/book-pdf] error:', message);
      if (!res.headersSent) {
        res.status(500).json({ error: `Could not generate book PDF: ${message}` });
      }
    }
  });

  app.post('/api/paper-pdf', async (req: Request, res: Response) => {
    const body = req.body as {
      paper?: QuestionPaper;
      includeAnswerKey?: boolean;
      exportMode?: PdfExportMode;
    };

    const paper = body?.paper;
    if (!paper || typeof paper !== 'object' || !Array.isArray(paper.sections) || paper.sections.length === 0) {
      res.status(400).json({
        error: 'Valid generated question paper data is required to create the PDF.',
        code: 'INVALID_PAPER',
      });
      return;
    }

    try {
      const exportMode: PdfExportMode =
        body.exportMode === 'answer-key' || body.exportMode === 'combined' || body.exportMode === 'student'
          ? body.exportMode
          : body.includeAnswerKey
            ? 'combined'
            : 'student';
      const filename = getSafePaperPdfFilename(paper, exportMode);
      const contentHash = crypto
        .createHash('sha1')
        .update(
          JSON.stringify({
            exportMode,
            language: paper.language,
            paperTitle: paper.paperTitle,
            schoolHeader: paper.schoolHeader,
            sections: paper.sections,
            generalInstructions: paper.generalInstructions,
          })
        )
        .digest('hex');
      const cacheKey = `paper|${paper.id || 'noid'}|${exportMode}|${contentHash}`;

      const result = await getOrBuildPdfBuffer(paperPdfCache, cacheKey, filename, () =>
        createQuestionPaperPdfDocument(paper, exportMode)
      );

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', String(result.buffer.length));
      res.setHeader('X-PDF-Cache', result.cacheHit ? 'HIT' : 'MISS');
      res.setHeader('X-PDF-Time-Ms', String(result.elapsedMs));
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.end(result.buffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'PDF generation failed.';
      console.error('[/api/paper-pdf] error:', message);
      if (!res.headersSent) {
        res.status(500).json({ error: `Could not generate question paper PDF: ${message}` });
      }
    }
  });

  app.post('/api/chapter-notes', async (req: Request, res: Response) => {
    const body = req.body as {
      boardId?: string;
      classLevel?: ClassLevel;
      subject?: SubjectName;
      book?: string;
      chapter?: string;
      language?: PaperConfig['language'];
    };

    const boardId = body.boardId || DEFAULT_BOARD_ID;
    const classLevel = body.classLevel && ['9', '10', '11', '12'].includes(body.classLevel) ? body.classLevel : '9';
    const subject = body.subject ?? 'Science';
    const chapterTitle = String(body.chapter ?? '').trim();
    const language = body.language === 'Hindi' ? 'Hindi' : 'English';

    if (!chapterTitle) {
      res.status(400).json({ error: 'Please select a chapter to read notes for.', code: 'EMPTY_CHAPTER' });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets to generate full chapter notes inside the reader.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const board = getBoardById(boardId);
    const bookLabel = getBookLabel(classLevel, subject, body.book, boardId);

    const notesSchema = {
      type: 'object',
      properties: {
        chapterTitle: { type: 'string' },
        overview: { type: 'string' },
        keyConcepts: { type: 'array', items: { type: 'string' } },
        formulasOrTerms: { type: 'array', items: { type: 'string' } },
        importantQuestions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              marks: { type: 'integer' },
              hint: { type: 'string' },
            },
            required: ['question', 'marks', 'hint'],
          },
        },
        examTip: { type: 'string' },
      },
      required: ['chapterTitle', 'overview', 'keyConcepts', 'formulasOrTerms', 'importantQuestions', 'examTip'],
    };

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: `You are an expert Indian school textbook author for ${board.name}. Produce crisp, accurate, student-friendly chapter notes strictly tailored to the board, class, subject, and textbook.`,
        input: `Write complete in-app textbook study notes for:
- Board: ${board.name}
- Class: Class ${classLevel}
- Subject: ${subject}
- Textbook: ${bookLabel || `${board.shortName} Textbook`}
- Chapter: ${chapterTitle}
- Language: ${
          language === 'Hindi'
            ? 'Clear Devanagari Hindi (keep standard formulas/symbols readable).'
            : 'Clear academic English (keep Devanagari for Hindi/Sanskrit texts).'
        }

Include:
1. A crisp 2–3 sentence overview.
2. 5–7 concise key concepts / core takeaways.
3. 4–6 important formulas, definitions, grammar rules, or dates/terms (use Unicode symbols like ×, ÷, ², ³, √, →, no raw $ LaTeX).
4. 3–4 high-probability previous-paper style questions with marks and brief answer hints.
5. One practical exam tip.`,
        store: false,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: notesSchema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty chapter notes response. Please try again.' });
        return;
      }

      const notes = JSON.parse(rawText) as ChapterNotes;
      res.json({ notes });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected chapter notes error.';
      console.error('[/api/chapter-notes] error:', message);
      res.status(502).json({ error: `Could not generate chapter notes: ${message}` });
    }
  });

  app.post('/api/generate-paper', async (req: Request, res: Response) => {
    const body = req.body as Partial<PaperConfig>;
    const validation = validatePaperConfig(body);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error, code: 'INVALID_REQUEST' });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets, or click "Preview Sample Paper" to explore a built-in NCERT template.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const board = getBoardById(body.boardId || DEFAULT_BOARD_ID);
    const selectedChapters = Array.isArray(body.selectedChapters)
      ? body.selectedChapters.map((c) => String(c).trim()).filter(Boolean)
      : undefined;
    const allChapters = getBookChapterList(body.classLevel!, body.subject!, body.book, board.id);
    const chapterSummary = summarizeSelectedChapters(selectedChapters, allChapters);

    const rawHeader = body.schoolHeader as Partial<SchoolHeaderConfig> | undefined;
    const schoolHeader: SchoolHeaderConfig | undefined = rawHeader
      ? {
          schoolName: String(rawHeader.schoolName ?? '').trim().slice(0, 120),
          examTitle: String(rawHeader.examTitle ?? '').trim().slice(0, 120),
          examDate: String(rawHeader.examDate ?? '').trim().slice(0, 40),
          includeRollNo: Boolean(rawHeader.includeRollNo),
          includeName: Boolean(rawHeader.includeName),
          includeSetCode: Boolean(rawHeader.includeSetCode),
          setCode: String(rawHeader.setCode ?? 'A').trim().slice(0, 10) || 'A',
        }
      : undefined;

    const blueprint = getEffectiveBlueprint(body.totalMarks || 40, body.customBlueprint);
    const config: PaperConfig = {
      boardId: board.id,
      classLevel: body.classLevel!,
      subject: body.subject!,
      book: body.book?.trim() || undefined,
      chapter: selectedChapters ? chapterSummary : (body.chapter ?? 'All Chapters (Full Syllabus)').trim(),
      selectedChapters,
      customTopic: (body.customTopic ?? '').trim(),
      language: body.language!,
      difficulty: body.difficulty!,
      totalMarks: blueprint.totalMarks,
      customBlueprint: body.customBlueprint?.enabled ? body.customBlueprint : undefined,
      schoolHeader,
    };

    const subjectCode = getSubjectCode(config.classLevel, config.subject);
    const bookLabel = getBookLabel(config.classLevel, config.subject, config.book, board.id);
    const wantsStream = req.query.stream === '1';
    const startedAt = Date.now();

    const buildFinalPaper = (rawText: string): QuestionPaper => {
      const parsed = JSON.parse(rawText) as {
        paperTitle: string;
        boardSubtitle: string;
        generalInstructions: string[];
        sections: QuestionPaper['sections'];
      };

      return {
        id: `${board.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        paperTitle: parsed.paperTitle,
        boardId: board.id,
        boardName: board.shortName,
        boardSubtitle:
          parsed.boardSubtitle ||
          `${board.shortName} Pattern · ${board.usesNcertCore ? 'NCERT Curriculum' : `${board.region} Syllabus`}`,
        subjectCode,
        classLevel: config.classLevel,
        subject: config.subject,
        book: config.book,
        bookLabel,
        chapter: config.chapter,
        selectedChapters: config.selectedChapters,
        customTopic: config.customTopic,
        language: config.language,
        difficulty: config.difficulty,
        timeAllowed: config.language === 'Hindi' ? blueprint.timeAllowedHindi : blueprint.timeAllowed,
        maxMarks: blueprint.totalMarks,
        schoolHeader: config.schoolHeader,
        generalInstructions: Array.isArray(parsed.generalInstructions)
          ? parsed.generalInstructions
          : [],
        sections: Array.isArray(parsed.sections) ? parsed.sections : [],
        createdAt: new Date().toISOString(),
        isSample: false,
      };
    };

    const requestOptions = {
      model: MODEL_NAME,
      system_instruction: `You are a senior Indian school board paper setter specializing in ${board.name}. Produce accurate, syllabus-aligned, error-free exam papers with concise, complete marking schemes strictly following the board pattern (${board.patternNote}), selected chapters, marks distribution, and language.`,
      input: buildPrompt(config, bookLabel),
      store: false as const,
      generation_config: {
        thinking_level: 'minimal' as const,
      },
      response_format: {
        type: 'text' as const,
        mime_type: 'application/json' as const,
        schema: paperJsonSchema,
      },
    };

    const mapError = (err: unknown): { status: number; error: string; code: string } => {
      const message = err instanceof Error ? err.message : 'Unexpected generation error.';
      if (/429|RESOURCE_EXHAUSTED/i.test(message)) {
        return {
          status: 429,
          error:
            'Rate limit or quota reached for the Gemini API key. Please retry shortly or update your API key in Settings > Secrets.',
          code: 'RATE_LIMITED',
        };
      }
      if (/403|PERMISSION_DENIED|API_KEY_INVALID|401/i.test(message)) {
        return {
          status: 403,
          error:
            'The configured Gemini API key could not be authorized. Please verify it in Settings > Secrets.',
          code: 'AUTH_ERROR',
        };
      }
      return {
        status: 502,
        error: `Could not generate question paper: ${message}`,
        code: 'GENERATION_FAILED',
      };
    };

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const writeEvent = (payload: Record<string, unknown>) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        }
      };

      const baseChars = Math.max(2500, Math.min(26000, blueprint.totalMarks * 195));
      const expectedChars = config.language === 'Bilingual' ? Math.round(baseChars * 1.45) : baseChars;
      let rawText = '';
      let lastPct = 8;
      let lastSectionCount = 0;

      writeEvent({ type: 'progress', pct: 8, sectionCount: 0 });

      try {
        const stream = await ai.interactions.create({
          ...requestOptions,
          stream: true,
        });

        for await (const event of stream as AsyncIterable<{
          event_type?: string;
          delta?: { type?: string; text?: string };
        }>) {
          if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
            rawText += event.delta.text;
            const sectionCount = (rawText.match(/"code"\s*:\s*"[ABCD]"/g) || []).length;
            const ratioPct = Math.min(94, Math.round(10 + (rawText.length / expectedChars) * 84));
            if (ratioPct >= lastPct + 3 || sectionCount > lastSectionCount) {
              lastPct = Math.max(lastPct, ratioPct);
              lastSectionCount = sectionCount;
              writeEvent({ type: 'progress', pct: lastPct, sectionCount });
            }
          }
        }

        const trimmed = rawText.trim();
        if (!trimmed) {
          writeEvent({
            type: 'error',
            error: 'The AI returned an empty response. Please try generating again.',
            code: 'EMPTY_RESPONSE',
          });
        } else {
          const paper = buildFinalPaper(trimmed);
          const elapsedMs = Date.now() - startedAt;
          writeEvent({ type: 'done', paper, elapsedMs });
        }
      } catch (err) {
        const mapped = mapError(err);
        console.error('[/api/generate-paper?stream=1] error:', mapped.error);
        writeEvent({ type: 'error', error: mapped.error, code: mapped.code });
      } finally {
        if (!res.writableEnded) {
          res.end();
        }
      }
      return;
    }

    try {
      const interaction = await ai.interactions.create(requestOptions);
      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The AI returned an empty response. Please try generating again.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      const paper = buildFinalPaper(rawText);
      res.setHeader('X-Paper-Time-Ms', String(Date.now() - startedAt));
      res.json({ paper });
    } catch (err) {
      const mapped = mapError(err);
      console.error('[/api/generate-paper] error:', mapped.error);
      res.status(mapped.status).json({ error: mapped.error, code: mapped.code });
    }
  });

  app.post('/api/regenerate-question', async (req: Request, res: Response) => {
    const body = req.body as {
      paper?: QuestionPaper;
      sectionCode?: PaperSection['code'];
      questionNumber?: number;
      instruction?: string;
    };

    const paper = body?.paper;
    const section = paper?.sections?.find((s) => s.code === body.sectionCode);
    const existing = section?.questions?.find((q) => q.number === body.questionNumber);

    if (!paper || !section || !existing) {
      res.status(400).json({ error: 'Valid paper, section, and question number are required.' });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const board = getBoardById(paper.boardId || DEFAULT_BOARD_ID);
    const bookLabel = getBookLabel(paper.classLevel, paper.subject, paper.book, board.id) ?? paper.bookLabel;
    const customHint = String(body.instruction ?? '').trim().slice(0, 200);
    const langInstruction =
      paper.language === 'Bilingual'
        ? 'BILINGUAL mode: write English in "question", "options", "passage", "internalChoice", "answer", and subQuestion "text"/"answer", AND accurate Devanagari Hindi in "questionHi", "optionsHi", "passageHi", "internalChoiceHi", "answerHi", and subQuestion "textHi"/"answerHi".'
        : paper.language === 'Hindi'
          ? 'Write everything in clear academic Devanagari Hindi.'
          : 'Write everything in clear formal academic English (Devanagari only if Hindi/Sanskrit subject).';

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: `You are a senior Indian school board paper setter for ${board.name}. Replace ONE single exam question with a fresh, distinct, accurate question of the exact same marks and format.`,
        input: `Generate a replacement question for:
- Board: ${board.name}
- Class: Class ${paper.classLevel} | Subject: ${paper.subject} (${paper.subjectCode})
- Textbook: ${bookLabel || board.shortName}
- Chapters: ${paper.selectedChapters?.join(' | ') || paper.chapter}
- Difficulty: ${paper.difficulty}
- Section Type: ${section.type} (Section ${section.code})
- Exact Marks: ${existing.marks}
- Language: ${langInstruction}
- Avoid repeating this previous question: "${existing.question}"
${customHint ? `- Teacher/User preference: ${customHint}` : ''}
${section.type === 'MCQ' ? 'Include 4 distinct options formatted "(a) ...", "(b) ...", "(c) ...", "(d) ..." and matching "correctOption".' : ''}
${section.type === 'Case-Based' ? `Include a 45–65 word "passage" and "subQuestions" summing to exactly ${existing.marks} marks.` : ''}
${section.type === 'Long Answer' ? 'Include 2–3 concise "markingPoints" and an optional "internalChoice".' : ''}
Use Unicode symbols (×, ÷, −, ², ³, √, π, θ, →, Δ, H₂O, CO₂, ₹); no raw LaTeX $.`,
        store: false,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: singleQuestionJsonSchema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response while regenerating question.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Partial<QuestionItem>;
      const updatedQuestion: QuestionItem = {
        ...existing,
        question: parsed.question || existing.question,
        questionHi: parsed.questionHi,
        options: Array.isArray(parsed.options) && parsed.options.length > 0 ? parsed.options : undefined,
        optionsHi: Array.isArray(parsed.optionsHi) && parsed.optionsHi.length > 0 ? parsed.optionsHi : undefined,
        correctOption: parsed.correctOption,
        passage: parsed.passage,
        passageHi: parsed.passageHi,
        subQuestions:
          Array.isArray(parsed.subQuestions) && parsed.subQuestions.length > 0 ? parsed.subQuestions : undefined,
        internalChoice: parsed.internalChoice,
        internalChoiceHi: parsed.internalChoiceHi,
        answer: parsed.answer || existing.answer,
        answerHi: parsed.answerHi,
        markingPoints:
          Array.isArray(parsed.markingPoints) && parsed.markingPoints.length > 0 ? parsed.markingPoints : undefined,
      };

      res.json({ question: updatedQuestion });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected generation error.';
      const status = /429|RESOURCE_EXHAUSTED/i.test(message)
        ? 429
        : /403|PERMISSION_DENIED|API_KEY_INVALID|401/i.test(message)
          ? 403
          : 502;
      const friendly =
        status === 429
          ? 'Rate limit or quota reached for the Gemini API key. Please retry shortly.'
          : status === 403
            ? 'The configured Gemini API key could not be authorized.'
            : `Could not regenerate question: ${message}`;
      const code = status === 429 ? 'RATE_LIMITED' : status === 403 ? 'AUTH_ERROR' : 'GENERATION_FAILED';
      console.error('[/api/regenerate-question] error:', friendly);
      res.status(status).json({ error: friendly, code });
    }
  });

  app.post('/api/generate-quiz', async (req: Request, res: Response) => {
    const body = req.body as Partial<PaperConfig> & { questionCount?: number };
    const count = (QUIZ_COUNT_OPTIONS.includes(body.questionCount as QuizCountOption)
      ? body.questionCount
      : 10) as QuizCountOption;

    const validation = validatePaperConfig(body);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error, code: 'INVALID_REQUEST' });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets, or tap "Try Sample Quiz" to practice right away.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const board = getBoardById(body.boardId || DEFAULT_BOARD_ID);
    const classLevel = body.classLevel!;
    const subject = body.subject!;
    const bookLabel = getBookLabel(classLevel, subject, body.book, board.id);
    const allChapters = getBookChapterList(classLevel, subject, body.book, board.id);
    const selectedChapters =
      Array.isArray(body.selectedChapters) && body.selectedChapters.length > 0
        ? body.selectedChapters
        : allChapters;
    const chapterSummary = summarizeSelectedChapters(selectedChapters, allChapters);
    const language = body.language === 'Hindi' ? 'Hindi' : 'English';
    const difficulty = body.difficulty ?? 'Medium';

    const quizSchema = {
      type: 'object',
      properties: {
        quizTitle: { type: 'string' },
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              number: { type: 'integer' },
              question: { type: 'string' },
              options: { type: 'array', items: { type: 'string' } },
              correctIndex: { type: 'integer' },
              explanation: { type: 'string' },
              topic: { type: 'string' },
            },
            required: ['number', 'question', 'options', 'correctIndex', 'explanation'],
          },
        },
      },
      required: ['quizTitle', 'questions'],
    };

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: `You are an expert Indian school exam quiz creator for ${board.name}. Produce factually verified, unambiguous multiple-choice quizzes strictly matching the board syllabus, class, subject, chapters, difficulty, and language.`,
        input: `Create an interactive quiz with EXACTLY ${count} multiple-choice questions.
- Board: ${board.name} (${board.patternNote})
- Class: Class ${classLevel}
- Subject: ${subject}
- Textbook: ${bookLabel || 'Official Board Textbook'}
- Chapters (${selectedChapters.length}): ${selectedChapters.join(' | ')}
${body.customTopic?.trim() ? `- Priority Topic: ${body.customTopic.trim()}` : ''}
- Difficulty: ${difficulty}
- Language: ${
          language === 'Hindi'
            ? 'Clear Devanagari Hindi (keep standard math/science symbols readable).'
            : 'Clear academic English (keep Devanagari for Hindi/Sanskrit texts).'
        }
Return strictly valid JSON with exactly ${count} questions, each having exactly 4 distinct options and a valid correctIndex between 0 and 3. Avoid raw LaTeX $ delimiters; use Unicode math symbols.`,
        store: false,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: quizSchema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The AI returned an empty quiz. Please try again.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        quizTitle: string;
        questions: QuizSet['questions'];
      };

      const quiz: QuizSet = {
        id: `quiz-${board.id}-${Date.now()}`,
        quizTitle: parsed.quizTitle || `${board.shortName} Class ${classLevel} ${subject} Quiz`,
        boardId: board.id,
        boardName: board.shortName,
        classLevel,
        subject,
        bookLabel,
        chapterSummary,
        language,
        difficulty,
        questions: Array.isArray(parsed.questions) ? parsed.questions : [],
        createdAt: new Date().toISOString(),
        isSample: false,
      };

      res.json({ quiz });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected quiz generation error.';
      console.error('[/api/generate-quiz] error:', message);
      if (/429|RESOURCE_EXHAUSTED/i.test(message)) {
        res.status(429).json({
          error: 'Rate limit or quota reached for the Gemini API key. Please retry shortly.',
          code: 'RATE_LIMITED',
        });
        return;
      }
      if (/403|PERMISSION_DENIED|API_KEY_INVALID|401/i.test(message)) {
        res.status(403).json({
          error: 'The configured Gemini API key could not be authorized. Please check Settings > Secrets.',
          code: 'AUTH_ERROR',
        });
        return;
      }
      res.status(502).json({
        error: `Could not generate quiz: ${message}`,
        code: 'QUIZ_FAILED',
      });
    }
  });

  function extractDomain(rawUrl: string): string | undefined {
    try {
      return new URL(rawUrl).hostname.replace(/^www\./, '');
    } catch {
      return undefined;
    }
  }

  function extractGroundingMetadata(steps: unknown[]): {
    sources: AssistantSource[];
    searchQueries: string[];
  } {
    const sourceMap = new Map<string, AssistantSource>();
    const querySet = new Set<string>();

    const addSource = (rawUrl?: string, rawTitle?: string) => {
      if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) return;
      if (sourceMap.has(rawUrl)) return;
      const domain = extractDomain(rawUrl);
      const cleanTitle = (rawTitle || '').trim() || domain || rawUrl;
      sourceMap.set(rawUrl, { title: cleanTitle.slice(0, 120), url: rawUrl, domain });
    };

    for (const rawStep of steps) {
      if (!rawStep || typeof rawStep !== 'object') continue;
      const step = rawStep as Record<string, unknown>;

      if (step.type === 'google_search_call' && step.arguments && typeof step.arguments === 'object') {
        const args = step.arguments as Record<string, unknown>;
        if (Array.isArray(args.queries)) {
          for (const q of args.queries) {
            if (typeof q === 'string' && q.trim()) querySet.add(q.trim());
          }
        } else if (typeof args.query === 'string' && args.query.trim()) {
          querySet.add(args.query.trim());
        }
      }

      if (step.type === 'google_search_result' && Array.isArray(step.result)) {
        for (const item of step.result) {
          if (item && typeof item === 'object') {
            const rec = item as Record<string, unknown>;
            addSource(
              typeof rec.url === 'string' ? rec.url : undefined,
              typeof rec.title === 'string' ? rec.title : undefined
            );
          }
        }
      }

      if (step.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block && typeof block === 'object') {
            const b = block as Record<string, unknown>;
            if (Array.isArray(b.annotations)) {
              for (const ann of b.annotations) {
                if (ann && typeof ann === 'object') {
                  const a = ann as Record<string, unknown>;
                  addSource(
                    typeof a.url === 'string' ? a.url : undefined,
                    typeof a.title === 'string' ? a.title : undefined
                  );
                }
              }
            }
          }
        }
      }
    }

    return {
      sources: Array.from(sourceMap.values()).slice(0, 8),
      searchQueries: Array.from(querySet).slice(0, 4),
    };
  }

  function buildAssistantModeInstruction(mode: AssistantMode, boardShortName: string): string {
    switch (mode) {
      case 'pyq':
        return `Focus heavily on Previous Year Question (PYQ) trends for ${boardShortName}: rank high-weightage chapters, list exact repeated 1M/3M/5M question patterns, and point out common exam mistakes.`;
      case 'syllabus':
        return `Focus on the LATEST official ${boardShortName} syllabus, rationalised/new textbook updates (including NEP 2020 / NCF-SE changes if applicable), blueprint weightage, and exam date/format updates verified via Google Search.`;
      case 'explain':
        return `Explain concepts step by step like a top school teacher: give a simple intuition first, then exact definitions/formulas, one worked example, and a quick memory trick.`;
      case 'plan':
        return `Produce an actionable day-by-day revision schedule with daily chapter targets, quick recall milestones, practice mock timings, and smart prioritization based on marks weightage.`;
      default:
        return `Give clear, accurate, exam-ready guidance tailored to ${boardShortName} patterns, syllabus weightage, and marking schemes.`;
    }
  }

  let webSearchQuotaCooldownUntil = 0;

  app.post('/api/ai-assistant', async (req: Request, res: Response) => {
    const body = req.body as {
      question?: string;
      history?: Array<Pick<AssistantMessage, 'role' | 'text'>>;
      mode?: AssistantMode;
      useWebSearch?: boolean;
      context?: {
        boardId?: string;
        classLevel?: PaperConfig['classLevel'];
        subject?: PaperConfig['subject'];
        book?: string;
        selectedChapters?: string[];
        language?: PaperConfig['language'];
      };
    };

    const userQuestion = (body.question ?? '').trim();
    if (!userQuestion) {
      res.status(400).json({ error: 'Please enter a question for the AI Guide.', code: 'EMPTY_QUESTION' });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets to chat with the AI Guide.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const ctx = body.context ?? {};
    const board = getBoardById(ctx.boardId || DEFAULT_BOARD_ID);
    const classLevel = ctx.classLevel && ['9', '10', '11', '12'].includes(ctx.classLevel) ? ctx.classLevel : '9';
    const subject = ctx.subject ?? 'Science';
    const bookLabel = getBookLabel(classLevel, subject, ctx.book, board.id);
    const chapters = Array.isArray(ctx.selectedChapters) && ctx.selectedChapters.length > 0
      ? ctx.selectedChapters
      : getBookChapterList(classLevel, subject, ctx.book, board.id);
    const language = ctx.language === 'Hindi' ? 'Hindi' : 'English';
    const mode: AssistantMode =
      body.mode && ['general', 'pyq', 'syllabus', 'explain', 'plan'].includes(body.mode)
        ? body.mode
        : 'general';
    const requestedWebSearch = Boolean(body.useWebSearch);
    const inSearchCooldown = Date.now() < webSearchQuotaCooldownUntil;
    const useWebSearch = requestedWebSearch && !inSearchCooldown;
    const wantsStream = req.query.stream === '1';
    const startedAt = Date.now();

    const buildSystemInstruction = (searchActive: boolean) => `You are a helpful, accurate Indian school board exam preparation AI Guide for Class 9–12 students and teachers.
Current Study Context:
- Education Board: ${board.name} (${board.patternNote})
- Class: Class ${classLevel}${classLevel === '9' && board.usesNcertCore ? ' (New NEP 2020 / NCF-SE 2023 NCERT syllabus where applicable)' : ''}
- Subject: ${subject}
- Textbook: ${bookLabel || `${board.shortName} Prescribed Textbook`}
- Selected Chapters (${chapters.length}): ${chapters.join(' | ')}
- Preferred Response Language: ${language === 'Hindi' ? 'Clear Devanagari Hindi (with standard English technical terms/symbols in brackets when helpful).' : 'Clear, structured English (keeping Devanagari terms/titles for Hindi and Sanskrit subjects).'}
- Active Mode: ${buildAssistantModeInstruction(mode, board.shortName)}

Guidelines:
- ${searchActive ? 'Use Google Search whenever asked about latest syllabus changes, new textbook editions, exam dates, board blueprints, official circulars, or verified PYQ weightage so answers are completely up to date and accurate.' : 'Answer accurately and concisely from your Indian school board syllabus knowledge.'}
- Keep responses concise, scannable, and well-structured using short headings (##), bold terms (**term**), and bullet points (- ). Avoid raw LaTeX delimiters like $; use Unicode symbols (×, ÷, −, ², ³, √, →, Δ).`;

    const recentHistory = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const transcriptInput =
      recentHistory.length > 0
        ? [
            ...recentHistory.map((m) => ({
              type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
              content: [{ type: 'text' as const, text: String(m.text ?? '') }],
            })),
            {
              type: 'user_input' as const,
              content: [{ type: 'text' as const, text: userQuestion }],
            },
          ]
        : userQuestion;

    const makePayload = (model: string, withSearch: boolean) => ({
      model,
      system_instruction: buildSystemInstruction(withSearch),
      input: transcriptInput,
      store: false as const,
      ...(withSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
      generation_config: {
        thinking_level: 'minimal' as const,
      },
    });

    const isRateLimitErr = (err: unknown): boolean => {
      const message = err instanceof Error ? err.message : String(err ?? '');
      return /429|RESOURCE_EXHAUSTED|quota/i.test(message);
    };

    const mapAssistantError = (err: unknown): { status: number; error: string; code: string } => {
      const message = err instanceof Error ? err.message : 'Unexpected assistant error.';
      if (/429|RESOURCE_EXHAUSTED|quota/i.test(message)) {
        return {
          status: 429,
          error: 'Rate limit or quota reached for the Gemini API key. Please retry shortly.',
          code: 'RATE_LIMITED',
        };
      }
      if (/403|PERMISSION_DENIED|API_KEY_INVALID|401/i.test(message)) {
        return {
          status: 403,
          error: 'The configured Gemini API key could not be authorized. Please check Settings > Secrets.',
          code: 'AUTH_ERROR',
        };
      }
      return {
        status: 502,
        error: `AI Guide error: ${message}`,
        code: 'ASSISTANT_FAILED',
      };
    };

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const writeEvent = (payload: Record<string, unknown>) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        }
      };

      let webSearchFallback = requestedWebSearch && inSearchCooldown;
      writeEvent({
        type: 'status',
        phase: useWebSearch ? 'searching' : 'writing',
        ...(webSearchFallback ? { webSearchFallback: true } : {}),
      });

      const runStream = async (model: string, withSearch: boolean) => {
        let fullReply = '';
        const collectedSteps: unknown[] = [];
        let completedSteps: unknown[] = [];

        const stream = await ai.interactions.create({
          ...makePayload(model, withSearch),
          stream: true,
        });

        for await (const rawEvent of stream as AsyncIterable<Record<string, unknown>>) {
          const eventType = String(rawEvent.event_type ?? '');

          if (eventType === 'step.start' && rawEvent.step && typeof rawEvent.step === 'object') {
            const step = rawEvent.step as Record<string, unknown>;
            if (step.type === 'google_search_call') {
              writeEvent({ type: 'status', phase: 'searching' });
            } else if (step.type === 'thought') {
              writeEvent({ type: 'status', phase: 'thinking' });
            } else if (step.type === 'model_output') {
              writeEvent({ type: 'status', phase: 'writing' });
            }
          } else if (eventType === 'step.delta' && rawEvent.delta && typeof rawEvent.delta === 'object') {
            const delta = rawEvent.delta as Record<string, unknown>;
            if (delta.type === 'text' && typeof delta.text === 'string' && delta.text) {
              fullReply += delta.text;
              writeEvent({ type: 'delta', text: delta.text });
            }
          } else if (eventType === 'step.stop' && rawEvent.step && typeof rawEvent.step === 'object') {
            collectedSteps.push(rawEvent.step);
            const step = rawEvent.step as Record<string, unknown>;
            if (step.type === 'google_search_result' || step.type === 'google_search_call') {
              const partial = extractGroundingMetadata(collectedSteps);
              if (partial.sources.length > 0 || partial.searchQueries.length > 0) {
                writeEvent({
                  type: 'sources',
                  sources: partial.sources,
                  searchQueries: partial.searchQueries,
                });
              }
            }
          } else if (
            eventType === 'interaction.completed' &&
            rawEvent.interaction &&
            typeof rawEvent.interaction === 'object'
          ) {
            const interactionObj = rawEvent.interaction as Record<string, unknown>;
            if (Array.isArray(interactionObj.steps)) {
              completedSteps = interactionObj.steps;
            }
          }
        }

        return {
          reply: fullReply.trim(),
          steps: completedSteps.length > 0 ? completedSteps : collectedSteps,
        };
      };

      try {
        let outcome: { reply: string; steps: unknown[] } | null = null;
        try {
          outcome = await runStream(MODEL_NAME, useWebSearch);
        } catch (firstErr) {
          if (!isRateLimitErr(firstErr)) throw firstErr;

          if (useWebSearch) {
            // Remember quota cooldown for 5 min so subsequent chats respond instantly
            webSearchQuotaCooldownUntil = Date.now() + 5 * 60_000;
            webSearchFallback = true;
            writeEvent({ type: 'status', phase: 'writing', webSearchFallback: true });
          }

          try {
            outcome = await runStream(MODEL_NAME, false);
          } catch (secondErr) {
            if (!isRateLimitErr(secondErr)) throw secondErr;
            // Fast free-tier model fallback if gemini-helium is temporarily rate-limited
            outcome = await runStream('gemini-3.5-flash-lite', false);
          }
        }

        if (!outcome || !outcome.reply) {
          writeEvent({
            type: 'error',
            error: 'The AI Guide returned an empty answer. Please try asking again.',
            code: 'EMPTY_RESPONSE',
          });
        } else {
          const grounding = extractGroundingMetadata(outcome.steps);
          const elapsedMs = Date.now() - startedAt;
          writeEvent({
            type: 'done',
            reply: outcome.reply,
            sources: grounding.sources,
            searchQueries: grounding.searchQueries,
            elapsedMs,
            ...(webSearchFallback ? { webSearchFallback: true } : {}),
          });
        }
      } catch (err) {
        const mapped = mapAssistantError(err);
        console.error('[/api/ai-assistant?stream=1] error:', mapped.error);
        writeEvent({ type: 'error', error: mapped.error, code: mapped.code });
      } finally {
        if (!res.writableEnded) {
          res.end();
        }
      }
      return;
    }

    try {
      let webSearchFallback = requestedWebSearch && inSearchCooldown;
      let interaction;
      try {
        interaction = await ai.interactions.create(makePayload(MODEL_NAME, useWebSearch));
      } catch (firstErr) {
        if (!isRateLimitErr(firstErr)) throw firstErr;
        if (useWebSearch) {
          webSearchQuotaCooldownUntil = Date.now() + 5 * 60_000;
          webSearchFallback = true;
        }
        try {
          interaction = await ai.interactions.create(makePayload(MODEL_NAME, false));
        } catch (secondErr) {
          if (!isRateLimitErr(secondErr)) throw secondErr;
          interaction = await ai.interactions.create(makePayload('gemini-3.5-flash-lite', false));
        }
      }

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'The AI Guide returned an empty answer. Please try asking again.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      const grounding = extractGroundingMetadata(
        Array.isArray(interaction.steps) ? interaction.steps : []
      );
      res.json({
        reply,
        sources: grounding.sources,
        searchQueries: grounding.searchQueries,
        elapsedMs: Date.now() - startedAt,
        ...(webSearchFallback ? { webSearchFallback: true } : {}),
      });
    } catch (err) {
      const mapped = mapAssistantError(err);
      console.error('[/api/ai-assistant] error:', mapped.error);
      res.status(mapped.status).json({ error: mapped.error, code: mapped.code });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req: Request, res: Response, next) => {
      try {
        const url = req.originalUrl;
        const templatePath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pariksha Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
