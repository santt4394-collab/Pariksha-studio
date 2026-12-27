import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_BOOKS_ID,
  QUIZ_COUNT_OPTIONS,
  formatPaperAsPlainText,
  getBlueprint,
  getBookChapterList,
  getBookLabel,
  getBooksForSelection,
  getChaptersForSelection,
  getDefaultBookForSelection,
  getSubjectCode,
  getSubjectsForClass,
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

