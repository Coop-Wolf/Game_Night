import type { WhoSaidThatHostState } from '@game-night/shared';
import { PlayerBadge } from '../../components/PlayerBadge';
import { useCountdown } from '../../hooks/useCountdown';

interface HostScreenProps {
  gameState: WhoSaidThatHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

export function WhoSaidThatHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-violet-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-violet-300">
            Who Said That?
          </span>
          <span className="text-sm text-slate-300">
            Round {gameState.round} of {gameState.totalRounds}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {secondsLeft !== null && (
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

      {gameState.phase === 'ANSWER_PROMPT' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-5">
          <p className="text-xs uppercase tracking-widest text-violet-400">
            Answer on your phone
          </p>
          <h2 className="text-3xl font-extrabold text-white max-w-3xl mx-auto">
            {gameState.prompt}
          </h2>
          <p className="font-mono text-xl font-bold text-violet-400">
            {gameState.submittedCount} / {gameState.totalExpected} answers in
          </p>
        </section>
      )}

      {gameState.phase === 'GUESS_AUTHOR' && gameState.featuredAnswer && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-6">
          <p className="text-sm text-slate-400">{gameState.prompt}</p>
          <div className="mx-auto max-w-2xl rounded-2xl border-2 border-violet-500/60 bg-slate-950 px-8 py-8 shadow-xl">
            <p className="text-xs uppercase tracking-widest text-violet-400 mb-2">
              Who wrote this?
            </p>
            <p className="text-3xl font-black text-white">
              &ldquo;{gameState.featuredAnswer}&rdquo;
            </p>
          </div>
          <p className="font-mono text-lg font-bold text-violet-300">
            {gameState.submittedCount} / {gameState.totalExpected} guesses in
          </p>
        </section>
      )}

      {gameState.phase === 'REVEAL' && gameState.reveal && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-sm text-slate-400">{gameState.reveal.prompt}</p>
            <p className="text-2xl font-extrabold text-white">
              &ldquo;{gameState.reveal.answer}&rdquo;
            </p>
            <p className="text-lg font-bold text-violet-300">
              Written by {gameState.reveal.authorName}
              {gameState.reveal.authorBonus > 0
                ? ` (+${gameState.reveal.authorBonus} pts)`
                : ''}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {gameState.reveal.breakdown.map((entry) => (
              <div
                key={entry.playerId}
                className={`rounded-xl border p-4 space-y-1.5 ${
                  entry.isAuthor
                    ? 'border-violet-400 bg-violet-950/40'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <PlayerBadge playerId={entry.playerId} name={entry.nickname} size="md" />
                  {entry.isAuthor && (
                    <span className="rounded-full bg-violet-500/20 px-2.5 py-0.5 text-xs font-bold text-violet-300">
                      AUTHOR
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  {entry.guesserNames.length > 0
                    ? `Guessed by: ${entry.guesserNames.join(', ')}`
                    : 'No guesses'}
                </p>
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
                  <span className="font-mono text-xl font-black text-violet-400">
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
