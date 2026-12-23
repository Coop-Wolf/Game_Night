import { useEffect, useMemo, useState } from 'react';
import type { PlayerPublic } from '@game-night/shared';
import { soundEngine } from '../../audio/soundEngine';
import { AvatarIcon, PLAYER_COLOR_STYLES } from '../PlayerBadge';
import type { PostGameProps } from './types';

// Deterministic confetti pieces so renders stay pure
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

interface PodiumSlotProps {
  place: 1 | 2 | 3;
  player: PlayerPublic | undefined;
  revealed: boolean;
  heightClass: string;
}

function PodiumSlot({ place, player, revealed, heightClass }: PodiumSlotProps) {
  if (!player) return null;

  const colorStyle = PLAYER_COLOR_STYLES[player.color] ?? PLAYER_COLOR_STYLES.indigo;
  const placeConfig = {
    1: {
      badge: '1st Place',
      medal: '👑',
      pillar:
        'border-amber-400/70 bg-gradient-to-b from-amber-500/30 via-amber-600/15 to-slate-950/90',
      ring: 'border-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.35)]',
      text: 'text-amber-300',
    },
    2: {
      badge: '2nd Place',
      medal: '🥈',
      pillar:
        'border-slate-300/50 bg-gradient-to-b from-slate-400/20 via-slate-600/10 to-slate-950/90',
      ring: 'border-slate-300/80 shadow-[0_0_24px_rgba(203,213,225,0.2)]',
      text: 'text-slate-200',
    },
    3: {
      badge: '3rd Place',
      medal: '🥉',
      pillar:
        'border-orange-500/50 bg-gradient-to-b from-orange-500/20 via-orange-700/10 to-slate-950/90',
      ring: 'border-orange-400/80 shadow-[0_0_24px_rgba(251,146,60,0.2)]',
      text: 'text-orange-300',
    },
  }[place];

  return (
    <div className="flex flex-col items-center justify-end flex-1 max-w-[240px]">
      <div
        className={`mb-4 flex flex-col items-center text-center transition-all duration-700 ${
          revealed
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-40 translate-y-3 scale-95'
        }`}
      >
        {revealed ? (
          <>
            <span className="text-3xl mb-1">{placeConfig.medal}</span>
            <div
              className={`flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 p-0.5 ${colorStyle.bg} ${placeConfig.ring}`}
            >
              <AvatarIcon avatar={player.avatar} alt={player.nickname} />
            </div>
            <p className="mt-2.5 text-xl font-black text-white tracking-tight">
              {player.nickname}
            </p>
            <p className={`font-mono text-base font-extrabold ${placeConfig.text}`}>
              {player.score} pts
            </p>
          </>
        ) : (
          <>
            <span className="text-2xl mb-1 opacity-60">✨</span>
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-slate-600 bg-slate-900/80 text-2xl font-black text-slate-500">
              ?
            </div>
            <p className="mt-2.5 text-sm font-bold uppercase tracking-widest text-slate-500">
              {placeConfig.badge}
            </p>
          </>
        )}
      </div>

      <div
        className={`w-full rounded-t-2xl border-t-2 border-x px-4 py-4 flex flex-col items-center justify-start transition-all duration-500 ${heightClass} ${
          revealed
            ? placeConfig.pillar
            : 'border-slate-700/70 bg-slate-900/70'
        }`}
      >
        <span
          className={`text-2xl font-black ${
            revealed ? placeConfig.text : 'text-slate-600'
          }`}
        >
          #{place}
        </span>
      </div>
    </div>
  );
}

export function PodiumFinisher({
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
  // stage:
  // 0 = sweeping spotlight (0-3s)
  // 1 = 3rd revealed (3-6s) [skipped if < 3 players]
  // 2 = 2nd revealed (6-11s, 5s suspense before 1st!)
  // 3 = 1st revealed + spotlight locked + confetti (11s+)
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    setStage(0);
    const timers: number[] = [];

    if (hasThird) {
      timers.push(window.setTimeout(() => setStage(1), 3000));
      timers.push(
        window.setTimeout(() => {
          setStage(2);
          soundEngine.playSfx('drumroll');
        }, 6000)
      );
      timers.push(
        window.setTimeout(() => {
          setStage(3);
          soundEngine.playSfx('winner');
        }, 11000)
      );
    } else {
      timers.push(
        window.setTimeout(() => {
          setStage(2);
          soundEngine.playSfx('drumroll');
        }, 3000)
      );
      timers.push(
        window.setTimeout(() => {
          setStage(3);
          soundEngine.playSfx('winner');
        }, 8000)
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

  const isFirstRevealed = stage >= 3;
  const isSecondRevealed = stage >= 2;
  const isThirdRevealed = stage >= 1;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/95 p-8 md:p-10 shadow-2xl space-y-8">
      {/* Moving spotlight (sweeps until 1st is revealed, then locks onto 1st place center) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {isFirstRevealed ? (
          <div
            className="absolute left-1/2 top-1/3 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-700"
            style={{
              background:
                'radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(251,191,36,0.08) 45%, rgba(2,6,23,0) 72%)',
            }}
          />
        ) : (
          <div
            className="animate-podium-sweep absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(129,140,248,0.28) 0%, rgba(99,102,241,0.1) 45%, rgba(2,6,23,0) 72%)',
            }}
          />
        )}
      </div>

      {/* Confetti burst when 1st place is revealed */}
      {isFirstRevealed && (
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
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
            {gameName}
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-white">
            {isFirstRevealed ? 'Final Podium!' : 'And the Winners Are...'}
          </h2>
        </div>

        {!isFirstRevealed ? (
          <button
            type="button"
            onClick={() => {
              setStage(3);
              soundEngine.playSfx('winner');
            }}
            className="rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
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

      {/* Podium stage: 2nd (left), 1st (center), 3rd (right) */}
      <div className="relative z-10 flex items-end justify-center gap-4 md:gap-6 pt-6 min-h-[340px]">
        <PodiumSlot
          place={2}
          player={second}
          revealed={isSecondRevealed}
          heightClass="h-32"
        />
        <PodiumSlot
          place={1}
          player={first}
          revealed={isFirstRevealed}
          heightClass="h-44"
        />
        {hasThird && (
          <PodiumSlot
            place={3}
            player={third}
            revealed={isThirdRevealed}
            heightClass="h-24"
          />
        )}
      </div>

      {/* Remaining players (4th+) once 1st place is revealed */}
      {isFirstRevealed && rest.length > 0 && (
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
