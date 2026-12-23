import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  PLAYER_AVATARS,
  PLAYER_COLORS,
  type PlayerColor,
  type PlayerRoomState,
} from '@game-night/shared';
import { AvatarIcon, PLAYER_COLOR_STYLES, PlayerBadge } from '../components/PlayerBadge';
import { GamePauseProvider } from '../context/GamePauseContext';
import { getGameUI } from '../games/registry';
import { useSyncedTimers } from '../hooks/useSyncedTimers';
import {
  clearPlayerSession,
  loadPlayerSession,
  savePlayerSession,
} from '../hooks/usePlayerSession';
import { useSocket } from '../hooks/useSocket';

const STYLE_STORAGE_KEY = 'game_night_player_style';

function loadSavedStyle(): { avatar: string; color: PlayerColor } {
  try {
    const raw = localStorage.getItem(STYLE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { avatar?: string; color?: PlayerColor };
      if (
        parsed.avatar &&
        (PLAYER_AVATARS as readonly string[]).includes(parsed.avatar) &&
        parsed.color &&
        (PLAYER_COLORS as readonly string[]).includes(parsed.color)
      ) {
        return { avatar: parsed.avatar, color: parsed.color };
      }
    }
  } catch {
    // ignore
  }
  return {
    avatar: PLAYER_AVATARS[Math.floor(Math.random() * PLAYER_AVATARS.length)],
    color: PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)],
  };
}

