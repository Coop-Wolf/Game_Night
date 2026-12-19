import { useState, type FormEvent } from 'react';
import type { QuiplashAction, QuiplashPlayerState } from '@game-night/shared';
import { useSyncedTimers } from '../../hooks/useSyncedTimers';

interface PlayerScreenProps {
  gameState: QuiplashPlayerState;
  onAction: (action: QuiplashAction) => void;
  actionError: string | null;
}

export function QuiplashPlayerScreen({
  gameState,
  onAction,
  actionError,
}: PlayerScreenProps) {
  const { secondsLeft, progressPct } = useSyncedTimers(
    gameState.phaseEndsAt,
    gameState.phaseDurationMs,
    gameState.serverNow
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const pendingPrompt = gameState.assignedPrompts?.find((p) => !p.submitted);

  const handleSubmitAnswer = (e: FormEvent) => {
    e.preventDefault();
    if (!pendingPrompt) return;
    const text = (drafts[pendingPrompt.promptId] ?? '').trim();
    if (!text) return;
    onAction({
      type: 'SUBMIT_ANSWER',
      promptId: pendingPrompt.promptId,
      text,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
        <span>
          Round {gameState.round}/{gameState.totalRounds}
        </span>
        <span>Score: {gameState.myScore}</span>
        {secondsLeft !== null && gameState.phase !== 'TRANSITION' && (
          <span className="font-mono text-sm font-bold text-amber-400">{secondsLeft}s</span>
        )}
      </div>

      {actionError && (
        <p className="rounded-lg border border-rose-800/70 bg-rose-950/50 px-3 py-2 text-xs text-rose-300">
          {actionError}
        </p>
      )}

      {gameState.phase === 'TRANSITION' && gameState.transition && (
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/90 px-5 py-12 text-center space-y-3">
          <span className="inline-block rounded-full border border-indigo-500/30 bg-indigo-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest text-indigo-300">
            {gameState.transition.eyebrow}
          </span>
          <h3 className="text-2xl font-black text-white">
            {gameState.transition.headline}
          </h3>
          <p className="text-sm text-slate-300">{gameState.transition.subtitle}</p>
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-amber-400 to-emerald-400 transition-[width] duration-75 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {gameState.phase === 'PROMPT_WRITING' && (
        <>
          {pendingPrompt ? (
            <form onSubmit={handleSubmitAnswer} className="space-y-4">
              <p className="text-lg font-bold text-white">{pendingPrompt.prompt}</p>
              <input
                type="text"
                maxLength={80}
                value={drafts[pendingPrompt.promptId] ?? ''}
                onChange={(e) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [pendingPrompt.promptId]: e.target.value,
                  }))
                }
                placeholder="Type something funny..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!(drafts[pendingPrompt.promptId] ?? '').trim()}
                className="w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-500 disabled:opacity-40"
              >
                Submit Answer
              </button>
            </form>
          ) : (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">All prompts submitted!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other players...</p>
            </div>
          )}
        </>
      )}

      {gameState.phase === 'VOTING' && gameState.votingMatchup && (
        <div className="space-y-4">
          <p className="text-base font-bold text-white">{gameState.votingMatchup.prompt}</p>

          {!gameState.votingMatchup.canVote ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-indigo-300">Your prompt is up for a vote!</p>
              <p className="text-sm text-slate-400 mt-1">Sit tight while others decide.</p>
            </div>
          ) : gameState.votingMatchup.hasVoted ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Vote locked in!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other voters...</p>
            </div>
          ) : (
            <div className="space-y-3">
              {gameState.votingMatchup.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onAction({
                      type: 'CAST_VOTE',
                      matchupId: gameState.votingMatchup!.matchupId,
                      answerId: opt.id,
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-4 text-left text-base font-semibold text-white transition hover:border-indigo-500 hover:bg-slate-800"
                >
                  {opt.text}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {gameState.phase === 'MATCHUP_REVEAL' && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
          <p className="font-semibold text-white">Look at the TV!</p>
          <p className="text-sm text-slate-400 mt-1">Results are being revealed.</p>
        </div>
      )}

      {(gameState.phase === 'ROUND_SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center space-y-2">
          <p className="text-lg font-bold text-white">
            {gameState.phase === 'FINAL_RESULTS' ? 'Game Over!' : 'Round Complete'}
          </p>
          <p className="text-sm text-indigo-300">Your Score: {gameState.myScore} pts</p>
        </div>
      )}
    </div>
  );
}
