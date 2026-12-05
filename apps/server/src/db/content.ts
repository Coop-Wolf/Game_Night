import { FIBBAGE_QUESTIONS } from '../games/fibbage/questions.js';
import { QUIPLASH_PROMPTS } from '../games/quiplash/prompts.js';
import { prisma } from './client.js';

export interface FibbageQuestionItem {
  id: number;
  category: string;
  prompt: string;
  answer: string;
  alternateAnswers: string[];
  decoys: string[];
}

let cachedQuiplashPrompts: string[] = [...QUIPLASH_PROMPTS];
let cachedFibbageQuestions: FibbageQuestionItem[] = FIBBAGE_QUESTIONS.map((q, idx) => ({
  id: idx + 1,
  ...q,
}));

function parseStringArray(jsonText: string): string[] {
  try {
    const raw = JSON.parse(jsonText);
    if (Array.isArray(raw)) {
      return raw.filter((item): item is string => typeof item === 'string');
    }
  } catch {
    // ignore malformed JSON
  }
  return [];
}

export async function loadContentFromDb(): Promise<void> {
  const prompts = await prisma.quiplashPrompt.findMany({
    where: { active: true },
    select: { text: true },
  });

  if (prompts.length > 0) {
    cachedQuiplashPrompts = prompts.map((p) => p.text);
  }

  const questions = await prisma.fibbageQuestion.findMany({
    where: { active: true },
  });

  if (questions.length > 0) {
    cachedFibbageQuestions = questions.map((q) => ({
      id: q.id,
      category: q.category,
      prompt: q.prompt,
      answer: q.answer,
      alternateAnswers: parseStringArray(q.alternateAnswers),
      decoys: parseStringArray(q.decoys),
    }));
  }

  console.log(
    `[db] loaded ${cachedQuiplashPrompts.length} Quiplash prompts and ${cachedFibbageQuestions.length} Fibbage questions`
  );
}

export function getQuiplashPrompts(): string[] {
  return cachedQuiplashPrompts;
}

export function getFibbageQuestions(): FibbageQuestionItem[] {
  return cachedFibbageQuestions;
}
