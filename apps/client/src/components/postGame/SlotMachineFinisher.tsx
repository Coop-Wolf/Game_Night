import { useEffect, useMemo, useState } from 'react';
import type { PlayerPublic } from '@game-night/shared';
import { soundEngine } from '../../audio/soundEngine';
import { AvatarIcon, PLAYER_COLOR_STYLES } from '../PlayerBadge';
import type { PostGameProps } from './types';

const CONFETTI_PIECES = Array.from({ length: 42 }, (_, idx) => {
  const colors = [
    'bg-amber-400',
    'bg-rose-400',
    'bg-emerald-400',
    'bg-cyan-400',
    'bg-indigo-400',
    'bg-fuchsia-400',
  ];
  return {
    id: idx,
    leftPct: ((idx * 23 + 7) % 96) + 2,
    delaySec: ((idx * 17) % 24) / 10,
    durationSec: 2.6 + ((idx * 13) % 14) / 10,
    colorClass: colors[idx % colors.length],
    sizeClass: idx % 3 === 0 ? 'w-3 h-2' : 'w-2 h-3',
  };
});

interface ReelProps {
  place: 1 | 2 | 3;
  locked: boolean;
  displayPlayer: PlayerPublic | undefined;
}

function SlotReel({ place, locked, displayPlayer }: ReelProps) {
  if (!displayPlayer) return null;
  const colorStyle = PLAYER_COLOR_STYLES[displayPlayer.color] ?? PLAYER_COLOR_STYLES.indigo;
  const label = place === 1 ? '1st · JACKPOT' : place === 2 ? '2nd Place' : '3rd Place';

  return (
    <div
      className={`flex-1 max-w-[230px] rounded-2xl border-2 p-5 text-center transition-all duration-300 ${
        locked && place === 1
          ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_35px_rgba(251,191,36,0.3)] scale-[1.03]'
          : locked
          ? 'border-emerald-400/60 bg-slate-900'
          : 'border-slate-700 bg-slate-950/90'
      }`}
    >
      <p
        className={`text-xs font-black uppercase tracking-widest mb-4 ${
          locked && place === 1
            ? 'text-amber-300'
            : locked
            ? 'text-emerald-300'
            : 'text-slate-500'
        }`}
      >
        {label}
      </p>

      <div className="flex flex-col items-center justify-center min-h-[150px]">
        <div
          className={`flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 p-0.5 transition-transform ${
            colorStyle.bg
          } ${
            locked ? colorStyle.ring : 'border-slate-700 scale-95 opacity-80'
          }`}
        >
          <AvatarIcon avatar={displayPlayer.avatar} alt={displayPlayer.nickname} />
        </div>
        <p className="mt-3 text-xl font-black text-white truncate max-w-full">
          {displayPlayer.nickname}
        </p>
        <p className="font-mono text-sm font-bold text-amber-300 mt-0.5">
          {locked ? `${displayPlayer.score} pts` : '???'}
        </p>
      </div>
    </div>
  );
}

export function SlotMachineFinisher({
  gameName,
  players,
  onReturnToLobby,
}: PostGameProps) {
  const sorted = useMemo(
    () =>
      [...players].sort(
        (a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname)
      ),
    [players]
  );

  const hasThird = sorted.length >= 3;
  // stage: 0 = all spinning, 1 = 3rd locked, 2 = 2nd locked + drumroll, 3 = 1st JACKPOT!
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);
  const [spinTick, setSpinTick] = useState(0);

  useEffect(() => {
    setStage(0);
    const spinId = window.setInterval(() => {
      setSpinTick((t) => t + 1);
    }, 95);

    const timers: number[] = [];
    if (hasThird) {
      timers.push(
        window.setTimeout(() => {
          setStage(1);
          soundEngine.playSfx('reveal');
        }, 2600)
      );
      timers.push(
        window.setTimeout(() => {
          setStage(2);
          soundEngine.playSfx('drumroll');
        }, 5400)
      );
      timers.push(
        window.setTimeout(() => {
          setStage(3);
          soundEngine.playSfx('winner');
        }, 10200)
      );
    } else {
      timers.push(
        window.setTimeout(() => {
          setStage(2);
          soundEngine.playSfx('drumroll');
        }, 2600)
      );
      timers.push(
        window.setTimeout(() => {
          setStage(3);
          soundEngine.playSfx('winner');
        }, 7400)
      );
    }

    return () => {
      window.clearInterval(spinId);
      soundEngine.stopDrumroll();
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [hasThird]);

  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];
  const rest = sorted.slice(3);

  const isFirstLocked = stage >= 3;
  const isSecondLocked = stage >= 2;
  const isThirdLocked = stage >= 1;

  const spinPlayer = (offset: number) =>
    sorted[(spinTick + offset) % Math.max(1, sorted.length)];

  const handleSkip = () => {
    setStage(3);
    soundEngine.playSfx('winner');
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-slate-950 p-8 md:p-10 shadow-2xl space-y-8">
      {isFirstLocked && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {CONFETTI_PIECES.map((piece) => (
            <span
              key={piece.id}
              className={`animate-confetti-fall absolute top-0 rounded-sm ${piece.colorClass} ${piece.sizeClass}`}
              style={
                {
                  left: `${piece.leftPct}%`,
                  animationDelay: `${piece.delaySec}s`,
                  '--confetti-dur': `${piece.durationSec}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className="relative z-10 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            {gameName} · Jackpot Reels
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-white">
            {isFirstLocked ? 'JACKPOT!' : 'Spinning the Final Reels...'}
          </h2>
        </div>

        {!isFirstLocked ? (
          <button
            type="button"
            onClick={handleSkip}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Skip Reveal
          </button>
        ) : (
          <button
            type="button"
            onClick={onReturnToLobby}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-indigo-500"
          >
            Back to Lobby
          </button>
        )}
      </div>

      {/* Reels: 2nd (left), 1st (center), 3rd (right) */}
      <div className="relative z-10 flex items-center justify-center gap-4 md:gap-6 pt-2">
        <SlotReel
          place={2}
          locked={isSecondLocked}
          displayPlayer={isSecondLocked ? second : spinPlayer(1)}
        />
        <SlotReel
          place={1}
          locked={isFirstLocked}
          displayPlayer={isFirstLocked ? first : spinPlayer(0)}
        />
        {hasThird && (
          <SlotReel
            place={3}
            locked={isThirdLocked}
            displayPlayer={isThirdLocked ? third : spinPlayer(2)}
          />
        )}
      </div>

      {isFirstLocked && rest.length > 0 && (
        <div className="relative z-10 border-t border-slate-800/80 pt-5">
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 max-w-3xl mx-auto">
            {rest.map((player, idx) => (
              <div
                key={player.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2 text-slate-200 font-semibold">
                  <span className="font-mono text-xs text-slate-500">#{idx + 4}</span>
                  <AvatarIcon avatar={player.avatar} alt={player.nickname} className="h-6 w-6" />
                  <span>{player.nickname}</span>
                </span>
                <span className="font-mono font-bold text-slate-300">
                  {player.score} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
