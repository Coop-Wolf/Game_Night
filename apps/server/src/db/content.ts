import { BEST_CASE_SCENARIOS } from '../games/bestCase/scenarios.js';
import { CLOSEST_WINS_QUESTIONS } from '../games/closestWins/questions.js';
import { FIBBAGE_QUESTIONS } from '../games/fibbage/questions.js';
import { MOST_LIKELY_PROMPTS } from '../games/mostLikely/prompts.js';
import { MOST_LIKELY_HAPPEN_SCENARIOS } from '../games/mostLikelyHappen/scenarios.js';
import { ADULT_QUIPLASH_PROMPTS } from '../games/quiplash/adultPrompts.js';
import { QUIPLASH_PROMPTS } from '../games/quiplash/prompts.js';
import { SKETCH_PROMPTS } from '../games/sketch/prompts.js';
import { SPEED_TRIVIA_QUESTIONS } from '../games/speedTrivia/questions.js';
import { WHO_SAID_THAT_PROMPTS } from '../games/whoSaidThat/prompts.js';
import { WORST_CASE_SCENARIOS } from '../games/worstCase/scenarios.js';
import { prisma } from './client.js';

export interface FibbageQuestionItem {
  id: number;
  category: string;
  prompt: string;
  answer: string;
  alternateAnswers: string[];
  decoys: string[];
}

export interface SpeedTriviaQuestionItem {
  id: number;
  category: string;
  prompt: string;
  answer: string;
  wrongChoices: string[];
}

export interface SketchPromptItem {
  id: number;
  prompt: string;
  decoys: string[];
}

export interface ClosestWinsQuestionItem {
  id: number;
  prompt: string;
  answer: number;
  unit: string;
}

let cachedQuiplashPromptsByPack: Record<string, string[]> = {
  base: [...QUIPLASH_PROMPTS],
  adults: [...ADULT_QUIPLASH_PROMPTS],
};
let cachedFibbageQuestions: FibbageQuestionItem[] = FIBBAGE_QUESTIONS.map((q, idx) => ({
  id: idx + 1,
  ...q,
}));
let cachedSpeedTriviaQuestions: SpeedTriviaQuestionItem[] = SPEED_TRIVIA_QUESTIONS.map(
  (q, idx) => ({
    id: idx + 1,
    category: q.category,
    prompt: q.prompt,
    answer: q.answer,
    wrongChoices: [...q.wrongChoices],
  })
);
let cachedSketchPrompts: SketchPromptItem[] = SKETCH_PROMPTS.map((p, idx) => ({
  id: idx + 1,
  prompt: p.prompt,
  decoys: [...p.decoys],
}));
let cachedMostLikelyPrompts: string[] = [...MOST_LIKELY_PROMPTS];
let cachedWhoSaidThatPrompts: string[] = [...WHO_SAID_THAT_PROMPTS];
let cachedClosestWinsQuestions: ClosestWinsQuestionItem[] =
  CLOSEST_WINS_QUESTIONS.map((q, idx) => ({
    id: idx + 1,
    prompt: q.prompt,
    answer: q.answer,
    unit: q.unit,
  }));
