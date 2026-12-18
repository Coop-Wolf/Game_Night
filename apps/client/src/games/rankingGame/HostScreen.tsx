import type { RankingGameHostState } from '@game-night/shared';
import { useSyncedTimers } from '../../hooks/useSyncedTimers';

interface HostScreenProps {
  gameState: RankingGameHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

export function RankingGameHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const { secondsLeft, elapsedMs, progressPct } = useSyncedTimers(
    gameState.phaseEndsAt,
    gameState.phaseDurationMs,
    gameState.serverNow
  );

  // Flip rank 5 -> rank 1, 5 seconds apart (5s, 10s, 15s, 20s, 25s)
  const isRankRevealed = (rank: number): boolean => {
    const flipOrderIndex = 5 - rank; // rank 5 -> 0 (5s), rank 4 -> 1 (10s), ..., rank 1 -> 4 (25s)
    const thresholdMs = (flipOrderIndex + 1) * 5000;
    return elapsedMs >= thresholdMs;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-rose-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-300">
            {gameState.gameTitle}
          </span>
          <span className="text-sm text-slate-300">
            Round {gameState.round} of {gameState.totalRounds}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {secondsLeft !== null && gameState.phase !== 'TRANSITION' && (
            <span className="font-mono text-2xl font-black text-amber-400">
              {secondsLeft}s
            </span>
          )}
          {gameState.phase !== 'FINAL_RESULTS' ? (
            <button
              type="button"
              onClick={onNextPhase}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              Skip / Next
            </button>
          ) : (
            <button
              type="button"
              onClick={onReturnToLobby}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Back to Lobby
            </button>
          )}
        </div>
      </div>

      {gameState.phase === 'TRANSITION' && gameState.transition && (
        <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 px-8 py-16 text-center">
          <div className="mx-auto max-w-2xl space-y-4">
            <span className="inline-block rounded-full border border-rose-500/30 bg-rose-500/15 px-4 py-1 text-xs font-bold uppercase tracking-widest text-rose-300">
              {gameState.transition.eyebrow}
            </span>
            <h2 className="text-4xl md:text-5xl font-black tracking-tight text-white">
              {gameState.transition.headline}
            </h2>
            <p className="text-lg md:text-xl text-slate-300">
              {gameState.transition.subtitle}
            </p>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-2 bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-[width] duration-75 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </section>
      )}

      {gameState.phase === 'RANKING' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-5">
          <p className="text-xs uppercase tracking-widest text-rose-400">
            Rank on your phone
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white">
            Rank your 5 scenarios from {gameState.rankLabels[0]} (#1) to{' '}
            {gameState.rankLabels[4]} (#5)
          </h2>
          <p className="text-lg text-slate-300">
            Locked in: <span className="font-bold text-white">{gameState.submittedCount}</span> /{' '}
            {gameState.totalExpected}
          </p>
        </section>
      )}

      {gameState.phase === 'PREDICT' && gameState.targetPlayer && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs uppercase tracking-widest text-amber-400">
              Player {gameState.turnIndex + 1} of {gameState.totalTurns}
            </p>
            <h2 className="text-3xl md:text-4xl font-black text-white">
              Predicting {gameState.targetPlayer.nickname}’s Ranking
            </h2>
            <p className="text-sm text-slate-400">
              Predictions locked: {gameState.submittedCount} / {gameState.totalExpected}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-5">
            {(gameState.predictScenarios ?? []).map((text, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-700/80 bg-slate-950/70 p-4 text-center flex items-center justify-center min-h-[110px]"
              >
                <p className="text-sm font-medium text-slate-200">{text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {gameState.phase === 'REVEAL' && gameState.targetPlayer && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="text-center space-y-1">
            <p className="text-xs uppercase tracking-widest text-emerald-400">
              Reveal ({gameState.turnIndex + 1} of {gameState.totalTurns})
            </p>
            <h2 className="text-3xl font-black text-white">
              {gameState.targetPlayer.nickname}’s Actual Ranking
            </h2>
          </div>

          <div className="space-y-3 max-w-3xl mx-auto">
            {(gameState.revealCards ?? []).map((card) => {
              const revealed = isRankRevealed(card.rank);
              return (
                <div
                  key={card.rank}
                  className={`rounded-2xl border px-5 py-4 transition-all duration-500 ${
                    revealed
                      ? 'border-indigo-400/70 bg-slate-950/90 shadow-lg'
                      : 'border-slate-800 bg-slate-950/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 font-black text-lg text-amber-400">
                        #{card.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          {gameState.rankLabels[card.rank - 1]}
                        </p>
                        <p className="text-lg font-bold text-white mt-0.5">
                          {revealed ? card.text : '• • • • •'}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {revealed ? (
                        <div>
                          <p className="text-xl font-black text-cyan-300">
                            {card.groupAccuracyPct}%
                          </p>
                          <p className="text-xs text-slate-400">
                            {card.correctCount}/{card.totalPredictors} right
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs uppercase tracking-wider text-slate-600">
                          Locked
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {gameState.phase === 'TURN_STATS' && gameState.turnStats && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="text-center space-y-1">
            <p className="text-xs uppercase tracking-widest text-cyan-400">Turn Stats</p>
            <h2 className="text-3xl font-black text-white">
              How well did you know {gameState.turnStats.targetPlayer.nickname}?
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-cyan-500/30 bg-cyan-950/20 p-5 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                Group Accuracy
              </p>
              <p className="mt-2 text-4xl font-black text-white">
                {gameState.turnStats.overallAccuracyPct}%
              </p>
            </div>

            {gameState.turnStats.isSinglePredictor && gameState.turnStats.singlePredictor ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 text-center md:col-span-2">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Predictor Score
                </p>
                <p className="mt-2 text-2xl font-black text-white">
                  {gameState.turnStats.singlePredictor.nickname}:{' '}
                  {gameState.turnStats.singlePredictor.points} / 5 pts (
                  {gameState.turnStats.singlePredictor.accuracyPct}%)
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Mind Reader
                  </p>
                  <p className="mt-2 text-xl font-black text-white">
                    {gameState.turnStats.mindReaders.map((p) => p.nickname).join(', ')}
                  </p>
                  <p className="text-sm text-emerald-300 mt-1">
                    {gameState.turnStats.mindReaders[0]?.points ?? 0} / 5 pts
                  </p>
                </div>

                <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-5 text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-rose-300">
                    Completely Clueless
                  </p>
                  <p className="mt-2 text-xl font-black text-white">
                    {gameState.turnStats.completelyClueless.map((p) => p.nickname).join(', ')}
                  </p>
                  <p className="text-sm text-rose-300 mt-1">
                    {gameState.turnStats.completelyClueless[0]?.points ?? 0} / 5 pts
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Best-Predicted Rank
              </p>
              <p className="mt-1 text-base font-semibold text-white">
                {gameState.turnStats.bestPredictedRank.text}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {gameState.turnStats.bestPredictedRank.accuracyPct}% accuracy
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-400">
                Worst-Predicted Rank
              </p>
              <p className="mt-1 text-base font-semibold text-white">
                {gameState.turnStats.worstPredictedRank.text}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {gameState.turnStats.worstPredictedRank.accuracyPct}% accuracy
              </p>
            </div>
          </div>
        </section>
      )}

      {(gameState.phase === 'SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-5">
          <h2 className="text-3xl font-black text-white text-center">
            {gameState.phase === 'FINAL_RESULTS' ? 'Final Leaderboard' : 'Round Standings'}
          </h2>
          <div className="space-y-3 max-w-xl mx-auto">
            {(gameState.scoreboard ?? []).map((entry, idx) => (
              <div
                key={entry.playerId}
                className={`flex items-center justify-between rounded-xl border px-5 py-3.5 ${
                  idx === 0 && gameState.phase === 'FINAL_RESULTS'
                    ? 'border-amber-400/70 bg-amber-500/10'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-lg font-bold text-amber-400">
                    #{idx + 1}
                  </span>
                  <span className="text-lg font-bold text-white">{entry.nickname}</span>
                </div>
                <span className="font-mono text-xl font-black text-emerald-400">
                  {entry.score} pts
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
