import { BEST_CASE_SCENARIOS } from '../games/bestCase/scenarios.js';
import { CLOSEST_WINS_QUESTIONS } from '../games/closestWins/questions.js';
import { FIBBAGE_QUESTIONS } from '../games/fibbage/questions.js';
import { ADULT_MOST_LIKELY_PROMPTS } from '../games/mostLikely/adultPrompts.js';
import { MOST_LIKELY_PROMPTS } from '../games/mostLikely/prompts.js';
import { MOST_LIKELY_HAPPEN_SCENARIOS } from '../games/mostLikelyHappen/scenarios.js';
import { ADULT_QUIPLASH_PROMPTS } from '../games/quiplash/adultPrompts.js';
import { QUIPLASH_PROMPTS } from '../games/quiplash/prompts.js';
import { ADULT_SKETCH_PROMPTS } from '../games/sketch/adultPrompts.js';
import { SKETCH_PROMPTS } from '../games/sketch/prompts.js';
import { SPEED_TRIVIA_QUESTIONS } from '../games/speedTrivia/questions.js';
import { ADULT_TEXT_ME_BACK_PROMPTS } from '../games/textMeBack/adultPrompts.js';
import {
  TEXT_ME_BACK_PROMPTS,
  type TextMeBackPromptItem,
} from '../games/textMeBack/prompts.js';
import { ADULT_WHO_SAID_THAT_PROMPTS } from '../games/whoSaidThat/adultPrompts.js';
import { WHO_SAID_THAT_PROMPTS } from '../games/whoSaidThat/prompts.js';
import { ADULT_WORST_CASE_SCENARIOS } from '../games/worstCase/adultPrompts.js';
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
  imageUrl?: string;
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
const SPEED_TRIVIA_IMAGE_BY_PROMPT = new Map<string, string>(
  SPEED_TRIVIA_QUESTIONS.filter((q) => q.imageUrl).map((q) => [q.prompt, q.imageUrl!])
);

let cachedSpeedTriviaQuestions: SpeedTriviaQuestionItem[] = SPEED_TRIVIA_QUESTIONS.map(
  (q, idx) => ({
    id: idx + 1,
    category: q.category,
    prompt: q.prompt,
    answer: q.answer,
    wrongChoices: [...q.wrongChoices],
    imageUrl: q.imageUrl,
  })
);
let cachedSketchPromptsByPack: Record<string, SketchPromptItem[]> = {
  base: SKETCH_PROMPTS.map((p, idx) => ({
    id: idx + 1,
    prompt: p.prompt,
    decoys: [...p.decoys],
  })),
  adults: ADULT_SKETCH_PROMPTS.map((p, idx) => ({
    id: 100_000 + idx + 1,
    prompt: p.prompt,
    decoys: [...p.decoys],
  })),
};
let cachedMostLikelyPromptsByPack: Record<string, string[]> = {
  base: [...MOST_LIKELY_PROMPTS],
  adults: [...ADULT_MOST_LIKELY_PROMPTS],
};
let cachedWhoSaidThatPromptsByPack: Record<string, string[]> = {
  base: [...WHO_SAID_THAT_PROMPTS],
  adults: [...ADULT_WHO_SAID_THAT_PROMPTS],
};
let cachedClosestWinsQuestions: ClosestWinsQuestionItem[] =
  CLOSEST_WINS_QUESTIONS.map((q, idx) => ({
    id: idx + 1,
    prompt: q.prompt,
    answer: q.answer,
    unit: q.unit,
  }));
