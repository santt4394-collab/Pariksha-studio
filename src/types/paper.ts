export type ClassLevel = '9' | '10' | '11' | '12';

export type PaperLanguage = 'English' | 'Hindi';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export type TotalMarksOption = 20 | 40 | 80;

export type QuizCountOption = 5 | 10 | 15 | 20;

export type AppTab = 'paper' | 'quiz' | 'pdf' | 'assistant';

export interface EducationBoard {
  id: string;
  name: string;
  shortName: string;
  category: 'National' | 'State';
  region: string;
  patternNote: string;
  usesNcertCore: boolean;
  portalUrl: string;
  syllabusNote?: string;
}

export type SubjectName =
  | 'Science'
  | 'Maths'
  | 'SST'
  | 'English'
  | 'Hindi'
  | 'Sanskrit'
  | 'Physics'
  | 'Chemistry'
  | 'Biology'
  | 'Accountancy'
  | 'Economics'
  | 'History'
  | 'Political Science';

export interface BookOption {
  id: string;
  label: string;
  shortLabel: string;
  chapters: string[];
  pdfPortalUrl?: string;
}

export interface PaperConfig {
  boardId: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  book?: string;
  chapter: string;
  selectedChapters?: string[];
  customTopic: string;
  language: PaperLanguage;
  difficulty: DifficultyLevel;
  totalMarks: TotalMarksOption;
}

export interface QuizQuestion {
  number: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic?: string;
}

export interface QuizSet {
  id: string;
  quizTitle: string;
  boardId: string;
  boardName: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  bookLabel?: string;
  chapterSummary: string;
  language: PaperLanguage;
  difficulty: DifficultyLevel;
  questions: QuizQuestion[];
  createdAt: string;
  isSample?: boolean;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export interface ChapterNotes {
  chapterTitle: string;
  overview: string;
  keyConcepts: string[];
  formulasOrTerms: string[];
  importantQuestions: Array<{
    question: string;
    marks: number;
    hint: string;
  }>;
  examTip: string;
}

export interface BlueprintSection {
  code: 'A' | 'B' | 'C' | 'D';
  title: string;
  hindiTitle: string;
  questionType: 'MCQ' | 'Short Answer' | 'Long Answer' | 'Case-Based';
  count: number;
  marksPerQuestion: number;
  totalMarks: number;
  description: string;
}

export interface PaperBlueprint {
  totalMarks: TotalMarksOption;
  timeAllowed: string;
  timeAllowedHindi: string;
  totalQuestions: number;
  sections: BlueprintSection[];
}

export interface SubQuestion {
  label: string;
  text: string;
  marks: number;
  answer: string;
}

export interface QuestionItem {
  number: number;
  marks: number;
  question: string;
  options?: string[];
  correctOption?: string;
  passage?: string;
  subQuestions?: SubQuestion[];
  answer: string;
  markingPoints?: string[];
  internalChoice?: string;
}

export interface PaperSection {
  code: 'A' | 'B' | 'C' | 'D';
  title: string;
  instruction: string;
  marksSummary: string;
  type: 'MCQ' | 'Short Answer' | 'Long Answer' | 'Case-Based';
  questions: QuestionItem[];
}

export interface QuestionPaper {
  id: string;
  paperTitle: string;
  boardId?: string;
  boardName?: string;
  boardSubtitle: string;
  subjectCode: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  book?: string;
  bookLabel?: string;
  chapter: string;
  selectedChapters?: string[];
  customTopic: string;
  language: PaperLanguage;
  difficulty: DifficultyLevel;
  timeAllowed: string;
  maxMarks: TotalMarksOption;
  generalInstructions: string[];
  sections: PaperSection[];
  createdAt: string;
  isSample?: boolean;
}
