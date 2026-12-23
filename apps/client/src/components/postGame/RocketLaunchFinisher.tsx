import { useEffect, useMemo, useState } from 'react';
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

export function RocketLaunchFinisher({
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

  const maxScore = Math.max(1, ...sorted.map((p) => p.score));
  // countdown: 3 -> 2 -> 1 -> 0 (launch!)
  const [countdown, setCountdown] = useState<number>(3);
  const [progress, setProgress] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setCountdown(3);
    setProgress(0);
    setFinished(false);

    const timers: number[] = [];
    let launchInterval: number | undefined;

    soundEngine.playSfx('tick');
    timers.push(
      window.setTimeout(() => {
        setCountdown(2);
        soundEngine.playSfx('tick');
      }, 900)
    );
    timers.push(
      window.setTimeout(() => {
        setCountdown(1);
        soundEngine.playSfx('tick');
      }, 1800)
    );
    timers.push(
      window.setTimeout(() => {
        setCountdown(0);
        soundEngine.playSfx('start');
        const launchMs = 5500;
        const startAt = Date.now();
        launchInterval = window.setInterval(() => {
          const raw = Math.min(1, (Date.now() - startAt) / launchMs);
          const eased = 1 - Math.pow(1 - raw, 2.3);
          setProgress(eased);
          if (raw >= 1) {
            window.clearInterval(launchInterval);
            setFinished(true);
            soundEngine.playSfx('winner');
          }
        }, 40);
      }, 2700)
    );

    return () => {
      for (const id of timers) window.clearTimeout(id);
      if (launchInterval !== undefined) window.clearInterval(launchInterval);
    };
  }, [players]);

  const handleSkip = () => {
    setCountdown(0);
    setProgress(1);
    setFinished(true);
    soundEngine.playSfx('winner');
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-b from-indigo-950/60 via-slate-950 to-slate-950 p-8 md:p-10 shadow-2xl space-y-6">
      {finished && (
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
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-300">
            {gameName} · Rocket Launch
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-white">
            {countdown > 0
              ? `Launching in ${countdown}...`
              : finished
              ? 'Touchdown in First Place!'
              : 'Blast Off!'}
          </h2>
        </div>

        {!finished ? (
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

      {/* Space launch columns */}
      <div className="relative z-10 flex items-end justify-center gap-3 md:gap-5 pt-4 h-[360px] border-b border-slate-800 pb-4">
        {sorted.map((player, idx) => {
          const targetAltitudePx = Math.round((player.score / maxScore) * 210);
          const liftPx = Math.round(targetAltitudePx * progress);
          const colorStyle = PLAYER_COLOR_STYLES[player.color] ?? PLAYER_COLOR_STYLES.indigo;
          const isWinner = finished && idx === 0;

          return (
            <div
              key={player.id}
              className="flex flex-col items-center justify-end flex-1 max-w-[115px] min-w-[64px] h-full"
            >
              <div
                className="flex flex-col items-center transition-transform duration-75"
                style={{ transform: `translateY(-${liftPx}px)` }}
              >
                {isWinner && (
                  <span className="mb-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950">
                    Winner!
                  </span>
                )}
                <div
                  className={`flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 p-0.5 ${
                    colorStyle.bg
                  } ${
                    isWinner
                      ? 'border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.5)]'
                      : colorStyle.ring
                  }`}
                >
                  <AvatarIcon avatar={player.avatar} alt={player.nickname} />
                </div>
                <span className="text-2xl mt-1">🚀</span>
                {countdown === 0 && !finished && (
                  <span className="text-sm animate-pulse">🔥</span>
                )}
              </div>

              <div className="mt-2 text-center">
                <p className="text-xs font-bold text-white truncate max-w-[90px]">
                  {player.nickname}
                </p>
                <p className="font-mono text-[11px] font-bold text-indigo-300">
                  {finished ? `${player.score} pts` : '···'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
