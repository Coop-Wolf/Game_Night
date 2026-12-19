import type { GameMetadata, HostRoomState } from '@game-night/shared';

export interface HostLobbyProps {
  roomState: HostRoomState;
  selectedGame: string;
  onSelectGame: (gameId: string) => void;
  totalRounds: number;
  onSelectRounds: (rounds: number) => void;
  selectedPack: string;
  onSelectPack: (packId: string) => void;
  categoryMode: 'fixed' | 'leader';
  onSelectCategoryMode: (mode: 'fixed' | 'leader') => void;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  chosenMeta: GameMetadata | undefined;
  roundOptions: number[];
  canStart: boolean;
  onKick: (playerId: string) => void;
  onStartGame: () => void;
}
