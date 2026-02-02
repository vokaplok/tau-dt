import { Question, QuestionCategory } from '../types';

export const questions: Question[] = [
  // Clarification
  {
    id: 'c1',
    category: 'clarification',
    text: 'What exactly are you afraid will happen?',
  },
  {
    id: 'c2',
    category: 'clarification',
    text: 'What part of this feels most urgent right now?',
  },
  {
    id: 'c3',
    category: 'clarification',
    text: 'If you had to name one thing, what would it be?',
  },

  // Assumption Testing
  {
    id: 'a1',
    category: 'assumption_testing',
    text: 'What are you assuming is true here?',
  },
  {
    id: 'a2',
    category: 'assumption_testing',
    text: 'What evidence do you have for that assumption?',
  },
  {
    id: 'a3',
    category: 'assumption_testing',
    text: 'What would you need to see to know you\'re wrong?',
  },

  // Probability Calibration
  {
    id: 'p1',
    category: 'probability_calibration',
    text: 'How likely is that outcome, realistically?',
  },
  {
    id: 'p2',
    category: 'probability_calibration',
    text: 'What usually happens in similar situations?',
  },
  {
    id: 'p3',
    category: 'probability_calibration',
    text: 'Has this happened before? What was the result?',
  },

  // Control Boundary
  {
    id: 'cb1',
    category: 'control_boundary',
    text: 'What part of this is under your control?',
  },
  {
    id: 'cb2',
    category: 'control_boundary',
    text: 'What part is not?',
  },
  {
    id: 'cb3',
    category: 'control_boundary',
    text: 'What can you actually do right now?',
  },

  // Perspective Shift
  {
    id: 'ps1',
    category: 'perspective_shift',
    text: 'If a friend were in this situation, what would you ask them?',
  },
  {
    id: 'ps2',
    category: 'perspective_shift',
    text: 'What would you tell yourself a week from now?',
  },
];

export function getQuestionsByCategory(category: QuestionCategory): Question[] {
  return questions.filter((q) => q.category === category);
}
