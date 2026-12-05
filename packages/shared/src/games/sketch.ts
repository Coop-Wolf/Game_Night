export type SketchPhase =
  | 'DRAWING'
  | 'WRITE_TITLES'
  | 'PICK_TITLE'
  | 'REVEAL'
  | 'ROUND_SCOREBOARD'
  | 'FINAL_RESULTS';

export interface SketchOption {
  id: string;
  text: string;
}

export interface SketchRevealOption {
  id: string;
  text: string;
  isTruth: boolean;
  authorName: string | null;
  pickerNames: string[];
}

export interface SketchScoreEntry {
  playerId: string;
  nickname: string;
  score: number;
}

export interface SketchHostState {
  phase: SketchPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  drawingIndex: number;
  totalDrawings: number;
  submittedCount: number;
  totalExpected: number;
  currentDrawing?: string;
  options?: SketchOption[];
  reveal?: {
    realPrompt: string;
    artistName: string;
    artistBonus: number;
    options: SketchRevealOption[];
  };
  scoreboard?: SketchScoreEntry[];
}

export interface SketchPlayerState {
  phase: SketchPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  myPrompt?: string;
  hasSubmittedDrawing: boolean;
  isArtist: boolean;
  artistName?: string;
  hasSubmittedTitle: boolean;
  options?: SketchOption[];
  hasPicked: boolean;
  myScore: number;
  scoreboard?: SketchScoreEntry[];
}

export type SketchAction =
  | { type: 'SUBMIT_DRAWING'; imageDataUrl: string }
  | { type: 'SUBMIT_TITLE'; text: string }
  | { type: 'PICK_TITLE'; optionId: string };
