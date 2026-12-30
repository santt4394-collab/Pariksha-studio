import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_BOOKS_ID,
  QUIZ_COUNT_OPTIONS,
  buildCustomBlueprint,
  computeWeakChapters,
  formatPaperAsPlainText,
  getBlueprint,
  getBookChapterList,
  getBookLabel,
  getBooksForSelection,
  getChaptersForSelection,
  getDefaultBookForSelection,
  getEffectiveBlueprint,
  getSubjectCode,
  getSubjectsForClass,
  hasBoardSpecificSyllabus,
  parseTimeAllowedToMinutes,
  recalculatePaperTotals,
  summarizeSelectedChapters,
  toggleChapterSelection,
  validatePaperConfig,
} from './paperLogic';
import { INDIAN_BOARDS, getBoardById } from '../data/boards';
import { ALL_CHAPTERS_OPTION } from '../data/syllabus';
import { SAMPLE_QUESTION_PAPER } from '../data/samplePaper';

test('getSubjectsForClass returns Class 9 new subjects including Sanskrit and exact 10-12 lists', () => {
  assert.deepEqual(getSubjectsForClass('9'), [
    'Science',
    'Maths',
    'SST',
    'English',
    'Hindi',
    'Sanskrit',
  ]);
  assert.deepEqual(getSubjectsForClass('10'), ['Science', 'Maths', 'SST', 'English', 'Hindi']);
  assert.deepEqual(getSubjectsForClass('11'), [
    'Physics',
    'Chemistry',
    'Biology',
    'Maths',
    'Accountancy',
    'Economics',
    'History',
    'Political Science',
  ]);
  assert.deepEqual(getSubjectsForClass('12'), [
    'Physics',
    'Chemistry',
    'Biology',
    'Maths',
    'Accountancy',
    'Economics',
    'History',
    'Political Science',
  ]);
});

test('Class 9 new NCERT textbooks (Exploration, Ganita Manjari, Understanding Society, Kaveri, Ganga, Sharada, Iravati) load accurate chapters', () => {
  // Science - Exploration
  const sciBooks = getBooksForSelection('9', 'Science');
  assert.equal(sciBooks[0].id, 'exploration');
  const sciChapters = getChaptersForSelection('9', 'Science', 'exploration');
  assert.equal(sciChapters[0], ALL_CHAPTERS_OPTION);
  assert.ok(sciChapters.some((c) => c.includes('Cell: The Building Block of Life')));
  assert.ok(sciChapters.some((c) => c.includes('Earth as a System')));

  // Maths - Ganita Manjari Part 1 & Part 2
  const mathBooks = getBooksForSelection('9', 'Maths');
  assert.deepEqual(
    mathBooks.map((b) => b.id),
    ['ganita-manjari-1', 'ganita-manjari-2']
  );
  assert.equal(getDefaultBookForSelection('9', 'Maths'), ALL_BOOKS_ID);
  const mathPart1 = getChaptersForSelection('9', 'Maths', 'ganita-manjari-1');
  const mathPart2 = getChaptersForSelection('9', 'Maths', 'ganita-manjari-2');
  const mathAll = getChaptersForSelection('9', 'Maths', ALL_BOOKS_ID);
  assert.ok(mathPart1.some((c) => c.includes('Orienting Yourself')));
  assert.equal(mathPart1.some((c) => c.includes('Quadrilaterals')), false);
  assert.ok(mathPart2.some((c) => c.includes('Quadrilaterals')));
  assert.ok(mathPart2.some((c) => c.includes('The World of Algorithms')));
  assert.equal(mathAll.length - 1, mathPart1.length - 1 + (mathPart2.length - 1));

  // SST - Understanding Society: India and Beyond Part 1 & Part 2
  const sstPart1 = getChaptersForSelection('9', 'SST', 'understanding-society-1');
  const sstPart2 = getChaptersForSelection('9', 'SST', 'understanding-society-2');
  assert.ok(sstPart1.some((c) => c.includes('The Price Puzzle')));
  assert.ok(sstPart2.some((c) => c.includes('From Ideas to Startups')));
  assert.ok(getBookLabel('9', 'SST', ALL_BOOKS_ID)?.includes('Understanding Society'));

  // English - Kaveri
  const engChapters = getChaptersForSelection('9', 'English', 'kaveri');
  assert.ok(engChapters.some((c) => c.includes('How I Taught My Grandmother to Read')));
  assert.ok(engChapters.some((c) => c.includes('Nine Gold Medals')));

  // Hindi - Ganga
  const hinChapters = getChaptersForSelection('9', 'Hindi', 'ganga');
  assert.ok(hinChapters.some((c) => c.includes('आखिरी चट्टान तक')));
  assert.ok(hinChapters.some((c) => c.includes('झाँसी की रानी')));

  // Sanskrit - Sharada & Iravati
  assert.equal(getDefaultBookForSelection('9', 'Sanskrit'), 'sharada');
  const sharada = getChaptersForSelection('9', 'Sanskrit', 'sharada');
  const iravati = getChaptersForSelection('9', 'Sanskrit', 'iravati');
  assert.ok(sharada.some((c) => c.includes('सत्यं शिवं सुन्दरं संस्कृतम्')));
  assert.ok(sharada.some((c) => c.includes('कृतकबुद्धिः')));
  assert.ok(iravati.some((c) => c.includes('अहं नमामि मातरम्')));
  assert.ok(iravati.some((c) => c.includes('आर्यभटः')));
});

