import { QuestionCategory } from '../types';

interface ClassificationResult {
  category: QuestionCategory;
  confidence: number;
}

const patterns: Record<QuestionCategory, RegExp[]> = {
  clarification: [
    /everything/i,
    /don'?t know/i,
    /overwhelmed/i,
    /too much/i,
    /confused/i,
    /can'?t think/i,
    /spinning/i,
    /all of it/i,
  ],
  assumption_testing: [
    /they think/i,
    /will happen/i,
    /going to/i,
    /know that/i,
    /probably/i,
    /they'?ll/i,
    /he'?ll/i,
    /she'?ll/i,
    /everyone will/i,
    /must be/i,
    /definitely think/i,
  ],
  probability_calibration: [
    /always/i,
    /never/i,
    /definitely/i,
    /for sure/i,
    /worst/i,
    /disaster/i,
    /catastrophe/i,
    /ruin/i,
    /destroy/i,
    /end of/i,
    /100%/i,
    /certain/i,
  ],
  control_boundary: [
    /can'?t control/i,
    /nothing I can do/i,
    /helpless/i,
    /stuck/i,
    /no choice/i,
    /out of my hands/i,
    /powerless/i,
    /no options/i,
    /trapped/i,
  ],
  perspective_shift: [],
};

export function classifyInput(
  input: string,
  interactionCount: number
): ClassificationResult {
  const trimmed = input.trim();

  // Vague input defaults to clarification
  if (trimmed.length < 20) {
    return { category: 'clarification', confidence: 0.7 };
  }

  // Check for pattern matches
  const matches: Partial<Record<QuestionCategory, number>> = {};

  for (const [category, categoryPatterns] of Object.entries(patterns)) {
    const cat = category as QuestionCategory;
    if (cat === 'perspective_shift') continue;

    let count = 0;
    for (const pattern of categoryPatterns) {
      if (pattern.test(trimmed)) {
        count++;
      }
    }
    if (count > 0) {
      matches[cat] = count;
    }
  }

  // Find category with most matches
  let bestCategory: QuestionCategory = 'clarification';
  let bestCount = 0;

  for (const [category, count] of Object.entries(matches)) {
    if (count > bestCount) {
      bestCount = count;
      bestCategory = category as QuestionCategory;
    }
  }

  // Perspective shift only after 2+ exchanges
  if (interactionCount >= 2 && Math.random() > 0.7) {
    return { category: 'perspective_shift', confidence: 0.6 };
  }

  return {
    category: bestCategory,
    confidence: bestCount > 0 ? Math.min(0.5 + bestCount * 0.1, 0.9) : 0.5,
  };
}
