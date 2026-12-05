export type FibbagePhase =
  | 'SUBMIT_LIE'
  | 'PICK_ANSWER'
  | 'REVEAL_TRUTH'
  | 'ROUND_SCOREBOARD'
  | 'FINAL_RESULTS';

export interface FibbageOption {
  id: string;
  text: string;
}

export interface FibbageRevealOption {
  id: string;
  text: string;
  isTruth: boolean;
  authorName: string | null;
  pickerNames: string[];
}

export interface FibbageScoreEntry {
  playerId: string;
  nickname: string;
  score: number;
}

export interface FibbageHostState {
  phase: FibbagePhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  category: string;
  prompt: string;
  submittedCount: number;
  totalExpected: number;
  options?: FibbageOption[];
  reveal?: {
    truth: string;
    options: FibbageRevealOption[];
  };
  scoreboard?: FibbageScoreEntry[];
}

export interface FibbagePlayerState {
  phase: FibbagePhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  category: string;
  prompt: string;
  hasSubmittedLie: boolean;
  options?: FibbageOption[];
  hasPicked: boolean;
  myScore: number;
  scoreboard?: FibbageScoreEntry[];
}

export type FibbageAction =
  | { type: 'SUBMIT_LIE'; text: string }
  | { type: 'PICK_ANSWER'; optionId: string };
