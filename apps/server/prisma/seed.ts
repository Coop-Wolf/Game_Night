import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { FIBBAGE_QUESTIONS } from '../src/games/fibbage/questions.js';
import { QUIPLASH_PROMPTS } from '../src/games/quiplash/prompts.js';

const dbUrl = process.env.DATABASE_URL ?? 'file:./prisma/dev.db';
const adapter = new PrismaBetterSqlite3({ url: dbUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  for (const text of QUIPLASH_PROMPTS) {
    await prisma.quiplashPrompt.upsert({
      where: { text },
      update: {},
      create: { text, pack: 'base', active: true },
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

  console.log(
    `Seeded ${QUIPLASH_PROMPTS.length} Quiplash prompts and ${FIBBAGE_QUESTIONS.length} Fibbage questions.`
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
