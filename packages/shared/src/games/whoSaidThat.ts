export type WhoSaidThatPhase =
  | 'ANSWER_PROMPT'
  | 'GUESS_AUTHOR'
  | 'REVEAL'
  | 'ROUND_SCOREBOARD'
  | 'FINAL_RESULTS';

export interface WhoSaidThatCandidate {
  id: string;
  nickname: string;
}

export interface WhoSaidThatGuessBreakdown {
  playerId: string;
  nickname: string;
  guesserNames: string[];
  isAuthor: boolean;
}

export interface WhoSaidThatScoreEntry {
  playerId: string;
  nickname: string;
  score: number;
}

export interface WhoSaidThatHostState {
  phase: WhoSaidThatPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  prompt: string;
  submittedCount: number;
  totalExpected: number;
  featuredAnswer?: string;
  reveal?: {
    prompt: string;
    answer: string;
    authorName: string;
    authorBonus: number;
    breakdown: WhoSaidThatGuessBreakdown[];
  };
  scoreboard?: WhoSaidThatScoreEntry[];
}

export interface WhoSaidThatPlayerState {
  phase: WhoSaidThatPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  prompt: string;
  hasSubmittedAnswer: boolean;
  isAuthor: boolean;
  featuredAnswer?: string;
  candidates?: WhoSaidThatCandidate[];
  hasGuessed: boolean;
  lastResult?: {
    isCorrect: boolean;
    pointsEarned: number;
    authorName: string;
  };
  myScore: number;
  scoreboard?: WhoSaidThatScoreEntry[];
}

export type WhoSaidThatAction =
  | { type: 'SUBMIT_ANSWER'; text: string }
  | { type: 'GUESS_AUTHOR'; targetPlayerId: string };
