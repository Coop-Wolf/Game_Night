export type ClosestWinsPhase =
  | 'GUESS'
  | 'REVEAL'
  | 'ROUND_SCOREBOARD'
  | 'FINAL_RESULTS';

export interface ClosestWinsRevealEntry {
  playerId: string;
  nickname: string;
  guess: number;
  diff: number;
  rank: number;
  pointsEarned: number;
  isExact: boolean;
}

export interface ClosestWinsScoreEntry {
  playerId: string;
  nickname: string;
  score: number;
}

export interface ClosestWinsHostState {
  phase: ClosestWinsPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  prompt: string;
  unit: string;
  submittedCount: number;
  totalExpected: number;
  reveal?: {
    prompt: string;
    answer: number;
    unit: string;
    entries: ClosestWinsRevealEntry[];
  };
  scoreboard?: ClosestWinsScoreEntry[];
}

export interface ClosestWinsPlayerState {
  phase: ClosestWinsPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  prompt: string;
  unit: string;
  hasSubmitted: boolean;
  myGuess?: number;
  lastResult?: {
    answer: number;
    unit: string;
    diff: number;
    pointsEarned: number;
    isExact: boolean;
    isClosest: boolean;
  };
  myScore: number;
  scoreboard?: ClosestWinsScoreEntry[];
}

export type ClosestWinsAction = {
  type: 'SUBMIT_GUESS';
  value: number;
};
