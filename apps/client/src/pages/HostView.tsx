import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { HostRoomState } from '@game-night/shared';
import { PlayersProvider } from '../components/PlayerBadge';
// Swap between JackboxLobby and ClassicLobby anytime to compare layouts
import { JackboxLobby as ActiveLobby } from '../components/lobby/JackboxLobby';
import { PodiumFinisher } from '../components/postGame/PodiumFinisher';
import { ThreeDoorsFinisher } from '../components/postGame/ThreeDoorsFinisher';
import { ArcadeRaceFinisher } from '../components/postGame/ArcadeRaceFinisher';
import { SlotMachineFinisher } from '../components/postGame/SlotMachineFinisher';
import { GoldEnvelopesFinisher } from '../components/postGame/GoldEnvelopesFinisher';
import { RocketLaunchFinisher } from '../components/postGame/RocketLaunchFinisher';

const POST_GAME_FINISHERS = [
  PodiumFinisher,
  ThreeDoorsFinisher,
  ArcadeRaceFinisher,
  SlotMachineFinisher,
  GoldEnvelopesFinisher,
  RocketLaunchFinisher,
] as const;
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
  const [soundMenuOpen, setSoundMenuOpen] = useState(false);
  const [postGameIndex, setPostGameIndex] = useState(0);
  const prevStatusRef = useRef<string | null>(null);
  const soundMenuRef = useRef<HTMLDivElement | null>(null);
  const audio = useHostAudio(roomState);

  useEffect(() => {
    const status = roomState?.status ?? null;
    if (status === 'POST_GAME' && prevStatusRef.current !== 'POST_GAME') {
      setPostGameIndex((prev) => {
        if (POST_GAME_FINISHERS.length <= 1) return 0;
        const offset =
          1 + Math.floor(Math.random() * (POST_GAME_FINISHERS.length - 1));
        return (prev + offset) % POST_GAME_FINISHERS.length;
      });
    }
    prevStatusRef.current = status;
  }, [roomState?.status]);

  useEffect(() => {
    if (!soundMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (soundMenuRef.current && !soundMenuRef.current.contains(e.target as Node)) {
        setSoundMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [soundMenuOpen]);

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
    setError(null);
    socket.emit(
      'host:kickPlayer',
      {
        code: roomState.code,
        hostToken,
        playerId,
      },
      (ack) => {
        if (ack && !ack.ok) {
          setError(ack.error);
        }
      }
    );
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
    setError(null);
    socket.emit('host:nextPhase', { code: roomState.code, hostToken }, (ack) => {
      if (ack && !ack.ok) {
        setError(ack.error);
      }
    });
  };

  const handleReturnToLobby = () => {
    if (!roomState || !hostToken) return;
    setError(null);
    socket.emit('host:returnToLobby', { code: roomState.code, hostToken }, (ack) => {
      if (ack && !ack.ok) {
        setError(ack.error);
      }
    });
  };

  const handleTogglePause = () => {
    if (!roomState || !hostToken) return;
    setError(null);
    socket.emit('host:togglePause', { code: roomState.code, hostToken }, (ack) => {
      if (ack && !ack.ok) {
        setError(ack.error);
      }
    });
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
      <header className="space-y-1">
        <div>
          <Link to="/" className="text-xs uppercase tracking-wider text-slate-400 hover:text-slate-200">
            &larr; Home
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 md:gap-8 items-center">
          <h1 className="text-3xl font-extrabold text-white text-center">
            Coop &amp; Kenz Games
          </h1>
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5">
          <div className="relative" ref={soundMenuRef}>
            <button
              type="button"
              onClick={() => setSoundMenuOpen((open) => !open)}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
                soundMenuOpen
                  ? 'border-indigo-500 bg-indigo-950/50 text-white'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              Sound
            </button>

            {soundMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 z-40 rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-2xl space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={audio.toggleSfx}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      audio.sfxEnabled
                        ? 'border-emerald-500/40 bg-emerald-600/20 text-emerald-300'
                        : 'border-slate-800 bg-slate-950 text-slate-500'
                    }`}
                  >
                    SFX {audio.sfxEnabled ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={audio.toggleMusic}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      audio.musicEnabled
                        ? 'border-indigo-500/40 bg-indigo-600/20 text-indigo-300'
                        : 'border-slate-800 bg-slate-950 text-slate-500'
                    }`}
                  >
                    Music {audio.musicEnabled ? 'On' : 'Off'}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold uppercase tracking-wider">Volume</span>
                    <span className="font-mono">{Math.round(audio.volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audio.volume}
                    onChange={(e) => audio.setVolume(Number(e.target.value))}
                    aria-label="Master Volume"
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-2 border-t border-slate-800 pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Sound Theme
                  </p>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                    {audio.themes.map((theme) => {
                      const active = audio.themeId === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => audio.setThemeId(theme.id)}
                          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                            active
                              ? 'border-indigo-500 bg-indigo-950/50 text-white'
                              : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span className="text-xs font-bold">{theme.label}</span>
                          <span className="text-[11px] text-slate-400">
                            {theme.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {roomState.status === 'IN_GAME' && (
            <button
              type="button"
              onClick={handleTogglePause}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
                roomState.paused
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {roomState.paused ? 'Resume' : 'Pause'}
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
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
            Reset
          </button>
          </div>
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

      {roomState.status === 'POST_GAME' && roomState.selectedGameId !== 'draw-and-pass' ? (
        (() => {
          const ActivePostGame = POST_GAME_FINISHERS[postGameIndex];
          return (
            <ActivePostGame
              gameName={
                roomState.availableGames.find((g) => g.id === roomState.selectedGameId)
                  ?.name ?? 'Game Night'
              }
              players={roomState.players}
              onReturnToLobby={handleReturnToLobby}
            />
          );
        })()
      ) : roomState.status !== 'LOBBY' && activeGameUI && roomState.gameState ? (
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
        <ActiveLobby
          roomState={roomState}
          selectedGame={selectedGame}
          onSelectGame={(gameId) => {
            setSelectedGame(gameId);
            const meta = roomState.availableGames.find((g) => g.id === gameId);
            const nextRounds = meta?.roundOptions ?? [3, 5, 10];
            if (!nextRounds.includes(totalRounds)) {
              setTotalRounds(nextRounds[0]);
            }
          }}
          totalRounds={totalRounds}
          onSelectRounds={setTotalRounds}
          selectedPack={selectedPack}
          onSelectPack={setSelectedPack}
          categoryMode={categoryMode}
          onSelectCategoryMode={setCategoryMode}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          chosenMeta={chosenMeta}
          roundOptions={roundOptions}
          canStart={canStart}
          onKick={handleKick}
          onStartGame={handleStartGame}
        />
      )}
    </main>
  );
}
