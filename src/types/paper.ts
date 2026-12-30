export type ClassLevel = '9' | '10' | '11' | '12';

export type PaperLanguage = 'English' | 'Hindi' | 'Bilingual';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export type TotalMarksOption = number;

export type PresetTotalMarks = 20 | 40 | 80;

export type QuizCountOption = 5 | 10 | 15 | 20;

export type PdfExportMode = 'student' | 'answer-key' | 'combined';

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

export interface CustomSectionSpec {
  code: 'A' | 'B' | 'C' | 'D';
  enabled: boolean;
  count: number;
  marksPerQuestion: number;
}

export interface CustomBlueprintConfig {
  enabled: boolean;
  timeAllowedMinutes: number;
  sections: CustomSectionSpec[];
}

export interface SchoolHeaderConfig {
  schoolName: string;
  examTitle: string;
  examDate: string;
  includeRollNo: boolean;
  includeName: boolean;
  includeSetCode: boolean;
  setCode?: string;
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
  customBlueprint?: CustomBlueprintConfig;
  schoolHeader?: SchoolHeaderConfig;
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

export interface LocalQuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  boardId: string;
  boardName: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  difficulty: DifficultyLevel;
  score: number;
  totalQuestions: number;
  percentage: number;
  timeSpentSeconds?: number;
  completedAt: string;
}

export interface ChapterMasteryStat {
  key: string;
  boardId: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  chapter: string;
  attempted: number;
  correct: number;
  lastAttemptAt: string;
}

export type AssistantMode = 'general' | 'pyq' | 'syllabus' | 'explain' | 'plan';

export interface AssistantSource {
  title: string;
  url: string;
  domain?: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  sources?: AssistantSource[];
  searchQueries?: string[];
  mode?: AssistantMode;
  elapsedMs?: number;
  webSearchFallback?: boolean;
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
  savedAt?: string;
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
  timeAllowedMinutes: number;
  totalQuestions: number;
  sections: BlueprintSection[];
}

export interface SubQuestion {
  label: string;
  text: string;
  textHi?: string;
  marks: number;
  answer: string;
  answerHi?: string;
}

export interface QuestionItem {
  number: number;
  marks: number;
  question: string;
  questionHi?: string;
  options?: string[];
  optionsHi?: string[];
  correctOption?: string;
  passage?: string;
  passageHi?: string;
  subQuestions?: SubQuestion[];
  answer: string;
  answerHi?: string;
  markingPoints?: string[];
  internalChoice?: string;
  internalChoiceHi?: string;
  chapter?: string;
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
  schoolHeader?: SchoolHeaderConfig;
  generalInstructions: string[];
  sections: PaperSection[];
  createdAt: string;
  isSample?: boolean;
}
