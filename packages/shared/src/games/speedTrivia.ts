export type SpeedTriviaPhase =
  | 'CATEGORY_SELECT'
  | 'QUESTION'
  | 'ANSWER_REVEAL'
  | 'ROUND_SCOREBOARD'
  | 'FINAL_RESULTS';

export type SpeedTriviaCategoryMode = 'fixed' | 'leader';

export interface SpeedTriviaOption {
  id: string;
  text: string;
}

export interface SpeedTriviaRevealBreakdown {
  optionId: string;
  text: string;
  isCorrect: boolean;
  pickerNames: string[];
}

export interface SpeedTriviaScoreEntry {
  playerId: string;
  nickname: string;
  score: number;
}

export interface SpeedTriviaHostState {
  phase: SpeedTriviaPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  categoryMode: SpeedTriviaCategoryMode;
  category: string;
  leaderName?: string;
  categoryChoices?: string[];
  question?: string;
  imageUrl?: string;
  options?: SpeedTriviaOption[];
  submittedCount: number;
  totalExpected: number;
  reveal?: {
    correctOptionId: string;
    correctAnswer: string;
    fastestCorrectName: string | null;
    breakdown: SpeedTriviaRevealBreakdown[];
  };
  scoreboard?: SpeedTriviaScoreEntry[];
}

export interface SpeedTriviaPlayerState {
  phase: SpeedTriviaPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  category: string;
  isCategoryPicker?: boolean;
  leaderName?: string;
  categoryChoices?: string[];
  question?: string;
  imageUrl?: string;
  options?: SpeedTriviaOption[];
  hasAnswered: boolean;
  lastResult?: {
    isCorrect: boolean;
    pointsEarned: number;
    correctAnswer: string;
  };
  myScore: number;
  scoreboard?: SpeedTriviaScoreEntry[];
}

export type SpeedTriviaAction =
  | { type: 'SELECT_CATEGORY'; category: string }
  | { type: 'SUBMIT_ANSWER'; optionId: string };