export function PlayerView() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const { socket, connected } = useSocket();

  const [code, setCode] = useState((routeCode ?? '').toUpperCase());
  const [nickname, setNickname] = useState('');
  const [style, setStyle] = useState(() => loadSavedStyle());
  const [playerState, setPlayerState] = useState<PlayerRoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (routeCode) {
      setCode(routeCode.toUpperCase());
    }
  }, [routeCode]);

  useEffect(() => {
    if (!connected) return;

    const saved = loadPlayerSession();
    if (!saved) return;

    const targetCode = routeCode ? routeCode.toUpperCase() : saved.code;
    if (targetCode !== saved.code) return;

    socket.emit('player:reconnect', saved, (ack) => {
      if (ack.ok) {
        setPlayerState(ack.state);
        setError(null);
      } else {
        clearPlayerSession();
      }
    });
  }, [connected, routeCode, socket]);

  useEffect(() => {
    const onPlayerState = (state: PlayerRoomState) => {
      setPlayerState(state);
      setActionError(null);
    };
    const onKicked = ({ reason }: { reason: string }) => {
      clearPlayerSession();
      setPlayerState(null);
      setError(reason);
    };

    socket.on('player:state', onPlayerState);
    socket.on('player:kicked', onKicked);
    return () => {
      socket.off('player:state', onPlayerState);
      socket.off('player:kicked', onKicked);
    };
  }, [socket]);

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setJoining(true);

    localStorage.setItem(STYLE_STORAGE_KEY, JSON.stringify(style));

    socket.emit(
      'player:joinRoom',
      { code, nickname, avatar: style.avatar, color: style.color },
      (ack) => {
      setJoining(false);
      if (!ack.ok) {
        setError(ack.error);
        return;
      }
      savePlayerSession({ code: ack.state.code, playerToken: ack.playerToken });
      setPlayerState(ack.state);
    });
  };

  const handleLeave = () => {
    const saved = loadPlayerSession();
    if (saved) {
      socket.emit('player:leaveRoom', saved);
    }
    clearPlayerSession();
    setPlayerState(null);
  };

  const handleGameAction = (action: unknown) => {
    const saved = loadPlayerSession();
    if (!saved) return;
    setActionError(null);
    socket.emit('player:gameAction', { ...saved, action }, (ack) => {
      if (!ack.ok) {
        setActionError(ack.error);
      }
    });
  };

  const activeRankingState =
    playerState?.status !== 'LOBBY' &&
    playerState?.gameState &&
    typeof playerState.gameState === 'object' &&
    'serverNow' in playerState.gameState
      ? (playerState.gameState as {
          phase?: string;
          phaseEndsAt?: number | null;
          phaseDurationMs?: number | null;
          serverNow?: number;
        })
      : null;

  const { secondsLeft: headerSecondsLeft } = useSyncedTimers(
    activeRankingState?.phaseEndsAt ?? null,
    activeRankingState?.phaseDurationMs ?? null,
    activeRankingState?.serverNow ?? null,
    Boolean(playerState?.paused)
  );

  if (playerState) {
    const activeGameUI = getGameUI(playerState.selectedGameId);
    const me = playerState.players.find((p) => p.id === playerState.playerId);

    return (
      <main className="min-h-screen flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-6 shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              {playerState.status === 'LOBBY' && (
                <p className="text-xs uppercase tracking-wider text-slate-400 mb-1">
                  Room {playerState.code}
                </p>
              )}
              <PlayerBadge
                name={playerState.nickname}
                avatar={me?.avatar}
                color={me?.color}
                size="lg"
              />
            </div>
            {(playerState.status === 'LOBBY' || !connected) && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  connected ? 'bg-emerald-950 text-emerald-300' : 'bg-amber-950 text-amber-300'
                }`}
              >
                {connected ? 'Connected' : 'Reconnecting...'}
              </span>
            )}
            {playerState.status !== 'LOBBY' &&
              connected &&
              headerSecondsLeft !== null &&
              activeRankingState?.phase !== 'TRANSITION' && (
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 font-mono text-sm font-bold text-amber-400">
                  {headerSecondsLeft}s
                </span>
              )}
          </div>

          {playerState.paused && playerState.status === 'IN_GAME' && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-center text-xs font-bold uppercase tracking-wider text-amber-300">
              Game Paused by Host
            </div>
          )}

          {playerState.status !== 'LOBBY' && activeGameUI && playerState.gameState ? (
            <GamePauseProvider value={Boolean(playerState.paused)}>
              <activeGameUI.PlayerScreen
                gameState={playerState.gameState}
                onAction={handleGameAction}
                actionError={actionError}
              />
            </GamePauseProvider>
          ) : (
            <>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
                <p className="text-sm text-slate-300 text-center">
                  You&apos;re in! Waiting for the host to start the game.
                </p>
                <div className="border-t border-slate-800 pt-3">
                  <p className="text-xs uppercase tracking-wider text-slate-500 mb-2">
                    In Lobby ({playerState.players.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {playerState.players.map((p) => {
                      const c = PLAYER_COLOR_STYLES[p.color] ?? PLAYER_COLOR_STYLES.indigo;
                      return (
                        <span
                          key={p.id}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${c.ring} ${c.bg} text-white`}
                        >
                          <AvatarIcon avatar={p.avatar} alt={p.nickname} className="h-5 w-5" />
                          <span>{p.nickname}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLeave}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Leave Room
              </button>
            </>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-5 shadow-xl">
        <div>
          <Link to="/" className="text-xs uppercase tracking-wider text-slate-400 hover:text-slate-200">
            &larr; Home
          </Link>
          <h1 className="text-2xl font-bold text-white mt-1">Join Game Night</h1>
        </div>

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1" htmlFor="join-code">
              Room Code
            </label>
            <input
              id="join-code"
              type="text"
              maxLength={4}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
              placeholder="ABCD"
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.35em] text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1" htmlFor="nickname">
              Nickname
            </label>
            <input
              id="nickname"
              type="text"
              maxLength={16}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Your name"
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-300">Avatar</span>
            <div className="grid grid-cols-5 gap-2">
              {PLAYER_AVATARS.map((avatarId) => (
                <button
                  key={avatarId}
                  type="button"
                  title={avatarId}
                  onClick={() => setStyle((s) => ({ ...s, avatar: avatarId }))}
                  className={`flex items-center justify-center rounded-xl border p-1.5 transition ${
                    style.avatar === avatarId
                      ? 'border-white bg-slate-800 scale-105'
                      : 'border-slate-800 bg-slate-950/70 opacity-75 hover:opacity-100'
                  }`}
                >
                  <AvatarIcon avatar={avatarId} className="h-11 w-11" />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-300">Color</span>
            <div className="flex flex-wrap gap-2.5">
              {PLAYER_COLORS.map((c) => {
                const swatch = PLAYER_COLOR_STYLES[c].swatch;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${c}`}
                    onClick={() => setStyle((s) => ({ ...s, color: c }))}
                    className={`h-8 w-8 rounded-full border-2 transition ${swatch} ${
                      style.color === c ? 'border-white scale-110' : 'border-slate-700 opacity-80'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-rose-800/70 bg-rose-950/50 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!connected || joining || code.length !== 4 || nickname.trim().length === 0}
            className="w-full rounded-xl bg-emerald-600 px-4 py-3.5 text-base font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {joining ? 'Joining...' : 'Join Lobby'}
          </button>
        </form>
      </div>
    </main>
  );
}
