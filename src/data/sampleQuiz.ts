import type { QuizSet } from '../types/paper';

export const SAMPLE_QUIZ_SET: QuizSet = {
  id: 'sample-quiz-class9-sci',
  quizTitle: 'Class 9 Science — Quick Practice Quiz (Sample)',
  boardId: 'cbse',
  boardName: 'CBSE',
  classLevel: '9',
  subject: 'Science',
  bookLabel: 'Exploration (New NCERT)',
  chapterSummary: 'Entire Book (Sample Template)',
  language: 'English',
  difficulty: 'Medium',
  createdAt: '2026-12-26T00:00:00.000Z',
  isSample: true,
  questions: [
    {
      number: 1,
      question: 'Which cell organelle is known as the powerhouse of the cell because it generates ATP?',
      options: ['Golgi apparatus', 'Mitochondria', 'Ribosome', 'Lysosome'],
      correctIndex: 1,
      explanation:
        'Mitochondria carry out cellular respiration and produce ATP (adenosine triphosphate), the energy currency of the cell.',
      topic: 'Cell: The Building Block of Life',
    },
    {
      number: 2,
      question: 'An object moves with uniform velocity. What is its acceleration?',
      options: ['Constant positive', 'Constant negative', 'Zero', 'Increasing continuously'],
      correctIndex: 2,
      explanation:
        'Acceleration is the rate of change of velocity (a = (v − u)/t). When velocity does not change, acceleration is zero.',
      topic: 'Describing Motion Around Us',
    },
    {
      number: 3,
      question: 'Which method is best suited to separate a mixture of salt and water to obtain pure water?',
      options: ['Filtration', 'Distillation', 'Winnowing', 'Magnetic separation'],
      correctIndex: 1,
      explanation:
        'Distillation vaporizes the liquid water and condenses it separately, leaving behind solid salt.',
      topic: 'Exploring Mixtures and their Separation',
    },
    {
      number: 4,
      question: 'According to Newton’s second law of motion, force is equal to:',
      options: ['Mass / Acceleration', 'Mass × Acceleration', 'Velocity × Time', 'Mass × Velocity'],
      correctIndex: 1,
      explanation:
        'Newton’s second law defines net force as the rate of change of momentum, which simplifies to F = m × a for constant mass.',
      topic: 'How Forces Affect Motion',
    },
    {
      number: 5,
      question: 'Sound waves cannot travel through which of the following?',
      options: ['Steel', 'Water', 'Air', 'Vacuum'],
      correctIndex: 3,
      explanation:
        'Sound is a mechanical longitudinal wave requiring a material medium (solid, liquid, or gas) to propagate; it cannot travel through a vacuum.',
      topic: 'Sound Waves: Characteristics and Applications',
    },
  ],
};
