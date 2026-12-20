import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { BEST_CASE_SCENARIOS } from '../src/games/bestCase/scenarios.js';
import { CLOSEST_WINS_QUESTIONS } from '../src/games/closestWins/questions.js';
import { FIBBAGE_QUESTIONS } from '../src/games/fibbage/questions.js';
import { ADULT_MOST_LIKELY_PROMPTS } from '../src/games/mostLikely/adultPrompts.js';
import { MOST_LIKELY_PROMPTS } from '../src/games/mostLikely/prompts.js';
import { MOST_LIKELY_HAPPEN_SCENARIOS } from '../src/games/mostLikelyHappen/scenarios.js';
import { ADULT_QUIPLASH_PROMPTS } from '../src/games/quiplash/adultPrompts.js';
import { QUIPLASH_PROMPTS } from '../src/games/quiplash/prompts.js';
import { ADULT_SKETCH_PROMPTS } from '../src/games/sketch/adultPrompts.js';
import { SKETCH_PROMPTS } from '../src/games/sketch/prompts.js';
import { SPEED_TRIVIA_QUESTIONS } from '../src/games/speedTrivia/questions.js';
import { ADULT_TEXT_ME_BACK_PROMPTS } from '../src/games/textMeBack/adultPrompts.js';
import { TEXT_ME_BACK_PROMPTS } from '../src/games/textMeBack/prompts.js';
import { ADULT_WHO_SAID_THAT_PROMPTS } from '../src/games/whoSaidThat/adultPrompts.js';
import { WHO_SAID_THAT_PROMPTS } from '../src/games/whoSaidThat/prompts.js';
import { ADULT_WORST_CASE_SCENARIOS } from '../src/games/worstCase/adultPrompts.js';
import { WORST_CASE_SCENARIOS } from '../src/games/worstCase/scenarios.js';

