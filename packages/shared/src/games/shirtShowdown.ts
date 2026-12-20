export type ShirtShowdownPhase =
  | 'DRAWING'
  | 'SLOGANS'
  | 'ASSEMBLE'
  | 'BRACKET_VOTE'
  | 'MATCHUP_REVEAL'
  | 'ROUND_SCOREBOARD'
  | 'FINAL_RESULTS';

export type ShirtColor = 'black' | 'white' | 'red' | 'blue' | 'green' | 'purple';

export interface AssembledShirtPublic {
  id: string;
  imageDataUrl: string;
  slogan: string;
  shirtColor: ShirtColor;
  designerName?: string;
  artistName?: string;
  writerName?: string;
}

export interface ShirtRevealEntry extends AssembledShirtPublic {
  votes: number;
  voterNames: string[];
  isWinner: boolean;
}

export interface ShirtScoreEntry {
  playerId: string;
  nickname: string;
  score: number;
}

export interface ShirtShowdownHostState {
  phase: ShirtShowdownPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  submittedCount: number;
  totalExpected: number;
  matchupNumber: number;
  totalMatchups: number;
  currentMatchup?: {
    shirts: [AssembledShirtPublic, AssembledShirtPublic];
  };
  reveal?: {
    shirts: [ShirtRevealEntry, ShirtRevealEntry];
    isChampionship: boolean;
  };
  championShirt?: AssembledShirtPublic;
  scoreboard?: ShirtScoreEntry[];
}

export interface ShirtShowdownPlayerState {
  phase: ShirtShowdownPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  drawingsSubmitted: number;
  drawingsRequired: number;
  drawingPrompt?: string;
  slogansSubmitted: number;
  slogansRequired: number;
  assembleOptions?: {
    drawings: { id: string; imageDataUrl: string }[];
    slogans: { id: string; text: string }[];
    colors: ShirtColor[];
  };
  hasAssembled: boolean;
  votingMatchup?: {
    matchupId: string;
    options: [AssembledShirtPublic, AssembledShirtPublic];
    hasVoted: boolean;
  };
  myScore: number;
  scoreboard?: ShirtScoreEntry[];
}

export type ShirtShowdownAction =
  | { type: 'SUBMIT_DRAWING'; imageDataUrl: string }
  | { type: 'SUBMIT_SLOGAN'; text: string }
  | {
      type: 'ASSEMBLE_SHIRT';
      drawingId: string;
      sloganId: string;
      shirtColor: ShirtColor;
    }
  | { type: 'CAST_VOTE'; matchupId: string; shirtId: string };
