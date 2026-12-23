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

export function ArcadeRaceFinisher({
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
  // progress 0 -> 1 over ~7 seconds, with dramatic slowdown at the top
  const [progress, setProgress] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setProgress(0);
    setFinished(false);
    const totalMs = 7000;
    const startAt = Date.now();
    let lastTickStep = -1;

    const id = window.setInterval(() => {
      const elapsed = Date.now() - startAt;
      const raw = Math.min(1, elapsed / totalMs);
      // Ease out slightly for suspense at the finish line
      const eased = 1 - Math.pow(1 - raw, 2.2);
      setProgress(eased);

      const tickStep = Math.floor(raw * 14);
      if (tickStep > lastTickStep && raw < 1) {
        lastTickStep = tickStep;
        soundEngine.playSfx('tick');
      }

      if (raw >= 1) {
        window.clearInterval(id);
        setFinished(true);
        soundEngine.playSfx('winner');
      }
    }, 50);

    return () => window.clearInterval(id);
  }, [players]);

  const handleSkip = () => {
    setProgress(1);
    setFinished(true);
    soundEngine.playSfx('winner');
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-cyan-500/30 bg-slate-950 p-8 md:p-10 shadow-[0_0_50px_rgba(6,182,212,0.12)] space-y-6">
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
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-400">
            {gameName} · Arcade Leaderboard
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-white">
            {finished ? 'NEW HIGH SCORE!' : 'Tallying Final Scores...'}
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

      {/* Racing vertical bars */}
      <div className="relative z-10 flex items-end justify-center gap-3 md:gap-5 pt-6 min-h-[340px]">
        {sorted.map((player, idx) => {
          const targetRatio = player.score / maxScore;
          const currentRatio = targetRatio * progress;
          const displayScore = Math.round(player.score * progress);
          const barHeightPx = Math.max(24, Math.round(currentRatio * 220));
          const colorStyle = PLAYER_COLOR_STYLES[player.color] ?? PLAYER_COLOR_STYLES.indigo;
          const isWinner = finished && idx === 0;

          return (
            <div
              key={player.id}
              className="flex flex-col items-center justify-end flex-1 max-w-[120px] min-w-[64px]"
            >
              {isWinner && (
                <span className="mb-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950 animate-bounce">
                  High Score!
                </span>
              )}

              <div
                className={`mb-2 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 p-0.5 ${
                  colorStyle.bg
                } ${isWinner ? 'border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.5)]' : colorStyle.ring}`}
              >
                <AvatarIcon avatar={player.avatar} alt={player.nickname} />
              </div>

              <span className="font-mono text-sm font-black text-cyan-300 mb-1.5">
                {displayScore}
              </span>

              <div
                className={`w-full rounded-t-xl border-t-2 border-x transition-[height] duration-75 ${
                  isWinner
                    ? 'border-amber-300 bg-gradient-to-t from-amber-600/40 via-amber-500/70 to-amber-300'
                    : idx === 1 && finished
                    ? 'border-slate-300 bg-gradient-to-t from-slate-700/60 to-slate-400/80'
                    : idx === 2 && finished
                    ? 'border-orange-400 bg-gradient-to-t from-orange-800/60 to-orange-500/80'
                    : 'border-cyan-400/70 bg-gradient-to-t from-indigo-900/70 to-cyan-500/70'
                }`}
                style={{ height: `${barHeightPx}px` }}
              />

              <p className="mt-2 truncate w-full text-center text-xs font-bold text-white">
                {player.nickname}
              </p>
              {finished && (
                <span className="font-mono text-[10px] font-bold text-slate-400">
                  #{idx + 1}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