const dbUrl = process.env.DATABASE_URL ?? 'file:./prisma/dev.db';
const adapter = new PrismaBetterSqlite3({ url: dbUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  for (const text of QUIPLASH_PROMPTS) {
    await prisma.quiplashPrompt.upsert({
      where: { text },
      update: { pack: 'base' },
      create: { text, pack: 'base', active: true },
    });
  }

  for (const text of ADULT_QUIPLASH_PROMPTS) {
    await prisma.quiplashPrompt.upsert({
      where: { text },
      update: { pack: 'adults' },
      create: { text, pack: 'adults', active: true },
    });
  }

  for (const q of FIBBAGE_QUESTIONS) {
    await prisma.fibbageQuestion.upsert({
      where: { prompt: q.prompt },
      update: {
        decoys: JSON.stringify(q.decoys),
      },
      create: {
        category: q.category,
        prompt: q.prompt,
        answer: q.answer,
        alternateAnswers: JSON.stringify(q.alternateAnswers),
        decoys: JSON.stringify(q.decoys),
        pack: 'base',
        active: true,
      },
    });
  }

  for (const q of SPEED_TRIVIA_QUESTIONS) {
    await prisma.speedTriviaQuestion.upsert({
      where: { prompt: q.prompt },
      update: {
        category: q.category,
        answer: q.answer,
        choices: JSON.stringify(q.wrongChoices),
      },
      create: {
        category: q.category,
        prompt: q.prompt,
        answer: q.answer,
        choices: JSON.stringify(q.wrongChoices),
        pack: 'base',
        active: true,
      },
    });
  }

  for (const s of SKETCH_PROMPTS) {
    await prisma.sketchPrompt.upsert({
      where: { prompt: s.prompt },
      update: {
        decoys: JSON.stringify(s.decoys),
        pack: 'base',
      },
      create: {
        prompt: s.prompt,
        decoys: JSON.stringify(s.decoys),
        pack: 'base',
        active: true,
      },
    });
  }

  await prisma.sketchPrompt.deleteMany({ where: { pack: 'adults' } });
  for (const s of ADULT_SKETCH_PROMPTS) {
    await prisma.sketchPrompt.upsert({
      where: { prompt: s.prompt },
      update: {
        decoys: JSON.stringify(s.decoys),
        pack: 'adults',
      },
      create: {
        prompt: s.prompt,
        decoys: JSON.stringify(s.decoys),
        pack: 'adults',
        active: true,
      },
    });
  }

  for (const text of MOST_LIKELY_PROMPTS) {
    await prisma.mostLikelyPrompt.upsert({
      where: { text },
      update: { pack: 'base' },
      create: { text, pack: 'base', active: true },
    });
  }

  for (const text of ADULT_MOST_LIKELY_PROMPTS) {
    await prisma.mostLikelyPrompt.upsert({
      where: { text },
      update: { pack: 'adults' },
      create: { text, pack: 'adults', active: true },
    });
  }

  for (const text of WHO_SAID_THAT_PROMPTS) {
    await prisma.whoSaidThatPrompt.upsert({
      where: { text },
      update: { pack: 'base' },
      create: { text, pack: 'base', active: true },
    });
  }

  for (const text of ADULT_WHO_SAID_THAT_PROMPTS) {
    await prisma.whoSaidThatPrompt.upsert({
      where: { text },
      update: { pack: 'adults' },
      create: { text, pack: 'adults', active: true },
    });
  }

  for (const q of CLOSEST_WINS_QUESTIONS) {
    await prisma.closestWinsQuestion.upsert({
      where: { prompt: q.prompt },
      update: {
        answer: q.answer,
        unit: q.unit,
      },
      create: {
        prompt: q.prompt,
        answer: q.answer,
        unit: q.unit,
        pack: 'base',
        active: true,
      },
    });
  }

  const uniqueWorstCaseScenarios = Array.from(new Set(WORST_CASE_SCENARIOS));
  for (const text of uniqueWorstCaseScenarios) {
    await prisma.worstCaseScenario.upsert({
      where: { text },
      update: { pack: 'base' },
      create: { text, pack: 'base', active: true },
    });
  }

  await prisma.worstCaseScenario.deleteMany({ where: { pack: 'adults' } });
  const uniqueAdultWorstCaseScenarios = Array.from(
    new Set(ADULT_WORST_CASE_SCENARIOS)
  );
  for (const text of uniqueAdultWorstCaseScenarios) {
    await prisma.worstCaseScenario.upsert({
      where: { text },
      update: { pack: 'adults' },
      create: { text, pack: 'adults', active: true },
    });
  }

  const uniqueBestCaseScenarios = Array.from(new Set(BEST_CASE_SCENARIOS));
  for (const text of uniqueBestCaseScenarios) {
    await prisma.bestCaseScenario.upsert({
      where: { text },
      update: {},
      create: { text, pack: 'base', active: true },
    });
  }

  const uniqueMostLikelyHappenScenarios = Array.from(
    new Set(MOST_LIKELY_HAPPEN_SCENARIOS)
  );
  for (const text of uniqueMostLikelyHappenScenarios) {
    await prisma.mostLikelyHappenScenario.upsert({
      where: { text },
      update: {},
      create: { text, pack: 'base', active: true },
    });
  }

  for (const p of TEXT_ME_BACK_PROMPTS) {
    await prisma.textMeBackPrompt.upsert({
      where: { text: p.text },
      update: { contact: p.contact, pack: 'base' },
      create: { contact: p.contact, text: p.text, pack: 'base', active: true },
    });
  }

  for (const p of ADULT_TEXT_ME_BACK_PROMPTS) {
    await prisma.textMeBackPrompt.upsert({
      where: { text: p.text },
      update: { contact: p.contact, pack: 'adults' },
      create: { contact: p.contact, text: p.text, pack: 'adults', active: true },
    });
  }

  console.log(
    `Seeded ${QUIPLASH_PROMPTS.length} Standard & ${ADULT_QUIPLASH_PROMPTS.length} Adults Quiplash prompts, ${FIBBAGE_QUESTIONS.length} Fibbage questions, ${SPEED_TRIVIA_QUESTIONS.length} Speed Trivia questions, ${SKETCH_PROMPTS.length} Standard & ${ADULT_SKETCH_PROMPTS.length} Adults Sketch prompts, ${MOST_LIKELY_PROMPTS.length} Standard & ${ADULT_MOST_LIKELY_PROMPTS.length} Adults Most Likely prompts, ${WHO_SAID_THAT_PROMPTS.length} Standard & ${ADULT_WHO_SAID_THAT_PROMPTS.length} Adults Who Said That prompts, ${CLOSEST_WINS_QUESTIONS.length} Closest Wins questions, ${uniqueWorstCaseScenarios.length} Standard & ${uniqueAdultWorstCaseScenarios.length} Adults Worst Case scenarios, ${uniqueBestCaseScenarios.length} Best Case scenarios, ${uniqueMostLikelyHappenScenarios.length} Most Likely To Happen scenarios, and ${TEXT_ME_BACK_PROMPTS.length} Standard & ${ADULT_TEXT_ME_BACK_PROMPTS.length} Adults Text Me Back prompts.`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
