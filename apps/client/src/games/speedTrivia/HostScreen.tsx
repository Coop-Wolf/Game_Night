import type { SpeedTriviaHostState } from '@game-night/shared';
import { PlayerBadge } from '../../components/PlayerBadge';
import { useCountdown } from '../../hooks/useCountdown';

interface HostScreenProps {
  gameState: SpeedTriviaHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

export function SpeedTriviaHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-amber-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
            Speed Trivia
          </span>
          <span className="text-sm text-slate-300">
            Round {gameState.round} of {gameState.totalRounds}
          </span>
          {gameState.category && (
            <span className="rounded-full bg-slate-800 px-3 py-0.5 text-xs text-slate-300">
              {gameState.category}
            </span>
          )}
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

      {gameState.phase === 'CATEGORY_SELECT' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-6">
          <p className="text-xs uppercase tracking-widest text-amber-400">Leader Picks</p>
          <h2 className="text-3xl font-extrabold text-white">
            {gameState.leaderName ?? 'The Leader'} is choosing the next category!
          </h2>
          {gameState.categoryChoices && (
            <div className="grid gap-3 md:grid-cols-2 max-w-2xl mx-auto">
              {gameState.categoryChoices.map((cat) => (
                <div
                  key={cat}
                  className="rounded-xl border border-slate-700 bg-slate-950/80 px-5 py-4 text-lg font-bold text-slate-200"
                >
                  {cat}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {gameState.phase === 'QUESTION' && gameState.options && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Answer fast for bonus points!</span>
            <span>
              Answered: {gameState.submittedCount} / {gameState.totalExpected}
            </span>
          </div>

          <h2 className="text-center text-3xl font-extrabold text-white max-w-3xl mx-auto">
            {gameState.question}
          </h2>

          {gameState.imageUrl && (
            <div className="mx-auto flex h-48 w-48 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950 p-4 shadow-inner">
              <img
                src={gameState.imageUrl}
                alt="Mystery logo"
                className="h-full w-full object-contain select-none"
                draggable={false}
              />
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {gameState.options.map((opt, idx) => (
              <div
                key={opt.id}
                className="rounded-xl border border-slate-700 bg-slate-950/80 px-5 py-4 flex items-center gap-3"
              >
                <span className="font-mono text-sm font-bold text-amber-400">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="text-xl font-bold text-white">{opt.text}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {gameState.phase === 'ANSWER_REVEAL' && gameState.reveal && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <h2 className="text-center text-2xl font-bold text-slate-300">{gameState.question}</h2>

          {gameState.imageUrl && (
            <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950 p-3">
              <img
                src={gameState.imageUrl}
                alt="Mystery logo"
                className="h-full w-full object-contain select-none"
                draggable={false}
              />
            </div>
          )}

          {gameState.reveal.fastestCorrectName && (
            <p className="text-center text-sm font-semibold text-amber-400">
              Fastest correct: {gameState.reveal.fastestCorrectName}
            </p>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {gameState.reveal.breakdown.map((opt) => (
              <div
                key={opt.optionId}
                className={`rounded-xl border p-5 space-y-2 ${
                  opt.isCorrect
                    ? 'border-emerald-500 bg-emerald-950/40'
                    : 'border-slate-700 bg-slate-950/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${
                      opt.isCorrect ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {opt.isCorrect ? 'CORRECT ANSWER' : 'WRONG'}
                  </span>
                </div>
                <p className="text-xl font-bold text-white">{opt.text}</p>
                <p className="text-xs text-slate-400">
                  {opt.pickerNames.length > 0
                    ? `Picked by: ${opt.pickerNames.join(', ')}`
                    : 'No one picked this'}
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
                  <span className="font-mono text-xl font-black text-amber-400">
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
