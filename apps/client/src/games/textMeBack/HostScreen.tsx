import { useEffect, useState } from 'react';
import type { TextMeBackHostState } from '@game-night/shared';
import { soundEngine } from '../../audio/soundEngine';
import { PlayerBadge } from '../../components/PlayerBadge';
import { useIsGamePaused } from '../../context/GamePauseContext';
import { useSyncedTimers } from '../../hooks/useSyncedTimers';

interface HostScreenProps {
  gameState: TextMeBackHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
}

export function TextMeBackHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const paused = useIsGamePaused();
  const { secondsLeft, progressPct } = useSyncedTimers(
    gameState.phaseEndsAt,
    gameState.phaseDurationMs,
    gameState.serverNow
  );

  const [revealedCount, setRevealedCount] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  const reveal = gameState.revealMatchup;

  useEffect(() => {
    if (gameState.phase !== 'MATCHUP_REVEAL' || !reveal) {
      setRevealedCount(0);
      setIsExiting(false);
      return;
    }

    const maxVotes = Math.max(reveal.votesA, reveal.votesB);
    setRevealedCount(0);
    setIsExiting(false);

    if (paused) return;

    const timers: number[] = [];
    for (let step = 1; step <= maxVotes; step++) {
      timers.push(
        window.setTimeout(() => {
          setRevealedCount(step);
          soundEngine.playSfx('tick');
        }, step * 500)
      );
    }

    const exitDelay = reveal.tapbackDurationMs + 3000;
    timers.push(
      window.setTimeout(() => {
        setIsExiting(true);
        soundEngine.playSfx('reveal');
      }, exitDelay)
    );

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [gameState.phase, reveal?.matchupId, paused]);

  const showChatHeader =
    gameState.phase === 'WRITING' ||
    gameState.phase === 'VOTING' ||
    gameState.phase === 'MATCHUP_REVEAL' ||
    gameState.phase === 'ROUND_WINNER';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-sky-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-300">
            Text Me Back
          </span>
          <span className="text-sm text-slate-300">
            Round {gameState.round} of {gameState.totalRounds}
          </span>
          {(gameState.phase === 'VOTING' || gameState.phase === 'MATCHUP_REVEAL') && (
            <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-0.5 text-xs font-semibold text-slate-300">
              Matchup #{gameState.matchupIndex}
              {gameState.remainingChallengers > 0
                ? ` · ${gameState.remainingChallengers} waiting`
                : ' · Final'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          {secondsLeft !== null &&
            gameState.phase !== 'TRANSITION' &&
            gameState.phase !== 'MATCHUP_REVEAL' && (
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
            <span className="inline-block rounded-full border border-sky-500/30 bg-sky-500/15 px-4 py-1 text-xs font-bold uppercase tracking-widest text-sky-300">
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
              className="h-full bg-gradient-to-r from-sky-500 via-indigo-400 to-emerald-400 transition-[width] duration-75 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </section>
      )}

      {showChatHeader && (
        <section className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/90 shadow-2xl">
          {/* iMessage Contact Header */}
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-slate-600 to-slate-700 text-sm font-black text-white shadow">
                {getInitials(gameState.contactName)}
              </div>
              <div>
                <p className="text-lg font-bold text-white leading-tight">
                  {gameState.contactName}
                </p>
                <p className="text-xs text-slate-400">iMessage · Today</p>
              </div>
            </div>

            {gameState.phase === 'WRITING' && (
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-4 py-1.5 font-mono text-sm font-bold text-sky-300">
                {gameState.submittedCount} / {gameState.totalPlayers} replied
              </span>
            )}
            {gameState.phase === 'VOTING' && gameState.currentMatchup && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 font-mono text-sm font-bold text-amber-300">
                {gameState.currentMatchup.votesCast} / {gameState.currentMatchup.eligibleVoters}{' '}
                voted
              </span>
            )}
          </div>

          {/* Chat Thread */}
          <div className="space-y-6 p-6 md:p-8">
            {/* Incoming Gray Bubble */}
            <div className="flex justify-start">
              <div className="max-w-2xl rounded-3xl rounded-bl-md bg-slate-700/90 px-6 py-4 text-xl md:text-2xl font-semibold text-white shadow-md">
                {gameState.promptText}
              </div>
            </div>

            {/* WRITING */}
            {gameState.phase === 'WRITING' && (
              <div className="flex justify-end">
                <div className="inline-flex items-center gap-2 rounded-3xl rounded-br-md border border-sky-500/30 bg-sky-500/15 px-5 py-3 text-sm font-semibold text-sky-200">
                  <span className="inline-flex gap-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-sky-400 [animation-delay:0ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-sky-400 [animation-delay:150ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-sky-400 [animation-delay:300ms]" />
                  </span>
                  <span>Players are typing their replies on their phones...</span>
                </div>
              </div>
            )}

            {/* VOTING */}
            {gameState.phase === 'VOTING' && gameState.currentMatchup && (
              <div className="space-y-4 pt-2">
                <p className="text-center text-xs font-bold uppercase tracking-widest text-slate-400">
                  Vote on your phone for the better reply
                </p>
                <div className="flex flex-col items-end gap-4">
                  <div className="w-full max-w-2xl rounded-3xl rounded-br-md bg-[#007AFF] px-6 py-4 text-xl md:text-2xl font-semibold text-white shadow-lg">
                    {gameState.currentMatchup.replyA.text}
                  </div>
                  <div className="w-full max-w-2xl rounded-3xl rounded-br-md bg-[#007AFF] px-6 py-4 text-xl md:text-2xl font-semibold text-white shadow-lg">
                    {gameState.currentMatchup.replyB.text}
                  </div>
                </div>
              </div>
            )}

            {/* MATCHUP REVEAL */}
            {gameState.phase === 'MATCHUP_REVEAL' && reveal && (
              <div className="space-y-5 pt-2">
                {reveal.isTie && (
                  <div className="text-center">
                    <span className="inline-block rounded-full border border-amber-500/40 bg-amber-500/15 px-4 py-1 text-xs font-bold uppercase tracking-widest text-amber-300">
                      Tiebreaker!{' '}
                      {reveal.reQueuedLoser
                        ? 'Runner-up gets another shot at the end'
                        : 'Coin flip decides the round!'}
                    </span>
                  </div>
                )}

                <div className="flex flex-col items-end gap-5">
                  {[
                    { reply: reveal.replyA, votes: reveal.votesA },
                    { reply: reveal.replyB, votes: reveal.votesB },
                  ].map(({ reply, votes }) => {
                    const shownThumbs = Math.min(votes, revealedCount);
                    const isWinner = reply.id === reveal.winnerId;
                    const shouldExit = isExiting && !isWinner;

                    return (
                      <div
                        key={reply.id}
                        className={`relative w-full max-w-2xl transition-all duration-700 ${
                          shouldExit
                            ? 'translate-y-6 scale-75 -rotate-3 opacity-0'
                            : 'translate-y-0 scale-100 opacity-100'
                        }`}
                      >
                        <div
                          className={`rounded-3xl rounded-br-md bg-[#007AFF] px-6 py-4 text-xl md:text-2xl font-semibold text-white shadow-lg transition-all ${
                            isExiting && isWinner
                              ? 'ring-4 ring-emerald-400 shadow-emerald-500/25'
                              : ''
                          }`}
                        >
                          {reply.text}
                        </div>

                        {shownThumbs > 0 && (
                          <div className="absolute -top-3 right-3 flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 shadow-lg">
                            <span className="text-sm tracking-tight">
                              {'👍'.repeat(Math.min(shownThumbs, 8))}
                              {shownThumbs > 8 ? ` +${shownThumbs - 8}` : ''}
                            </span>
                            <span className="ml-1 font-mono text-xs font-black text-sky-300">
                              {shownThumbs}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ROUND WINNER */}
            {gameState.phase === 'ROUND_WINNER' && (
              <div className="space-y-4 pt-2">
                {gameState.roundWinner ? (
                  <div className="flex flex-col items-end gap-3">
                    <div className="w-full max-w-2xl rounded-3xl rounded-br-md bg-[#007AFF] px-6 py-5 text-xl md:text-2xl font-bold text-white ring-4 ring-amber-400 shadow-xl">
                      {gameState.roundWinner.text}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                        Round Champion:
                      </span>
                      <PlayerBadge
                        playerId={gameState.roundWinner.authorId}
                        name={gameState.roundWinner.authorName}
                        size="md"
                      />
                      <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-sm font-black text-emerald-300">
                        +{gameState.roundWinner.roundPoints} pts
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-slate-400">
                    Nobody replied in time this round!
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {gameState.phase === 'ROUND_SCOREBOARD' && gameState.scoreboard && (
        <section className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-5">
          <h2 className="text-2xl font-extrabold text-white text-center">
            Scoreboard after Round {gameState.round}
          </h2>
          <div className="space-y-2.5">
            {gameState.scoreboard.map((entry, idx) => (
              <div
                key={entry.playerId}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 font-mono text-sm font-bold text-slate-500">
                    #{idx + 1}
                  </span>
                  <PlayerBadge
                    playerId={entry.playerId}
                    name={entry.nickname}
                    size="sm"
                  />
                </div>
                <span className="font-mono text-lg font-black text-amber-400">
                  {entry.score}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
