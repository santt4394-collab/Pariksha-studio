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
  getSubjectCode,
  summarizeSelectedChapters,
  validatePaperConfig,
} from './src/utils/paperLogic.ts';
import type {
  AssistantMessage,
  ChapterNotes,
  ClassLevel,
  PaperConfig,
  QuestionPaper,
  QuizCountOption,
  QuizSet,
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

function registerPdfFonts(doc: PDFKit.PDFDocument) {
  const hasLatin = fs.existsSync(LATIN_REG) && fs.existsSync(LATIN_BOLD);
  const hasDeva = fs.existsSync(DEVA_REG) && fs.existsSync(DEVA_BOLD);

  if (hasLatin) {
    doc.registerFont('Latin', LATIN_REG);
    doc.registerFont('LatinBold', LATIN_BOLD);
  }
  if (hasDeva) {
    doc.registerFont('Deva', DEVA_REG);
    doc.registerFont('DevaBold', DEVA_BOLD);
  }

  return {
    pick: (text: string, bold = false) => {
      const isDeva = HAS_DEVANAGARI_REGEX.test(text);
      if (isDeva && hasDeva) return bold ? 'DevaBold' : 'Deva';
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
    getBookLabel(req.classLevel, req.subject, req.book) ??
    `Class ${req.classLevel} ${req.subject} Textbook`;
  const allChapters = getBookChapterList(req.classLevel, req.subject, req.book);
  const focusedChapters =
    req.chapter && allChapters.includes(req.chapter) ? [req.chapter] : allChapters;
  const bp40 = getBlueprint(40);
  const bp80 = getBlueprint(80);

  const doc = new PDFDocument({
    size: 'A4',
    margin: 48,
    bufferPages: true,
    info: {
      Title: `${board.shortName} Class ${req.classLevel} ${req.subject} — ${bookLabel}`,
      Author: 'Pariksha Studio',
      Subject: `${board.name} Syllabus & Chapter Book`,
    },
  });

  const fonts = registerPdfFonts(doc);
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

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const paperJsonSchema = {
  type: 'object',
  properties: {
    paperTitle: {
      type: 'string',
      description: 'Clean formal CBSE exam title reflecting the subject and chapter or topic.',
    },
    boardSubtitle: {
      type: 'string',
      description: 'Short subtitle e.g. CBSE Pattern · NCERT Curriculum.',
    },
    generalInstructions: {
      type: 'array',
      items: { type: 'string' },
      description: '4 to 5 concise exam instructions matching the paper language.',
    },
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
                options: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'For MCQ questions only: 4 options prefixed with (a), (b), (c), (d).',
                },
                correctOption: {
                  type: 'string',
                  description: 'For MCQ questions only: e.g. (a), (b), (c), or (d).',
                },
                passage: {
                  type: 'string',
                  description: 'For Case-Based questions only: 70-120 word realistic source passage.',
                },
                subQuestions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      label: { type: 'string' },
                      text: { type: 'string' },
                      marks: { type: 'integer' },
                      answer: { type: 'string' },
                    },
                    required: ['label', 'text', 'marks', 'answer'],
                  },
                },
                internalChoice: {
                  type: 'string',
                  description: 'Optional alternative question for 1 or 2 Long Answer items.',
                },
                answer: {
                  type: 'string',
                  description: 'Accurate, complete model answer or worked solution.',
                },
                markingPoints: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Optional concise marking scheme breakdown points.',
                },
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
  const blueprint = getBlueprint(config.totalMarks);
  const subjectCode = getSubjectCode(config.classLevel, config.subject);
  const sectionSpec = blueprint.sections
    .map(
      (s) =>
        `- Section ${s.code} (${s.questionType}): exactly ${s.count} question(s), ${s.marksPerQuestion} mark(s) each (total ${s.totalMarks} marks). Title hint: "${
          config.language === 'Hindi' ? s.hindiTitle : s.title
        }".`
    )
    .join('\n');

  const allBookChapters = getBookChapterList(config.classLevel, config.subject, config.book);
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

  return `Create a strictly authentic ${board.name} Board-pattern Question Paper with complete Answer Key & Marking Scheme.

Paper Parameters:
- Board: ${board.name} (${board.region})
- Class: Class ${config.classLevel}${config.classLevel === '9' && board.usesNcertCore ? ' (New NEP 2020 / NCF-SE 2023 NCERT syllabus where applicable)' : ''}
- Subject: ${config.subject} (Subject Code: ${subjectCode})
- Language: ${config.language} ${
    config.language === 'Hindi'
      ? '(Write ALL titles, instructions, questions, options, passages, sub-questions, answers, and marking points in clear, academic Devanagari Hindi! Keep standard symbols/numbers/SI units readable.)'
      : '(Write ALL text in clear, formal academic English, except Devanagari passages/terms when the subject is Hindi or Sanskrit.)'
  }${sanskritNote}
- Difficulty Level: ${config.difficulty} ${
    config.difficulty === 'Easy'
      ? '(Focus on direct textbook recall, straightforward definitions, basic one-step applications.)'
      : config.difficulty === 'Hard'
        ? '(Include HOTS, multi-step numericals/derivations, assertion-reason, and analytical synthesis.)'
        : '(Balanced mix of competency-based, application, and standard board questions.)'
  }
- Maximum Marks: ${config.totalMarks}
- Time Allowed: ${config.language === 'Hindi' ? blueprint.timeAllowedHindi : blueprint.timeAllowed}
${focusLines}

Exact Section Blueprint (STRICTLY follow these counts and marks so the total sums to ${config.totalMarks}):
${sectionSpec}

Quality Requirements:
1. Number questions sequentially across all sections from 1 to ${blueprint.totalQuestions}.
2. Every MCQ in Section A MUST include exactly 4 plausible options formatted as "(a) ...", "(b) ...", "(c) ...", "(d) ...", a matching "correctOption", and a brief explanation in "answer".
3. Short Answer questions (Section B) and Long Answer questions (Section C) must include accurate, well-structured model answers and 2–4 concise "markingPoints".
4. Add an "internalChoice" (alternative OR question) on at least one Section C Long Answer question.
5. Case-Based questions (Section D) must include a rich, realistic "passage" (80–120 words) and "subQuestions" whose marks sum precisely to that question's marks (${blueprint.sections[3].marksPerQuestion} marks).
6. For Mathematics, Physics, Chemistry, and Accountancy, use clean Unicode math/chemical symbols (e.g., ×, ÷, −, ², ³, √, π, θ, →, Δ, H₂O, CO₂, ₹) so the sheet prints cleanly without raw LaTeX delimiters like $.
7. Return valid JSON matching the requested schema.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/book-pdf', (req: Request, res: Response) => {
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
      const doc = createBookPdfDocument(pdfReq);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `${isDownload ? 'attachment' : 'inline'}; filename="${filename}"`
      );
      doc.pipe(res);
      doc.end();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'PDF generation failed.';
      console.error('[/api/book-pdf] error:', message);
      if (!res.headersSent) {
        res.status(500).json({ error: `Could not generate book PDF: ${message}` });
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
    const bookLabel = getBookLabel(classLevel, subject, body.book);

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
          thinking_level: 'low',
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

    const selectedChapters = Array.isArray(body.selectedChapters)
      ? body.selectedChapters.map((c) => String(c).trim()).filter(Boolean)
      : undefined;
    const allChapters = getBookChapterList(body.classLevel!, body.subject!, body.book);
    const chapterSummary = summarizeSelectedChapters(selectedChapters, allChapters);

    const board = getBoardById(body.boardId || DEFAULT_BOARD_ID);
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
      totalMarks: body.totalMarks!,
    };

    const blueprint = getBlueprint(config.totalMarks);
    const subjectCode = getSubjectCode(config.classLevel, config.subject);
    const bookLabel = getBookLabel(config.classLevel, config.subject, config.book);

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: `You are a senior Indian school board paper setter specializing in ${board.name}. Produce accurate, syllabus-aligned, error-free exam papers and complete marking schemes strictly following the requested board pattern (${board.patternNote}), selected chapters (including full-book coverage for final exams), marks distribution, and language.`,
        input: buildPrompt(config, bookLabel),
        store: false,
        generation_config: {
          thinking_level: config.totalMarks === 80 ? 'medium' : 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: paperJsonSchema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The AI returned an empty response. Please try generating again.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        paperTitle: string;
        boardSubtitle: string;
        generalInstructions: string[];
        sections: QuestionPaper['sections'];
      };

      const paper: QuestionPaper = {
        id: `${board.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        paperTitle: parsed.paperTitle,
        boardId: board.id,
        boardName: board.shortName,
        boardSubtitle: parsed.boardSubtitle || `${board.shortName} Pattern · ${board.usesNcertCore ? 'NCERT Curriculum' : `${board.region} Syllabus`}`,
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
        maxMarks: config.totalMarks,
        generalInstructions: Array.isArray(parsed.generalInstructions)
          ? parsed.generalInstructions
          : [],
        sections: Array.isArray(parsed.sections) ? parsed.sections : [],
        createdAt: new Date().toISOString(),
        isSample: false,
      };

      res.json({ paper });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected generation error.';
      console.error('[/api/generate-paper] error:', message);
      if (/429|RESOURCE_EXHAUSTED/i.test(message)) {
        res.status(429).json({
          error:
            'Rate limit or quota reached for the Gemini API key. Please retry shortly or update your API key in Settings > Secrets.',
          code: 'RATE_LIMITED',
        });
        return;
      }
      if (/403|PERMISSION_DENIED|API_KEY_INVALID|401/i.test(message)) {
        res.status(403).json({
          error:
            'The configured Gemini API key could not be authorized. Please verify it in Settings > Secrets.',
          code: 'AUTH_ERROR',
        });
        return;
      }
      res.status(502).json({
        error: `Could not generate question paper: ${message}`,
        code: 'GENERATION_FAILED',
      });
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
    const bookLabel = getBookLabel(classLevel, subject, body.book);
    const allChapters = getBookChapterList(classLevel, subject, body.book);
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
              options: {
                type: 'array',
                items: { type: 'string' },
                description: 'Exactly 4 distinct answer choices without (a)/(b) prefixes.',
              },
              correctIndex: {
                type: 'integer',
                description: 'Zero-based index of the single correct option (0, 1, 2, or 3).',
              },
              explanation: {
                type: 'string',
                description: 'Concise 1–2 sentence explanation of why the correct option is right.',
              },
              topic: {
                type: 'string',
                description: 'Short chapter or concept tag.',
              },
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
          thinking_level: 'low',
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

  app.post('/api/ai-assistant', async (req: Request, res: Response) => {
    const body = req.body as {
      question?: string;
      history?: Array<Pick<AssistantMessage, 'role' | 'text'>>;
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
    const bookLabel = getBookLabel(classLevel, subject, ctx.book);
    const chapters = Array.isArray(ctx.selectedChapters) && ctx.selectedChapters.length > 0
      ? ctx.selectedChapters
      : getBookChapterList(classLevel, subject, ctx.book);
    const language = ctx.language === 'Hindi' ? 'Hindi' : 'English';

    const systemInstruction = `You are a helpful, accurate Indian school board exam preparation AI Guide for Class 9–12 students and teachers.
Current Study Context:
- Education Board: ${board.name} (${board.patternNote})
- Class: Class ${classLevel}${classLevel === '9' && board.usesNcertCore ? ' (New NEP 2020 / NCF-SE 2023 NCERT syllabus where applicable)' : ''}
- Subject: ${subject}
- Textbook: ${bookLabel || `${board.shortName} Prescribed Textbook`}
- Selected Chapters (${chapters.length}): ${chapters.join(' | ')}
- Preferred Response Language: ${language === 'Hindi' ? 'Clear Devanagari Hindi (with standard English technical terms/symbols in brackets when helpful).' : 'Clear, structured English (keeping Devanagari terms/titles for Hindi and Sanskrit subjects).'}

Guidelines:
- Tailor every answer specifically to ${board.shortName} exam patterns and syllabus weightage.
- When asked about important topics from previous papers, highlight the most frequently tested concepts, high-weightage chapters, typical objective/short/long question patterns, and common mistakes students make.
- Keep responses concise, scannable, and well-structured using short headings (##), bold terms (**term**), and bullet points (- ). Avoid raw LaTeX delimiters like $.`;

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

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: systemInstruction,
        input: transcriptInput,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'The AI Guide returned an empty answer. Please try asking again.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected assistant error.';
      console.error('[/api/ai-assistant] error:', message);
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
        error: `AI Guide error: ${message}`,
        code: 'ASSISTANT_FAILED',
      });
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
