import { CHRISTIAN_TRIVIA_QUESTIONS } from './christianQuestions.js';
import { CHRISTMAS_TRIVIA_QUESTIONS } from './christmasQuestions.js';
import { LOGO_TRIVIA_QUESTIONS } from './logoQuestions.js';
import {
  GENERAL_TRIVIA_QUESTIONS,
  type SeedSpeedTriviaQuestion,
} from './generalQuestions.js';

export type { SeedSpeedTriviaQuestion };

export const SPEED_TRIVIA_CATEGORIES: string[] = [
  'Pop Culture',
  'Science & Nature',
  'History & Geography',
  'Food & Drink',
  'Sports & Games',
  'General Knowledge',
  'Bible Verses',
  'Bible Characters',
  'Miracles',
  'Christmas',
  'Logos',
];

export const SPEED_TRIVIA_QUESTIONS: SeedSpeedTriviaQuestion[] = [
  ...GENERAL_TRIVIA_QUESTIONS,
  ...CHRISTIAN_TRIVIA_QUESTIONS,
  ...CHRISTMAS_TRIVIA_QUESTIONS,
  ...LOGO_TRIVIA_QUESTIONS,
];