test('getChaptersForSelection retains Class 10 and Class 12 chapters accurately', () => {
  const sci10 = getChaptersForSelection('10', 'Science');
  assert.ok(sci10.includes('Light – Reflection and Refraction'));

  const phy12 = getChaptersForSelection('12', 'Physics');
  assert.ok(phy12.includes('Electrostatic Potential and Capacitance'));
});

test('getBlueprint section totals strictly equal totalMarks (20, 40, 80)', () => {
  for (const marks of [20, 40, 80] as const) {
    const bp = getBlueprint(marks);
    const sumMarks = bp.sections.reduce((acc, s) => acc + s.totalMarks, 0);
    const sumQuestions = bp.sections.reduce((acc, s) => acc + s.count, 0);
    assert.equal(sumMarks, marks);
    assert.equal(sumQuestions, bp.totalQuestions);
    for (const section of bp.sections) {
      assert.equal(section.count * section.marksPerQuestion, section.totalMarks);
    }
  }
});

test('validatePaperConfig checks Sanskrit and rejects invalid class/subject/book pairs', () => {
  assert.equal(
    validatePaperConfig({
      classLevel: '9',
      subject: 'Sanskrit',
      book: 'iravati',
      language: 'Hindi',
      difficulty: 'Medium',
      totalMarks: 40,
    }).valid,
    true
  );

  assert.equal(
    validatePaperConfig({
      classLevel: '9',
      subject: 'Sanskrit',
      book: 'ganita-manjari-1',
      language: 'English',
      difficulty: 'Easy',
      totalMarks: 20,
    }).valid,
    false
  );

  assert.equal(
    validatePaperConfig({
      classLevel: '10',
      subject: 'Accountancy',
      language: 'English',
      difficulty: 'Medium',
      totalMarks: 40,
    }).valid,
    false
  );
});

test('getSubjectCode maps CBSE codes properly including Class 9 Sanskrit (122)', () => {
  assert.equal(getSubjectCode('9', 'Sanskrit'), '122');
  assert.equal(getSubjectCode('10', 'Science'), '086');
  assert.equal(getSubjectCode('12', 'Physics'), '042');
});

test('formatPaperAsPlainText includes bookLabel and toggles answer key cleanly', () => {
  const withBook = {
    ...SAMPLE_QUESTION_PAPER,
    bookLabel: 'Ganita Manjari — Part 1',
  };
  const withoutKey = formatPaperAsPlainText(withBook, false);
  const withKey = formatPaperAsPlainText(withBook, true);

  assert.ok(withoutKey.includes('Textbook: Ganita Manjari — Part 1'));
  assert.equal(withoutKey.includes('Answer: (b) Virtual, erect and diminished'), false);
  assert.ok(withKey.includes('Answer: (b) Virtual, erect and diminished'));
});

test('multi-chapter helpers support selecting the entire book at once and toggling individual chapters', () => {
  const sci9 = getBookChapterList('9', 'Science', 'exploration');
  assert.equal(sci9.length, 13);
  assert.equal(summarizeSelectedChapters(sci9, sci9), 'Entire Book (13 chapters)');

  const oneLess = toggleChapterSelection(sci9, sci9[0]);
  assert.equal(oneLess.length, 12);
  assert.equal(summarizeSelectedChapters(oneLess, sci9), '12 of 13 chapters selected');

  const addedBack = toggleChapterSelection(oneLess, sci9[0]);
  assert.equal(addedBack.length, 13);
  assert.equal(summarizeSelectedChapters(addedBack, sci9), 'Entire Book (13 chapters)');

  assert.equal(summarizeSelectedChapters([sci9[2]], sci9), sci9[2]);

  const multiText = formatPaperAsPlainText(
    {
      ...SAMPLE_QUESTION_PAPER,
      selectedChapters: [sci9[0], sci9[1]],
    },
    false
  );
  assert.ok(multiText.includes(`Chapters Covered (2): ${sci9[0]}; ${sci9[1]}`));
});

