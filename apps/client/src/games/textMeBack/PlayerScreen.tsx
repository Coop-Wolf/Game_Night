import { useState, type FormEvent } from 'react';
import type { TextMeBackAction, TextMeBackPlayerState } from '@game-night/shared';
import { useSyncedTimers } from '../../hooks/useSyncedTimers';

interface PlayerScreenProps {
  gameState: TextMeBackPlayerState;
  onAction: (action: TextMeBackAction) => void;
  actionError: string | null;
}

export function TextMeBackPlayerScreen({
  gameState,
  onAction,
  actionError,
}: PlayerScreenProps) {
  const { progressPct } = useSyncedTimers(
    gameState.phaseEndsAt,
    gameState.phaseDurationMs,
    gameState.serverNow
  );
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAction({ type: 'SUBMIT_REPLY', text: trimmed });
    setDraft('');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
        <span>
          Round {gameState.round}/{gameState.totalRounds}
        </span>
        <span>Score: {gameState.myScore}</span>
      </div>

      {actionError && (
        <p className="rounded-lg border border-rose-800/70 bg-rose-950/50 px-3 py-2 text-xs text-rose-300">
          {actionError}
        </p>
      )}

      {gameState.phase === 'TRANSITION' && gameState.transition && (
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/90 px-5 py-12 text-center space-y-3">
          <span className="inline-block rounded-full border border-sky-500/30 bg-sky-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest text-sky-300">
            {gameState.transition.eyebrow}
          </span>
          <h3 className="text-2xl font-black text-white">
            {gameState.transition.headline}
          </h3>
          <p className="text-sm text-slate-300">{gameState.transition.subtitle}</p>
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-sky-500 via-indigo-400 to-emerald-400 transition-[width] duration-75 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {gameState.phase === 'WRITING' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {gameState.contactName}
            </p>
            <div className="rounded-2xl rounded-bl-sm bg-slate-700/90 px-4 py-3 text-sm font-medium text-white">
              {gameState.promptText}
            </div>
          </div>

          {gameState.hasSubmitted ? (
            <div className="rounded-2xl border border-emerald-700/50 bg-emerald-950/30 p-4 text-center space-y-2">
              <p className="text-sm font-bold text-emerald-300">Delivered ✓</p>
              {gameState.submittedText && (
                <p className="rounded-2xl rounded-br-sm bg-[#007AFF] px-4 py-2.5 text-sm font-medium text-white">
                  {gameState.submittedText}
                </p>
              )}
              <p className="text-xs text-slate-400">
                Waiting for everyone else to text back...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <textarea
                rows={3}
                maxLength={140}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="iMessage..."
                className="w-full resize-none rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-white placeholder:text-slate-600 focus:border-[#007AFF] focus:outline-none"
              />
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{draft.length}/140</span>
              </div>
              <button
                type="submit"
                disabled={!draft.trim()}
                className="w-full rounded-xl bg-[#007AFF] px-4 py-3 text-sm font-bold text-white transition hover:bg-sky-500 disabled:opacity-40"
              >
                Send ↑
              </button>
            </form>
          )}
        </div>
      )}

      {gameState.phase === 'VOTING' && gameState.votingMatchup && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-3 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {gameState.contactName}
            </p>
            <p className="text-sm text-slate-200">{gameState.promptText}</p>
          </div>

          {!gameState.votingMatchup.canVote ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6 text-center space-y-2">
              <p className="text-base font-bold text-white">
                Your reply is in this matchup!
              </p>
              <p className="text-xs text-slate-400">
                Sit tight and watch the TV while everyone votes.
              </p>
            </div>
          ) : gameState.votingMatchup.hasVoted ? (
            <div className="rounded-2xl border border-emerald-700/50 bg-emerald-950/30 p-5 text-center space-y-1">
              <p className="text-sm font-bold text-emerald-300">Vote recorded! 👍</p>
              <p className="text-xs text-slate-400">
                Waiting for the rest of the room...
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-400">
                Tap your favorite reply
              </p>
              {[gameState.votingMatchup.replyA, gameState.votingMatchup.replyB].map(
                (opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onAction({
                        type: 'CAST_VOTE',
                        matchupId: gameState.votingMatchup!.matchupId,
                        replyId: opt.id,
                      })
                    }
                    className="w-full rounded-2xl rounded-br-sm bg-[#007AFF] px-4 py-3.5 text-left text-sm font-semibold text-white shadow transition hover:bg-sky-500 active:scale-[0.99]"
                  >
                    {opt.text}
                  </button>
                )
              )}
            </div>
          )}
        </div>
      )}

      {gameState.phase === 'MATCHUP_REVEAL' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6 text-center">
          <p className="text-sm text-slate-300">
            Eyes on the TV for the 👍 vote reveal!
          </p>
        </div>
      )}

      {gameState.phase === 'ROUND_WINNER' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 text-center space-y-2">
          {gameState.roundWinner ? (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Round {gameState.round} Winner
              </p>
              <p className="text-lg font-extrabold text-white">
                {gameState.roundWinner.authorName}
              </p>
              <p className="rounded-2xl rounded-br-sm bg-[#007AFF] px-4 py-2.5 text-sm text-white">
                {gameState.roundWinner.text}
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-400">No replies submitted this round.</p>
          )}
        </div>
      )}

      {gameState.phase === 'ROUND_SCOREBOARD' && gameState.scoreboard && (
        <div className="space-y-2">
          <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-400">
            Standings
          </p>
          {gameState.scoreboard.map((entry, idx) => (
            <div
              key={entry.playerId}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-sm"
            >
              <span className="text-slate-200">
                #{idx + 1} {entry.nickname}
              </span>
              <span className="font-mono font-bold text-amber-400">{entry.score}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
