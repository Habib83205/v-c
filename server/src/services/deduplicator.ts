import { OPTION_IDS, type OptionId, type QuizQuestion } from '../../../shared/types.js';

/**
 * Normalize Banglish text (Bengali Unicode + Latin characters) for comparison.
 */
export function normalizeBanglishText(input: string): string {
  return input
    .normalize('NFC')
    .toLowerCase()
    .replace(/[।.,!?;:'"()[\]{}\-–—_@#$%^&*+=<>~`|\\/`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getWordTokens(normalized: string): Set<string> {
  return new Set(normalized.split(' ').filter((w) => w.length > 1));
}

function getCharTrigrams(normalized: string): Set<string> {
  const compact = normalized.replace(/\s+/g, '');
  const set = new Set<string>();
  if (compact.length < 3) {
    if (compact.length > 0) set.add(compact);
    return set;
  }
  for (let i = 0; i <= compact.length - 3; i++) {
    set.add(compact.slice(i, i + 3));
  }
  return set;
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Computes combined similarity (0..1) suitable for Bengali + English mixed sentences.
 */
export function computeTextSimilarity(textA: string, textB: string): number {
  const normA = normalizeBanglishText(textA);
  const normB = normalizeBanglishText(textB);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const wordSim = jaccardSimilarity(getWordTokens(normA), getWordTokens(normB));
  const trigramSim = jaccardSimilarity(getCharTrigrams(normA), getCharTrigrams(normB));
  return Math.max(wordSim, trigramSim * 0.95);
}

export interface DeduplicationResult {
  accepted: QuizQuestion[];
  rejectedCount: number;
}

/**
 * Filters out duplicate or near-duplicate questions against recent history
 * and within the current batch, and guards against heavily recycled punchlines.
 */
export function filterUniqueQuestions(
  candidates: QuizQuestion[],
  recentQuestionTexts: string[],
  similarityThreshold = 0.62
): DeduplicationResult {
  const accepted: QuizQuestion[] = [];
  const seenQuestions = [...recentQuestionTexts];
  const seenDialogues: string[] = [];
  let rejectedCount = 0;

  for (const candidate of candidates) {
    const isDuplicateQuestion = seenQuestions.some(
      (prev) => computeTextSimilarity(prev, candidate.question) >= similarityThreshold
    );

    if (isDuplicateQuestion) {
      rejectedCount++;
      continue;
    }

    // Check if majority of this question's punchlines closely duplicate punchlines already in batch
    let repeatedPunchlines = 0;
    for (const opt of candidate.options) {
      if (
        seenDialogues.some(
          (prevLine) => computeTextSimilarity(prevLine, opt.reaction.dialogue) >= 0.78
        )
      ) {
        repeatedPunchlines++;
      }
    }

    if (repeatedPunchlines >= 2) {
      rejectedCount++;
      continue;
    }

    accepted.push(candidate);
    seenQuestions.push(candidate.question);
    for (const opt of candidate.options) {
      seenDialogues.push(opt.reaction.dialogue);
    }
  }

  return { accepted, rejectedCount };
}

/**
 * Uniformly shuffles the 4 options and remaps IDs A/B/C/D + corporateApprovedOptionId
 * so the satirical answer is never predictably stuck in option D.
 */
export function shuffleQuestionOptions(question: QuizQuestion): QuizQuestion {
  const tagged = question.options.map((opt) => ({
    ...opt,
    isApproved: opt.id === question.corporateApprovedOptionId,
  }));

  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }

  let newApprovedId: OptionId = 'A';
  const remapped = tagged.map((item, idx) => {
    const newId = OPTION_IDS[idx];
    if (item.isApproved) {
      newApprovedId = newId;
    }
    return {
      id: newId,
      text: item.text,
      reaction: { ...item.reaction },
    };
  });

  return {
    ...question,
    corporateApprovedOptionId: newApprovedId,
    options: remapped,
  };
}
