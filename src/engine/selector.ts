import { Question, QuestionCategory } from '../types';
import { getQuestionsByCategory } from './questions';

const recentlyUsedIds: string[] = [];
const MAX_RECENT = 5;

export function selectQuestion(category: QuestionCategory): Question {
  const available = getQuestionsByCategory(category);

  // Filter out recently used questions
  const notRecent = available.filter((q) => !recentlyUsedIds.includes(q.id));

  // If all are recent, just use any from category
  const pool = notRecent.length > 0 ? notRecent : available;

  // Random selection
  const selected = pool[Math.floor(Math.random() * pool.length)];

  // Track as recently used
  recentlyUsedIds.push(selected.id);
  if (recentlyUsedIds.length > MAX_RECENT) {
    recentlyUsedIds.shift();
  }

  return selected;
}

export function clearRecentQuestions(): void {
  recentlyUsedIds.length = 0;
}