let cachedWorstCaseScenariosByPack: Record<string, string[]> = {
  base: [...WORST_CASE_SCENARIOS],
  adults: [...ADULT_WORST_CASE_SCENARIOS],
};
let cachedBestCaseScenarios: string[] = [...BEST_CASE_SCENARIOS];
let cachedMostLikelyHappenScenarios: string[] = [...MOST_LIKELY_HAPPEN_SCENARIOS];
let cachedTextMeBackPromptsByPack: Record<string, TextMeBackPromptItem[]> = {
  base: [...TEXT_ME_BACK_PROMPTS],
  adults: [...ADULT_TEXT_ME_BACK_PROMPTS],
};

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
      imageUrl: SPEED_TRIVIA_IMAGE_BY_PROMPT.get(q.prompt),
    }));
  }

  const sketchRows = await prisma.sketchPrompt.findMany({
    where: { active: true },
  });

  if (sketchRows.length > 0) {
    const grouped: Record<string, SketchPromptItem[]> = {};
    for (const p of sketchRows) {
      if (!grouped[p.pack]) grouped[p.pack] = [];
      grouped[p.pack].push({
        id: p.id,
        prompt: p.prompt,
        decoys: parseStringArray(p.decoys),
      });
    }
    if (grouped.base?.length) cachedSketchPromptsByPack.base = grouped.base;
    if (grouped.adults?.length) cachedSketchPromptsByPack.adults = grouped.adults;
  }

  const mostLikelyRows = await prisma.mostLikelyPrompt.findMany({
    where: { active: true },
    select: { text: true, pack: true },
  });

  if (mostLikelyRows.length > 0) {
    const grouped: Record<string, string[]> = {};
    for (const p of mostLikelyRows) {
      if (!grouped[p.pack]) grouped[p.pack] = [];
      grouped[p.pack].push(p.text);
    }
    if (grouped.base?.length) cachedMostLikelyPromptsByPack.base = grouped.base;
    if (grouped.adults?.length) cachedMostLikelyPromptsByPack.adults = grouped.adults;
  }

  const whoSaidThatRows = await prisma.whoSaidThatPrompt.findMany({
    where: { active: true },
    select: { text: true, pack: true },
  });

  if (whoSaidThatRows.length > 0) {
    const grouped: Record<string, string[]> = {};
    for (const p of whoSaidThatRows) {
      if (!grouped[p.pack]) grouped[p.pack] = [];
      grouped[p.pack].push(p.text);
    }
    if (grouped.base?.length) cachedWhoSaidThatPromptsByPack.base = grouped.base;
    if (grouped.adults?.length) cachedWhoSaidThatPromptsByPack.adults = grouped.adults;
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
    select: { text: true, pack: true },
  });

  if (worstCaseRows.length > 0) {
    const grouped: Record<string, string[]> = {};
    for (const s of worstCaseRows) {
      if (!grouped[s.pack]) grouped[s.pack] = [];
      grouped[s.pack].push(s.text);
    }
    if (grouped.base?.length) cachedWorstCaseScenariosByPack.base = grouped.base;
    if (grouped.adults?.length) cachedWorstCaseScenariosByPack.adults = grouped.adults;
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

  const textMeBackRows = await prisma.textMeBackPrompt.findMany({
    where: { active: true },
    select: { contact: true, text: true, pack: true },
  });

  if (textMeBackRows.length > 0) {
    const grouped: Record<string, TextMeBackPromptItem[]> = {};
    for (const row of textMeBackRows) {
      if (!grouped[row.pack]) grouped[row.pack] = [];
      grouped[row.pack].push({ contact: row.contact, text: row.text });
    }
    if (grouped.base?.length) cachedTextMeBackPromptsByPack.base = grouped.base;
    if (grouped.adults?.length) cachedTextMeBackPromptsByPack.adults = grouped.adults;
  }

  console.log(
    `[db] loaded ${cachedQuiplashPromptsByPack.base.length} Standard & ${cachedQuiplashPromptsByPack.adults.length} Adults Quiplash prompts, ${cachedFibbageQuestions.length} Fibbage questions, ${cachedSpeedTriviaQuestions.length} Speed Trivia questions, ${cachedSketchPromptsByPack.base.length} Standard & ${cachedSketchPromptsByPack.adults.length} Adults Sketch prompts, ${cachedMostLikelyPromptsByPack.base.length} Standard & ${cachedMostLikelyPromptsByPack.adults.length} Adults Most Likely prompts, ${cachedWhoSaidThatPromptsByPack.base.length} Standard & ${cachedWhoSaidThatPromptsByPack.adults.length} Adults Who Said That prompts, ${cachedClosestWinsQuestions.length} Closest Wins questions, ${cachedWorstCaseScenariosByPack.base.length} Standard & ${cachedWorstCaseScenariosByPack.adults.length} Adults Worst Case scenarios, ${cachedBestCaseScenarios.length} Best Case scenarios, ${cachedMostLikelyHappenScenarios.length} Most Likely To Happen scenarios, and ${cachedTextMeBackPromptsByPack.base.length} Standard & ${cachedTextMeBackPromptsByPack.adults.length} Adults Text Me Back prompts`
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

export function getSketchPrompts(pack = 'base'): SketchPromptItem[] {
  return cachedSketchPromptsByPack[pack] ?? cachedSketchPromptsByPack.base;
}

export function getMostLikelyPrompts(pack = 'base'): string[] {
  return cachedMostLikelyPromptsByPack[pack] ?? cachedMostLikelyPromptsByPack.base;
}

export function getWhoSaidThatPrompts(pack = 'base'): string[] {
  return cachedWhoSaidThatPromptsByPack[pack] ?? cachedWhoSaidThatPromptsByPack.base;
}

export function getClosestWinsQuestions(): ClosestWinsQuestionItem[] {
  return cachedClosestWinsQuestions;
}

export function getWorstCaseScenarios(pack = 'base'): string[] {
  return cachedWorstCaseScenariosByPack[pack] ?? cachedWorstCaseScenariosByPack.base;
}

export function getBestCaseScenarios(): string[] {
  return cachedBestCaseScenarios;
}

export function getMostLikelyHappenScenarios(): string[] {
  return cachedMostLikelyHappenScenarios;
}

export function getTextMeBackPrompts(pack = 'base'): TextMeBackPromptItem[] {
  return cachedTextMeBackPromptsByPack[pack] ?? cachedTextMeBackPromptsByPack.base;
}