let cachedWorstCaseScenarios: string[] = [...WORST_CASE_SCENARIOS];
let cachedBestCaseScenarios: string[] = [...BEST_CASE_SCENARIOS];
let cachedMostLikelyHappenScenarios: string[] = [...MOST_LIKELY_HAPPEN_SCENARIOS];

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
    select: { text: true, pack: true },
  });

  if (prompts.length > 0) {
    const grouped: Record<string, string[]> = {};
    for (const p of prompts) {
      if (!grouped[p.pack]) grouped[p.pack] = [];
      grouped[p.pack].push(p.text);
    }
    if (grouped.base?.length) {
      cachedQuiplashPromptsByPack.base = grouped.base;
    }
    if (grouped.adults?.length) {
      cachedQuiplashPromptsByPack.adults = grouped.adults;
    }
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

  const speedQuestions = await prisma.speedTriviaQuestion.findMany({
    where: { active: true },
  });

  if (speedQuestions.length > 0) {
    cachedSpeedTriviaQuestions = speedQuestions.map((q) => ({
      id: q.id,
      category: q.category,
      prompt: q.prompt,
      answer: q.answer,
      wrongChoices: parseStringArray(q.choices),
    }));
  }

  const sketchRows = await prisma.sketchPrompt.findMany({
    where: { active: true },
  });

  if (sketchRows.length > 0) {
    cachedSketchPrompts = sketchRows.map((p) => ({
      id: p.id,
      prompt: p.prompt,
      decoys: parseStringArray(p.decoys),
    }));
  }

  const mostLikelyRows = await prisma.mostLikelyPrompt.findMany({
    where: { active: true },
    select: { text: true },
  });

  if (mostLikelyRows.length > 0) {
    cachedMostLikelyPrompts = mostLikelyRows.map((p) => p.text);
  }

  const whoSaidThatRows = await prisma.whoSaidThatPrompt.findMany({
    where: { active: true },
    select: { text: true },
  });

  if (whoSaidThatRows.length > 0) {
    cachedWhoSaidThatPrompts = whoSaidThatRows.map((p) => p.text);
  }

  const closestWinsRows = await prisma.closestWinsQuestion.findMany({
    where: { active: true },
  });

  if (closestWinsRows.length > 0) {
    cachedClosestWinsQuestions = closestWinsRows.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      answer: q.answer,
      unit: q.unit,
    }));
  }

  const worstCaseRows = await prisma.worstCaseScenario.findMany({
    where: { active: true },
    select: { text: true },
  });

  if (worstCaseRows.length > 0) {
    cachedWorstCaseScenarios = worstCaseRows.map((s) => s.text);
  }

  const bestCaseRows = await prisma.bestCaseScenario.findMany({
    where: { active: true },
    select: { text: true },
  });

  if (bestCaseRows.length > 0) {
    cachedBestCaseScenarios = bestCaseRows.map((s) => s.text);
  }

  const mostLikelyHappenRows = await prisma.mostLikelyHappenScenario.findMany({
    where: { active: true },
    select: { text: true },
  });

  if (mostLikelyHappenRows.length > 0) {
    cachedMostLikelyHappenScenarios = mostLikelyHappenRows.map((s) => s.text);
  }

  console.log(
    `[db] loaded ${cachedQuiplashPromptsByPack.base.length} Standard & ${cachedQuiplashPromptsByPack.adults.length} Adults Quiplash prompts, ${cachedFibbageQuestions.length} Fibbage questions, ${cachedSpeedTriviaQuestions.length} Speed Trivia questions, ${cachedSketchPrompts.length} Sketch prompts, ${cachedMostLikelyPrompts.length} Most Likely prompts, ${cachedWhoSaidThatPrompts.length} Who Said That prompts, ${cachedClosestWinsQuestions.length} Closest Wins questions, ${cachedWorstCaseScenarios.length} Worst Case scenarios, ${cachedBestCaseScenarios.length} Best Case scenarios, and ${cachedMostLikelyHappenScenarios.length} Most Likely To Happen scenarios`
  );
}

export function getQuiplashPrompts(pack = 'base'): string[] {
  return cachedQuiplashPromptsByPack[pack] ?? cachedQuiplashPromptsByPack.base;
}

export function getFibbageQuestions(): FibbageQuestionItem[] {
  return cachedFibbageQuestions;
}

export function getSpeedTriviaQuestions(): SpeedTriviaQuestionItem[] {
  return cachedSpeedTriviaQuestions;
}

export function getSketchPrompts(): SketchPromptItem[] {
  return cachedSketchPrompts;
}

export function getMostLikelyPrompts(): string[] {
  return cachedMostLikelyPrompts;
}

export function getWhoSaidThatPrompts(): string[] {
  return cachedWhoSaidThatPrompts;
}

export function getClosestWinsQuestions(): ClosestWinsQuestionItem[] {
  return cachedClosestWinsQuestions;
}

export function getWorstCaseScenarios(): string[] {
  return cachedWorstCaseScenarios;
}

export function getBestCaseScenarios(): string[] {
  return cachedBestCaseScenarios;
}

export function getMostLikelyHappenScenarios(): string[] {
  return cachedMostLikelyHappenScenarios;
}