test('INDIAN_BOARDS includes major national & state boards including UP Board with unique IDs and valid URLs', () => {
  const ids = INDIAN_BOARDS.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const required of ['cbse', 'cisce', 'nios', 'upmsp', 'bseb', 'rbse', 'mpbse', 'msbshse', 'tnbse', 'wbbse']) {
    assert.ok(ids.includes(required), `Missing board ${required}`);
  }
  for (const board of INDIAN_BOARDS) {
    assert.ok(board.portalUrl.startsWith('https://'), `Invalid URL for ${board.id}`);
  }

  const upBoard = getBoardById('upmsp');
  assert.equal(upBoard.shortName, 'UP Board');
  assert.equal(upBoard.region, 'Uttar Pradesh');

  assert.equal(
    validatePaperConfig({
      boardId: 'upmsp',
      classLevel: '9',
      subject: 'Science',
      language: 'Hindi',
      difficulty: 'Medium',
      totalMarks: 40,
    }).valid,
    true
  );

  assert.equal(
    validatePaperConfig({
      boardId: 'unknown-board-xyz',
      classLevel: '9',
      subject: 'Science',
      language: 'English',
      difficulty: 'Medium',
      totalMarks: 40,
    }).valid,
    false
  );

  const upText = formatPaperAsPlainText(
    {
      ...SAMPLE_QUESTION_PAPER,
      boardId: 'upmsp',
      boardName: 'UP Board',
    },
    false
  );
  assert.ok(upText.includes('Board: UP Board'));

  assert.deepEqual(QUIZ_COUNT_OPTIONS, [5, 10, 15, 20]);
});

test('board-wise syllabi return distinct books/chapters for major boards and fall back cleanly', () => {
  assert.equal(hasBoardSpecificSyllabus('cisce', '10', 'Science'), true);
  assert.equal(hasBoardSpecificSyllabus('upmsp', '9', 'Science'), true);
  assert.equal(hasBoardSpecificSyllabus('upmsp', '10', 'Hindi'), true);
  assert.equal(hasBoardSpecificSyllabus('msbshse', '10', 'Science'), true);
  assert.equal(hasBoardSpecificSyllabus('bseb', '10', 'Science'), true);
  assert.equal(hasBoardSpecificSyllabus('cbse', '9', 'Science'), false);

  const icseSci10 = getBooksForSelection('10', 'Science', 'cisce');
  const cbseSci10 = getBooksForSelection('10', 'Science', 'cbse');
  assert.ok(icseSci10.length > 0);
  assert.notEqual(icseSci10[0]?.label, cbseSci10[0]?.label);

  const upChapters9 = getBookChapterList('9', 'Science', undefined, 'upmsp');
  const mhChapters = getBookChapterList('10', 'Science', undefined, 'msbshse');
  assert.ok(upChapters9.length > 0);
  assert.ok(mhChapters.length > 0);
  assert.notDeepEqual(upChapters9, mhChapters);

  // Unmapped combination falls back cleanly to CBSE/NCERT chapters
  const fallbackChapters = getBookChapterList('12', 'Accountancy', undefined, 'bseb');
  const cbseFallback = getBookChapterList('12', 'Accountancy', undefined, 'cbse');
  assert.deepEqual(fallbackChapters, cbseFallback);
});

test('buildCustomBlueprint, getEffectiveBlueprint, and validatePaperConfig handle custom marks (35, 50, 100)', () => {
  const custom50 = {
    enabled: true,
    timeAllowedMinutes: 90,
    sections: [
      { code: 'A' as const, enabled: true, count: 10, marksPerQuestion: 1 },
      { code: 'B' as const, enabled: true, count: 5, marksPerQuestion: 2 },
      { code: 'C' as const, enabled: true, count: 5, marksPerQuestion: 4 },
      { code: 'D' as const, enabled: true, count: 2, marksPerQuestion: 5 },
    ],
  };
  const bp = buildCustomBlueprint(custom50);
  assert.equal(bp.totalMarks, 50);
  assert.equal(bp.totalQuestions, 22);
  assert.equal(bp.timeAllowedMinutes, 90);
  assert.equal(bp.timeAllowed, '1 Hr 30 Min');

  const effective = getEffectiveBlueprint(40, custom50);
  assert.equal(effective.totalMarks, 50);

  assert.equal(
    validatePaperConfig({
      boardId: 'cbse',
      classLevel: '10',
      subject: 'Science',
      language: 'Bilingual',
      difficulty: 'Medium',
      totalMarks: 50,
      customBlueprint: custom50,
    }).valid,
    true
  );

  // Invalid custom blueprint with no enabled sections
  assert.equal(
    validatePaperConfig({
      boardId: 'cbse',
      classLevel: '10',
      subject: 'Science',
      language: 'English',
      difficulty: 'Medium',
      totalMarks: 50,
      customBlueprint: {
        enabled: true,
        timeAllowedMinutes: 60,
        sections: [{ code: 'A', enabled: false, count: 5, marksPerQuestion: 1 }],
      },
    }).valid,
    false
  );
});

