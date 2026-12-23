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

interface EnvelopeCardProps {
  place: 1 | 2 | 3;
  player: PlayerPublic | undefined;
  opened: boolean;
}

function EnvelopeCard({ place, player, opened }: EnvelopeCardProps) {
  if (!player) return null;
  const colorStyle = PLAYER_COLOR_STYLES[player.color] ?? PLAYER_COLOR_STYLES.indigo;
  const subtitle =
    place === 1
      ? 'Tonight’s Champion'
      : place === 2
      ? '2nd Place Finisher'
      : '3rd Place Finisher';

  return (
    <div
      className={`relative flex-1 max-w-[240px] rounded-2xl border-2 p-5 text-center transition-all duration-500 min-h-[240px] flex flex-col items-center justify-center ${
        opened && place === 1
          ? 'border-amber-400 bg-gradient-to-b from-amber-500/20 via-rose-950/30 to-slate-950 shadow-[0_0_40px_rgba(251,191,36,0.3)] scale-[1.03]'
          : opened
          ? 'border-amber-500/50 bg-slate-900/95'
          : 'border-amber-600/40 bg-gradient-to-b from-amber-900/30 to-slate-950'
      }`}
    >
      {opened ? (
        <div className="flex flex-col items-center">
          <p className="text-[11px] font-black uppercase tracking-widest text-amber-300 mb-3">
            {subtitle}
          </p>
          <div
            className={`flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 p-0.5 ${colorStyle.bg} ${
              place === 1
                ? 'border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.4)]'
                : colorStyle.ring
            }`}
          >
            <AvatarIcon avatar={player.avatar} alt={player.nickname} />
          </div>
          <p className="mt-3 text-xl font-black text-white">{player.nickname}</p>
          <p className="font-mono text-sm font-extrabold text-amber-300 mt-0.5">
            {player.score} pts
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-16 w-24 items-center justify-center rounded-xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-400/25 to-amber-700/20 shadow-inner">
            <span className="text-3xl">✉️</span>
          </div>
          <p className="text-xs font-black uppercase tracking-widest text-amber-200/80">
            {subtitle}
          </p>
          <span className="rounded-full border border-rose-500/40 bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-200">
            Sealed
          </span>
        </div>
      )}
    </div>
  );
}

export function GoldEnvelopesFinisher({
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
  // stage: 0 = sealed, 1 = 3rd opened, 2 = 2nd opened + drumroll, 3 = 1st opened!
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    setStage(0);
    const timers: number[] = [];

    if (hasThird) {
      timers.push(
        window.setTimeout(() => {
          setStage(1);
          soundEngine.playSfx('reveal');
        }, 2500)
      );
      timers.push(
        window.setTimeout(() => {
          setStage(2);
          soundEngine.playSfx('drumroll');
        }, 5500)
      );
      timers.push(
        window.setTimeout(() => {
          setStage(3);
          soundEngine.playSfx('winner');
        }, 10300)
      );
    } else {
      timers.push(
        window.setTimeout(() => {
          setStage(2);
          soundEngine.playSfx('drumroll');
        }, 2500)
      );
      timers.push(
        window.setTimeout(() => {
          setStage(3);
          soundEngine.playSfx('winner');
        }, 7300)
      );
    }

    return () => {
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
  const isFirstOpened = stage >= 3;

  const handleSkip = () => {
    setStage(3);
    soundEngine.playSfx('winner');
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-rose-500/30 bg-gradient-to-b from-rose-950/40 via-slate-950 to-slate-950 p-8 md:p-10 shadow-2xl space-y-8">
      {isFirstOpened && (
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
          <p className="text-xs font-bold uppercase tracking-widest text-rose-300">
            {gameName} · Awards Ceremony
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-white">
            {isFirstOpened ? 'And Tonight’s Champion Is...' : 'Opening the Gold Envelopes...'}
          </h2>
        </div>

        {!isFirstOpened ? (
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

      {/* Envelopes: 2nd (left), 1st (center), 3rd (right) */}
      <div className="relative z-10 flex items-center justify-center gap-4 md:gap-6 pt-2">
        <EnvelopeCard place={2} player={second} opened={stage >= 2} />
        <EnvelopeCard place={1} player={first} opened={stage >= 3} />
        {hasThird && <EnvelopeCard place={3} player={third} opened={stage >= 1} />}
      </div>

      {isFirstOpened && rest.length > 0 && (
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
