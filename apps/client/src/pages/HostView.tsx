import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import type { HostRoomState } from '@game-night/shared';
import { PlayerBadge, PlayersProvider } from '../components/PlayerBadge';
import { GamePauseProvider } from '../context/GamePauseContext';
import { getGameUI } from '../games/registry';
import { useHostAudio } from '../hooks/useHostAudio';
import { useSocket } from '../hooks/useSocket';

const HOST_SESSION_KEY = 'game_night_host_session';

interface HostSession {
  code: string;
  hostToken: string;
}

function loadHostSession(): HostSession | null {
  try {
    const raw = sessionStorage.getItem(HOST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HostSession>;
    if (typeof parsed.code === 'string' && typeof parsed.hostToken === 'string') {
      return { code: parsed.code, hostToken: parsed.hostToken };
    }
    return null;
  } catch {
    return null;
  }
}

export function HostView() {
  const { socket, connected } = useSocket();
  const [roomState, setRoomState] = useState<HostRoomState | null>(null);
  const [hostToken, setHostToken] = useState<string | null>(null);
  const [selectedGame, setSelectedGame] = useState<string>('quiplash');
  const [totalRounds, setTotalRounds] = useState<number>(3);
  const [categoryMode, setCategoryMode] = useState<'fixed' | 'leader'>('fixed');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedPack, setSelectedPack] = useState<string>('base');
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const audio = useHostAudio(roomState);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if browser blocks fullscreen
    }
  };

  const createNewRoom = () => {
    setError(null);
    sessionStorage.removeItem(HOST_SESSION_KEY);
    socket.emit('host:createRoom', (ack) => {
      if (!ack.ok) {
        setError(ack.error);
        return;
      }
      sessionStorage.setItem(
        HOST_SESSION_KEY,
        JSON.stringify({ code: ack.code, hostToken: ack.hostToken })
      );
      setHostToken(ack.hostToken);
      setRoomState(ack.state);
    });
  };

  useEffect(() => {
    if (!connected) return;

    const saved = loadHostSession();
    if (saved) {
      socket.emit('host:reconnect', saved, (ack) => {
        if (ack.ok) {
          setHostToken(saved.hostToken);
          setRoomState(ack.state);
        } else {
          createNewRoom();
        }
      });
    } else {
      createNewRoom();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected]);

  useEffect(() => {
    const onHostState = (state: HostRoomState) => {
      setRoomState(state);
    };
    socket.on('host:state', onHostState);
    return () => {
      socket.off('host:state', onHostState);
    };
  }, [socket]);

  const handleKick = (playerId: string) => {
    if (!roomState || !hostToken) return;
    socket.emit('host:kickPlayer', {
      code: roomState.code,
      hostToken,
      playerId,
    });
  };

  const handleStartGame = () => {
    if (!roomState || !hostToken) return;
    setError(null);
    socket.emit(
      'host:startGame',
      {
        code: roomState.code,
        hostToken,
        gameId: selectedGame,
        totalRounds,
        categoryMode: selectedGame === 'speed-trivia' ? categoryMode : undefined,
        category:
          selectedGame === 'speed-trivia' && categoryMode === 'fixed'
            ? selectedCategory
            : undefined,
        pack: chosenMeta?.packs ? selectedPack : undefined,
      },
      (ack) => {
        if (!ack.ok) {
          setError(ack.error);
        }
      }
    );
  };

  const handleNextPhase = () => {
    if (!roomState || !hostToken) return;
    socket.emit('host:nextPhase', { code: roomState.code, hostToken });
  };

  const handleReturnToLobby = () => {
    if (!roomState || !hostToken) return;
    socket.emit('host:returnToLobby', { code: roomState.code, hostToken });
  };

  const handleTogglePause = () => {
    if (!roomState || !hostToken) return;
    socket.emit('host:togglePause', { code: roomState.code, hostToken });
  };

  if (!roomState) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <p className="text-slate-400">Creating room...</p>
      </main>
    );
  }

  const activeGameUI = getGameUI(roomState.selectedGameId);
  const chosenMeta = roomState.availableGames.find((g) => g.id === selectedGame);
  const roundOptions = chosenMeta?.roundOptions ?? [3, 5, 10];
  const canStart = chosenMeta ? roomState.players.length >= chosenMeta.minPlayers : false;

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto flex flex-col gap-6">
      <header className="flex items-center justify-between">
        <div>
          <Link to="/" className="text-xs uppercase tracking-wider text-slate-400 hover:text-slate-200">
            &larr; Home
          </Link>
          <h1 className="text-3xl font-extrabold text-white">
            Coop &amp; Kenz Games
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5">
            <button
              type="button"
              onClick={audio.toggleSfx}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                audio.sfxEnabled
                  ? 'bg-emerald-600/20 text-emerald-300'
                  : 'bg-slate-800 text-slate-500'
              }`}
            >
              SFX {audio.sfxEnabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={audio.toggleMusic}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                audio.musicEnabled
                  ? 'bg-indigo-600/20 text-indigo-300'
                  : 'bg-slate-800 text-slate-500'
              }`}
            >
              Music {audio.musicEnabled ? 'On' : 'Off'}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.volume}
              onChange={(e) => audio.setVolume(Number(e.target.value))}
              aria-label="Master Volume"
              className="w-16 accent-indigo-500 cursor-pointer"
            />
          </div>

          {roomState.status === 'IN_GAME' && (
            <button
              type="button"
              onClick={handleTogglePause}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                roomState.paused
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              {roomState.paused ? 'Resume' : 'Pause'}
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>

          {roomState.status !== 'LOBBY' && (
            <button
              type="button"
              onClick={handleReturnToLobby}
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              End Game
            </button>
          )}
          <button
            type="button"
            onClick={createNewRoom}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
          >
            New Room
          </button>
        </div>
      </header>

      {error && (
        <p className="rounded-xl border border-rose-800 bg-rose-950/40 px-4 py-3 text-sm text-rose-300">
          {error}
        </p>
      )}

      {roomState.paused && roomState.status === 'IN_GAME' && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-4 py-2.5 text-center text-sm font-bold uppercase tracking-wider text-amber-300">
          Game Paused — Click Resume to continue
        </div>
      )}

      {roomState.status !== 'LOBBY' && activeGameUI && roomState.gameState ? (
        <GamePauseProvider value={Boolean(roomState.paused)}>
          <PlayersProvider players={roomState.players}>
            <activeGameUI.HostScreen
              gameState={roomState.gameState}
              onNextPhase={handleNextPhase}
              onReturnToLobby={handleReturnToLobby}
            />
          </PlayersProvider>
        </GamePauseProvider>
      ) : (
        <div className="grid gap-8 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 flex flex-col items-center text-center gap-5">
            <div className="space-y-1">
              <p className="text-sm uppercase tracking-widest text-slate-400">Room Code</p>
              <p className="font-mono text-6xl font-black tracking-[0.25em] text-indigo-400">
                {roomState.code}
              </p>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-lg">
              <QRCodeSVG value={roomState.joinUrl} size={200} />
            </div>

            <div className="space-y-1">
              <p className="text-sm text-slate-300">Scan with your phone camera or visit:</p>
              <p className="font-mono text-xs text-indigo-300 break-all">{roomState.joinUrl}</p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">
                  Players ({roomState.players.length})
                </h2>
                <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
                  {roomState.status}
                </span>
              </div>

              {roomState.players.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-500">
                  Waiting for players to join...
                </p>
              ) : (
                <ul className="space-y-2">
                  {roomState.players.map((player) => (
                    <li
                      key={player.id}
                      className="flex items-center justify-between rounded-xl bg-slate-950/70 px-4 py-3 border border-slate-800/80"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            player.connected ? 'bg-emerald-400' : 'bg-amber-500'
                          }`}
                          title={player.connected ? 'Connected' : 'Disconnected'}
                        />
                        <PlayerBadge
                          name={player.nickname}
                          avatar={player.avatar}
                          color={player.color}
                          size="sm"
                        />
                        {!player.connected && (
                          <span className="text-xs text-amber-400">(reconnecting)</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleKick(player.id)}
                        className="text-xs text-slate-400 hover:text-rose-400"
                      >
                        Kick
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-3 border-t border-slate-800 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Select Game
              </p>
              <div className="space-y-2">
                {roomState.availableGames.map((game) => (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => {
                      setSelectedGame(game.id);
                      const nextRounds = game.roundOptions ?? [3, 5, 10];
                      if (!nextRounds.includes(totalRounds)) {
                        setTotalRounds(nextRounds[0]);
                      }
                    }}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      selectedGame === game.id
                        ? 'border-indigo-500 bg-indigo-950/40'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{game.name}</span>
                      <span className="text-xs text-slate-400">
                        {game.minPlayers}–{game.maxPlayers} players
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{game.description}</p>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Rounds
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {roundOptions.map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setTotalRounds(count)}
                      className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                        totalRounds === count
                          ? 'border-indigo-500 bg-indigo-950/50 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {count} {count === 1 ? 'Round' : 'Rounds'}
                    </button>
                  ))}
                </div>
              </div>

              {chosenMeta?.packs && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Prompt Pack
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {chosenMeta.packs.map((pack) => (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => setSelectedPack(pack.id)}
                        className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                          selectedPack === pack.id
                            ? 'border-rose-500 bg-rose-950/40 text-white'
                            : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        {pack.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {chosenMeta?.categories && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Category Mode
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCategoryMode('fixed')}
                      className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                        categoryMode === 'fixed'
                          ? 'border-indigo-500 bg-indigo-950/50 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      Fixed Category
                    </button>
                    <button
                      type="button"
                      onClick={() => setCategoryMode('leader')}
                      className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                        categoryMode === 'leader'
                          ? 'border-indigo-500 bg-indigo-950/50 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      Leader Picks
                    </button>
                  </div>

                  {categoryMode === 'fixed' && (
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-white focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="ALL">All Categories (Mixed)</option>
                      {chosenMeta.categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleStartGame}
                disabled={!canStart}
                className="w-full rounded-xl bg-emerald-600 px-5 py-3.5 font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {canStart
                  ? `Start ${chosenMeta?.name ?? 'Game'}`
                  : `Need at least ${chosenMeta?.minPlayers ?? 2} players`}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