test('recalculatePaperTotals accurately updates maxMarks and section marksSummary', () => {
  const modified = {
    ...SAMPLE_QUESTION_PAPER,
    sections: SAMPLE_QUESTION_PAPER.sections.map((sec, idx) =>
      idx === 0
        ? {
            ...sec,
            questions: sec.questions.map((q, qi) => (qi === 0 ? { ...q, marks: 3 } : q)),
          }
        : sec
    ),
  };
  const expectedSum = modified.sections.reduce(
    (sum, s) => sum + s.questions.reduce((qs, q) => qs + q.marks, 0),
    0
  );
  const recalculated = recalculatePaperTotals(modified);
  assert.equal(recalculated.maxMarks, expectedSum);
  assert.equal(recalculated.maxMarks, SAMPLE_QUESTION_PAPER.maxMarks + 2);
});

test('formatPaperAsPlainText renders custom schoolHeader and bilingual Hindi lines', () => {
  const bilingualPaper = {
    ...SAMPLE_QUESTION_PAPER,
    language: 'Bilingual' as const,
    schoolHeader: {
      schoolName: 'Sunrise Public School',
      examTitle: 'Mid-Term Examination 2026',
      examDate: '2026-09-15',
      includeRollNo: true,
      includeName: true,
      includeSetCode: true,
      setCode: 'B',
    },
    sections: [
      {
        ...SAMPLE_QUESTION_PAPER.sections[0],
        questions: [
          {
            ...SAMPLE_QUESTION_PAPER.sections[0].questions[0],
            questionHi: 'एक अवतल दर्पण की फोकस दूरी क्या है?',
            optionsHi: ['(अ) धनात्मक', '(ब) ऋणात्मक', '(स) शून्य', '(द) अनंत'],
            answerHi: '(ब) ऋणात्मक',
          },
        ],
      },
    ],
  };

  const out = formatPaperAsPlainText(bilingualPaper, true);
  assert.ok(out.includes('SUNRISE PUBLIC SCHOOL'));
  assert.ok(out.includes('Mid-Term Examination 2026'));
  assert.ok(out.includes('Date: 2026-09-15'));
  assert.ok(out.includes('Set: B'));
  assert.ok(out.includes('Roll No.:'));
  assert.ok(out.includes('Name:'));
  assert.ok(out.includes('[हिं] एक अवतल दर्पण की फोकस दूरी क्या है?'));
  assert.ok(out.includes('उत्तर: (ब) ऋणात्मक'));
});

test('computeWeakChapters ranks lowest accuracy first and parseTimeAllowedToMinutes handles formats', () => {
  const ranked = computeWeakChapters([
    {
      key: 'a',
      boardId: 'cbse',
      classLevel: '10',
      subject: 'Science',
      chapter: 'Electricity',
      attempted: 10,
      correct: 8,
      lastAttemptAt: '2026-01-01',
    },
    {
      key: 'b',
      boardId: 'cbse',
      classLevel: '10',
      subject: 'Science',
      chapter: 'Light',
      attempted: 10,
      correct: 3,
      lastAttemptAt: '2026-01-02',
    },
    {
      key: 'c',
      boardId: 'cbse',
      classLevel: '10',
      subject: 'Science',
      chapter: 'Carbon Compounds',
      attempted: 5,
      correct: 3,
      lastAttemptAt: '2026-01-03',
    },
  ]);

  assert.equal(ranked[0].chapter, 'Light');
  assert.equal(ranked[0].accuracy, 30);
  assert.equal(ranked[1].chapter, 'Carbon Compounds');
  assert.equal(ranked[1].accuracy, 60);
  assert.equal(ranked[2].chapter, 'Electricity');
  assert.equal(ranked[2].accuracy, 80);

  assert.equal(parseTimeAllowedToMinutes('3 Hrs'), 180);
  assert.equal(parseTimeAllowedToMinutes('1 Hr 30 Min'), 90);
  assert.equal(parseTimeAllowedToMinutes('45 Min'), 45);
  assert.equal(parseTimeAllowedToMinutes('1 घंटा 30 मिनट'), 90);
  assert.equal(parseTimeAllowedToMinutes(undefined), 45);
});


