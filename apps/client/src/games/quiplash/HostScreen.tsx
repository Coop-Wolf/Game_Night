import type { QuiplashHostState } from '@game-night/shared';
import { PlayerBadge } from '../../components/PlayerBadge';
import { useSyncedTimers } from '../../hooks/useSyncedTimers';

interface HostScreenProps {
  gameState: QuiplashHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

export function QuiplashHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const { secondsLeft, progressPct } = useSyncedTimers(
    gameState.phaseEndsAt,
    gameState.phaseDurationMs,
    gameState.serverNow
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-indigo-600/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-300">
            Quip Clash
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
            <span className="inline-block rounded-full border border-indigo-500/30 bg-indigo-500/15 px-4 py-1 text-xs font-bold uppercase tracking-widest text-indigo-300">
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
              className="h-full bg-gradient-to-r from-indigo-500 via-amber-400 to-emerald-400 transition-[width] duration-75 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </section>
      )}

      {gameState.phase === 'PROMPT_WRITING' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-4">
          <h2 className="text-3xl font-extrabold text-white">Write Your Answers!</h2>
          <p className="text-slate-400">Check your phone and submit funny answers to your prompts.</p>
          <p className="font-mono text-2xl font-bold text-indigo-400">
            {gameState.submittedCount} / {gameState.totalExpected} answers in
          </p>
        </section>
      )}

      {gameState.phase === 'VOTING' && gameState.currentMatchup && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>
              Matchup {gameState.matchupIndex + 1} of {gameState.totalMatchups}
            </span>
            <span>
              Votes: {gameState.submittedCount} / {gameState.totalExpected}
            </span>
          </div>

          <h2 className="text-center text-3xl font-extrabold text-white">
            {gameState.currentMatchup.prompt}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            {gameState.currentMatchup.answers.map((ans, idx) => (
              <div
                key={ans.id}
                className="rounded-2xl border border-slate-700 bg-slate-950/80 p-6 text-center"
              >
                <p className="text-xs uppercase tracking-widest text-slate-500 mb-2">
                  Option {idx + 1}
                </p>
                <p className="text-2xl font-bold text-white">{ans.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {gameState.phase === 'MATCHUP_REVEAL' && gameState.revealMatchup && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <h2 className="text-center text-2xl font-bold text-slate-300">
            {gameState.revealMatchup.prompt}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            {gameState.revealMatchup.answers.map((ans) => (
              <div
                key={ans.id}
                className={`rounded-2xl border p-6 space-y-3 ${
                  ans.isQuiplash
                    ? 'border-amber-500 bg-amber-950/30'
                    : 'border-slate-700 bg-slate-950/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-indigo-300">{ans.authorName}</span>
                  {ans.isQuiplash && (
                    <span className="rounded-full bg-amber-500 px-3 py-0.5 text-xs font-black uppercase text-slate-950">
                      Quip Clash!
                    </span>
                  )}
                </div>

                <p className="text-2xl font-bold text-white">{ans.text}</p>

                <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-sm">
                  <span className="text-slate-400">
                    {ans.votes} {ans.votes === 1 ? 'vote' : 'votes'}
                    {ans.voterNames.length > 0 ? ` (${ans.voterNames.join(', ')})` : ''}
                  </span>
                  <span className="font-bold text-emerald-400">+{ans.pointsEarned} pts</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {(gameState.phase === 'ROUND_SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') &&
        gameState.scoreboard && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
            <h2 className="text-center text-3xl font-extrabold text-white">
              {gameState.phase === 'FINAL_RESULTS' ? 'Final Results' : 'Scoreboard'}
            </h2>
            <ul className="space-y-3 max-w-xl mx-auto">
              {gameState.scoreboard.map((entry, idx) => (
                <li
                  key={entry.playerId}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 px-5 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-lg font-bold text-slate-500">
                      #{idx + 1}
                    </span>
                    <PlayerBadge playerId={entry.playerId} name={entry.nickname} size="md" />
                  </div>
                  <span className="font-mono text-xl font-black text-indigo-400">
                    {entry.score}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
    </div>
  );
}
