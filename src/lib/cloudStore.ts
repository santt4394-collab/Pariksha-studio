import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { ClassLevel, DifficultyLevel, PaperLanguage, QuestionPaper, QuizSet } from '../types/paper';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface CloudQuizAttempt {
  id: string;
  ownerId: string;
  quizTitle: string;
  boardId: string;
  boardName: string;
  classLevel: ClassLevel;
  subject: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  difficulty: DifficultyLevel;
  language: PaperLanguage;
  isSample: boolean;
  createdAt: string;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 120);
  return cleaned || `doc-${Date.now()}`;
}

function sanitizeBoardId(raw?: string): string {
  const cleaned = (raw || 'cbse')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40);
  return cleaned || 'cbse';
}

function clampString(raw: unknown, max: number, fallback = ''): string {
  const text = typeof raw === 'string' ? raw.trim() : fallback;
  return text.slice(0, max);
}

function formatTimestamp(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString();
  }
  if (typeof ts === 'string' && ts) return ts;
  return new Date().toISOString();
}

export async function ensureUserProfile(
  user: User,
  preferredBoardId: string,
  preferredClassLevel: ClassLevel
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeBoardId = sanitizeBoardId(preferredBoardId);
  const safeDisplayName = clampString(user.displayName || user.email || 'Student', 120, 'Student');
  const safeEmail = user.email ? clampString(user.email, 160) : undefined;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        ownerId: user.uid,
        displayName: safeDisplayName,
        preferredBoardId: safeBoardId,
        preferredClassLevel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safeEmail) payload.email = safeEmail;
      await setDoc(ref, payload);
    } else {
      const data = snap.data();
      if (
        data.preferredBoardId !== safeBoardId ||
        data.preferredClassLevel !== preferredClassLevel ||
        data.displayName !== safeDisplayName
      ) {
        const updatePayload: Record<string, unknown> = {
          displayName: safeDisplayName,
          preferredBoardId: safeBoardId,
          preferredClassLevel,
          updatedAt: serverTimestamp(),
        };
        if (safeEmail) updatePayload.email = safeEmail;
        await updateDoc(ref, updatePayload);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserPapers(uid: string): Promise<QuestionPaper[]> {
  const path = `users/${uid}/papers`;
  try {
    const q = query(collection(db, 'users', uid, 'papers'), where('ownerId', '==', uid), limit(25));
    const snap = await getDocs(q);
    const rows: QuestionPaper[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: String(data.id ?? docSnap.id),
        paperTitle: String(data.paperTitle ?? ''),
        boardId: data.boardId ? String(data.boardId) : 'cbse',
        boardName: data.boardName ? String(data.boardName) : 'CBSE',
        boardSubtitle: String(data.boardSubtitle ?? ''),
        subjectCode: String(data.subjectCode ?? ''),
        classLevel: (data.classLevel ?? '9') as ClassLevel,
        subject: String(data.subject ?? 'Science') as QuestionPaper['subject'],
        book: data.book ? String(data.book) : undefined,
        bookLabel: data.bookLabel ? String(data.bookLabel) : undefined,
        chapter: String(data.chapter ?? ''),
        customTopic: String(data.customTopic ?? ''),
        language: (data.language ?? 'English') as PaperLanguage,
        difficulty: (data.difficulty ?? 'Medium') as DifficultyLevel,
        timeAllowed: String(data.timeAllowed ?? ''),
        maxMarks: (data.maxMarks ?? 40) as QuestionPaper['maxMarks'],
        generalInstructions: Array.isArray(data.generalInstructions) ? data.generalInstructions : [],
        sections: Array.isArray(data.sections) ? data.sections : [],
        isSample: Boolean(data.isSample),
        createdAt: formatTimestamp(data.createdAt),
      };
    });
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserPaper(uid: string, paper: QuestionPaper): Promise<void> {
  const safeId = sanitizeId(paper.id);
  const path = `users/${uid}/papers/${safeId}`;
  const ref = doc(db, 'users', uid, 'papers', safeId);

  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    paperTitle: clampString(paper.paperTitle, 200, 'Question Paper'),
    boardId: sanitizeBoardId(paper.boardId),
    boardName: clampString(paper.boardName, 80, 'CBSE'),
    boardSubtitle: clampString(paper.boardSubtitle, 200, 'Board Pattern'),
    subjectCode: clampString(paper.subjectCode, 20, '086'),
    classLevel: paper.classLevel,
    subject: clampString(paper.subject, 40, 'Science'),
    chapter: clampString(paper.chapter, 200, 'Full Syllabus'),
    customTopic: clampString(paper.customTopic, 160, ''),
    language: paper.language,
    difficulty: paper.difficulty,
    timeAllowed: clampString(paper.timeAllowed, 40, '1 Hr 30 Min'),
    maxMarks: paper.maxMarks,
    generalInstructions: (paper.generalInstructions ?? []).slice(0, 10).map((s) => String(s).slice(0, 400)),
    sections: (paper.sections ?? []).slice(0, 6),
    isSample: Boolean(paper.isSample),
    createdAt: serverTimestamp(),
  };

  if (paper.book) payload.book = clampString(paper.book, 80);
  if (paper.bookLabel) payload.bookLabel = clampString(paper.bookLabel, 160);

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserPaper(uid: string, paperId: string): Promise<void> {
  const safeId = sanitizeId(paperId);
  const path = `users/${uid}/papers/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'papers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserQuizAttempts(uid: string): Promise<CloudQuizAttempt[]> {
  const path = `users/${uid}/quizAttempts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'quizAttempts'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    const rows: CloudQuizAttempt[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: String(data.id ?? docSnap.id),
        ownerId: String(data.ownerId ?? uid),
        quizTitle: String(data.quizTitle ?? 'Practice Quiz'),
        boardId: String(data.boardId ?? 'cbse'),
        boardName: String(data.boardName ?? 'CBSE'),
        classLevel: (data.classLevel ?? '9') as ClassLevel,
        subject: String(data.subject ?? 'Science'),
        score: Number(data.score ?? 0),
        totalQuestions: Number(data.totalQuestions ?? 1),
        percentage: Number(data.percentage ?? 0),
        difficulty: (data.difficulty ?? 'Medium') as DifficultyLevel,
        language: (data.language ?? 'English') as PaperLanguage,
        isSample: Boolean(data.isSample),
        createdAt: formatTimestamp(data.createdAt),
      };
    });
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserQuizAttempt(
  uid: string,
  quiz: QuizSet,
  score: number,
  totalQuestions: number
): Promise<CloudQuizAttempt> {
  const safeId = sanitizeId(`qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${uid}/quizAttempts/${safeId}`;
  const clampedTotal = Math.max(1, Math.min(100, Math.round(totalQuestions)));
  const clampedScore = Math.max(0, Math.min(clampedTotal, Math.round(score)));
  const percentage = Math.round((clampedScore / clampedTotal) * 100);

  const payload = {
    id: safeId,
    ownerId: uid,
    quizTitle: clampString(quiz.quizTitle, 200, 'Practice Quiz'),
    boardId: sanitizeBoardId(quiz.boardId),
    boardName: clampString(quiz.boardName, 80, 'CBSE'),
    classLevel: quiz.classLevel,
    subject: clampString(quiz.subject, 40, 'Science'),
    score: clampedScore,
    totalQuestions: clampedTotal,
    percentage,
    difficulty: quiz.difficulty,
    language: quiz.language,
    isSample: Boolean(quiz.isSample),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'quizAttempts', safeId), payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
