import { useState } from 'react';
import type { RankingGameAction, RankingGamePlayerState } from '@game-night/shared';
import { useSyncedTimers } from '../../hooks/useSyncedTimers';

interface PlayerScreenProps {
  gameState: RankingGamePlayerState;
  onAction: (action: RankingGameAction) => void;
  actionError: string | null;
}

interface RankEditorProps {
  items: string[];
  rankLabels: [string, string, string, string, string];
  submitLabel: string;
  onChange: (ordered: string[]) => void;
  onSubmit: (ordered: string[]) => void;
}

const RANK_BADGE_STYLES = [
  'bg-rose-500/20 text-rose-300 border-rose-500/40',
  'bg-orange-500/20 text-orange-300 border-orange-500/40',
  'bg-amber-500/20 text-amber-300 border-amber-500/40',
  'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  'bg-slate-700/60 text-slate-300 border-slate-600/60',
];

function RankEditor({
  items,
  rankLabels,
  submitLabel,
  onChange,
  onSubmit,
}: RankEditorProps) {
  const [order, setOrder] = useState<string[]>(items);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const handleCardTap = (index: number) => {
    if (selectedIndex === null) {
      setSelectedIndex(index);
      return;
    }
    if (selectedIndex === index) {
      setSelectedIndex(null);
      return;
    }
    const copy = [...order];
    [copy[selectedIndex], copy[index]] = [copy[index], copy[selectedIndex]];
    setOrder(copy);
    setSelectedIndex(null);
    onChange(copy);
  };

  return (
    <div className="space-y-4">
      <p className="text-center text-xs text-slate-400">
        Tap any two scenarios to swap their positions.
      </p>

      <div className="space-y-2.5">
        {order.map((text, idx) => {
          const isSelected = selectedIndex === idx;
          const badgeStyle = RANK_BADGE_STYLES[idx] ?? RANK_BADGE_STYLES[4];
          return (
            <button
              key={text}
              type="button"
              onClick={() => handleCardTap(idx)}
              className={`flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-150 ${
                isSelected
                  ? 'scale-[1.01] border-amber-400 bg-amber-500/15 shadow-[0_0_20px_rgba(251,191,36,0.18)]'
                  : 'border-slate-800 bg-slate-950/90 hover:border-slate-600 active:scale-[0.99]'
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-sm font-black ${badgeStyle}`}
              >
                #{idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {rankLabels[idx]}
                  </p>
                  {isSelected && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Tap another to swap
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm font-semibold text-white leading-snug">
                  {text}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onSubmit(order)}
        className="w-full rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3.5 text-base font-extrabold text-white shadow-lg transition hover:from-emerald-500 hover:to-teal-500 active:scale-[0.99]"
      >
        {submitLabel}
      </button>
    </div>
  );
}

export function RankingGamePlayerScreen({
  gameState,
  onAction,
  actionError,
}: PlayerScreenProps) {
  const { elapsedMs, progressPct } = useSyncedTimers(
    gameState.phaseEndsAt,
    gameState.phaseDurationMs,
    gameState.serverNow
  );

  const isRankRevealed = (rank: number): boolean => {
    const flipOrderIndex = 5 - rank;
    const thresholdMs = (flipOrderIndex + 1) * 5000;
    return elapsedMs >= thresholdMs;
  };

  return (
    <div className="space-y-4">
      {actionError && (
        <p className="rounded-lg border border-rose-800/70 bg-rose-950/50 px-3 py-2 text-xs text-rose-300">
          {actionError}
        </p>
      )}

      {gameState.phase === 'TRANSITION' && gameState.transition && (
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/90 px-5 py-12 text-center space-y-3">
          <span className="inline-block rounded-full border border-rose-500/30 bg-rose-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest text-rose-300">
            {gameState.transition.eyebrow}
          </span>
          <h3 className="text-2xl font-black text-white">
            {gameState.transition.headline}
          </h3>
          <p className="text-sm text-slate-300">{gameState.transition.subtitle}</p>
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-[width] duration-75 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {gameState.phase === 'RANKING' && (
        <div className="space-y-3">
          <h3 className="text-center text-xl font-black text-white">
            Rank Your Scenarios
          </h3>
          {gameState.hasSubmitted ? (
            <div className="rounded-xl border border-emerald-700/50 bg-emerald-950/30 p-5 text-center space-y-2">
              <p className="font-bold text-emerald-400">Ranking locked in!</p>
              <p className="text-xs text-slate-400">Waiting for other players...</p>
            </div>
          ) : (
            <RankEditor
              key={`${gameState.round}-RANKING`}
              items={gameState.scenarios}
              rankLabels={gameState.rankLabels}
              submitLabel="Lock In Ranking"
              onChange={(ranking) => onAction({ type: 'SAVE_DRAFT_RANKING', ranking })}
              onSubmit={(ranking) => onAction({ type: 'SUBMIT_RANKING', ranking })}
            />
          )}
        </div>
      )}

      {gameState.phase === 'PREDICT' && gameState.targetPlayer && (
        <div className="space-y-3">
          <h3 className="text-center text-xl font-black text-white">
            {gameState.isTargetPlayer
              ? 'Your Turn in the Hot Seat!'
              : `Predict ${gameState.targetPlayer.nickname}’s Ranking`}
          </h3>

          {gameState.isTargetPlayer ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-6 text-center space-y-2">
              <p className="font-semibold text-amber-300">
                Everyone is predicting your ranking!
              </p>
              <p className="text-xs text-slate-400">
                Sit tight—the reveal is up next.
              </p>
            </div>
          ) : gameState.hasSubmitted ? (
            <div className="rounded-xl border border-emerald-700/50 bg-emerald-950/30 p-5 text-center space-y-2">
              <p className="font-bold text-emerald-400">Prediction locked in!</p>
              <p className="text-xs text-slate-400">Waiting for other players...</p>
            </div>
          ) : (
            <RankEditor
              key={`${gameState.round}-PREDICT-${gameState.turnIndex}`}
              items={gameState.scenarios}
              rankLabels={gameState.rankLabels}
              submitLabel="Lock In Prediction"
              onChange={(ranking) => onAction({ type: 'SAVE_DRAFT_PREDICTION', ranking })}
              onSubmit={(ranking) => onAction({ type: 'SUBMIT_PREDICTION', ranking })}
            />
          )}
        </div>
      )}

      {gameState.phase === 'REVEAL' && gameState.targetPlayer && (
        <div className="space-y-3">
          <h3 className="text-lg font-extrabold text-white">
            {gameState.isTargetPlayer
              ? 'Your Ranking Reveal'
              : `Your Prediction for ${gameState.targetPlayer.nickname}`}
          </h3>

          {gameState.isTargetPlayer ? (
            <div className="space-y-2">
              {(gameState.targetRevealCards ?? []).map((card) => {
                const revealed = isRankRevealed(card.rank);
                return (
                  <div
                    key={card.rank}
                    className={`rounded-xl border p-3 transition-all duration-300 ${
                      revealed
                        ? 'border-cyan-500/60 bg-slate-950'
                        : 'border-slate-800 bg-slate-950/50 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          #{card.rank} · {gameState.rankLabels[card.rank - 1]}
                        </p>
                        <p className="text-sm font-semibold text-white">{card.text}</p>
                      </div>
                      {revealed && (
                        <span className="shrink-0 rounded-lg bg-cyan-500/20 px-2.5 py-1 text-xs font-bold text-cyan-300">
                          {card.groupAccuracyPct}%
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {(gameState.myRevealCards ?? []).map((card) => {
                const revealed = isRankRevealed(card.rank);
                const borderClass = !revealed
                  ? 'border-slate-700 bg-slate-950/80'
                  : card.isCorrect
                  ? 'border-2 border-emerald-400 bg-emerald-950/35'
                  : 'border-2 border-rose-500 bg-rose-950/30';

                return (
                  <div
                    key={card.rank}
                    className={`relative rounded-xl p-3 transition-all duration-300 ${borderClass}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          #{card.rank} · {gameState.rankLabels[card.rank - 1]}
                        </p>
                        <p className="text-sm font-semibold text-white">
                          {card.predictedText}
                        </p>
                        {revealed && !card.isCorrect && (
                          <p className="mt-1 text-xs text-rose-300/90">
                            Actual: {card.actualText}
                          </p>
                        )}
                      </div>

                      {revealed && card.isCorrect && (
                        <span className="shrink-0 rounded-full bg-emerald-500 px-2.5 py-0.5 text-xs font-black text-slate-950">
                          +1
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {gameState.phase === 'TURN_STATS' && gameState.turnStats && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 text-center space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Turn Recap
          </p>
          {gameState.isTargetPlayer ? (
            <>
              <p className="text-2xl font-black text-white">
                {gameState.turnStats.overallAccuracyPct}% Group Accuracy
              </p>
              <p className="text-xs text-slate-400">
                Overall, that’s how well the room knew your ranking.
              </p>
            </>
          ) : (
            <>
              <p className="text-2xl font-black text-emerald-400">
                +{gameState.myTurnPoints ?? 0} pts
              </p>
              <p className="text-xs text-slate-400">
                Group accuracy: {gameState.turnStats.overallAccuracyPct}%
              </p>
            </>
          )}
        </div>
      )}

      {(gameState.phase === 'SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') && (
        <div className="space-y-2">
          <h3 className="text-base font-bold text-white">
            {gameState.phase === 'FINAL_RESULTS' ? 'Final Leaderboard' : 'Round Standings'}
          </h3>
          {(gameState.scoreboard ?? []).map((entry, idx) => (
            <div
              key={entry.playerId}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-sm"
            >
              <span className="text-slate-200">
                #{idx + 1} {entry.nickname}
              </span>
              <span className="font-mono font-bold text-emerald-400">
                {entry.score} pts
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
