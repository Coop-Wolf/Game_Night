import { useEffect, useMemo, useState } from 'react';
import type { PlayerPublic } from '@game-night/shared';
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

// Door open level: 0 = closed, 1 = crack, 2 = wider peek, 3 = fully open
type DoorOpenLevel = 0 | 1 | 2 | 3;

interface DoorSlotProps {
  place: 1 | 2 | 3;
  player: PlayerPublic | undefined;
  openLevel: DoorOpenLevel;
  knocking: boolean;
}

function DoorSlot({ place, player, openLevel, knocking }: DoorSlotProps) {
  if (!player) return null;

  const colorStyle = PLAYER_COLOR_STYLES[player.color] ?? PLAYER_COLOR_STYLES.indigo;
  const isRevealed = openLevel === 3;

  const placeConfig = {
    1: {
      label: '1st Place',
      medal: '👑',
      frame: 'border-amber-400/70 shadow-[0_0_40px_rgba(251,191,36,0.22)]',
      doorBg: 'from-amber-900 via-amber-950 to-slate-950 border-amber-500/60',
      plaque: 'bg-amber-500/20 border-amber-400/60 text-amber-300',
      glow: 'bg-amber-400/25',
      text: 'text-amber-300',
      ring: 'border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.35)]',
    },
    2: {
      label: '2nd Place',
      medal: '🥈',
      frame: 'border-slate-400/50',
      doorBg: 'from-slate-800 via-slate-900 to-slate-950 border-slate-500/50',
      plaque: 'bg-slate-700/40 border-slate-400/50 text-slate-200',
      glow: 'bg-indigo-400/20',
      text: 'text-slate-200',
      ring: 'border-slate-300/80',
    },
    3: {
      label: '3rd Place',
      medal: '🥉',
      frame: 'border-orange-500/40',
      doorBg: 'from-orange-950 via-slate-900 to-slate-950 border-orange-500/40',
      plaque: 'bg-orange-500/20 border-orange-400/50 text-orange-300',
      glow: 'bg-orange-400/20',
      text: 'text-orange-300',
      ring: 'border-orange-400/80',
    },
  }[place];

  const doorAngle =
    openLevel === 0
      ? 'rotateY(0deg)'
      : openLevel === 1
      ? 'rotateY(-20deg)'
      : openLevel === 2
      ? 'rotateY(-42deg)'
      : 'rotateY(-112deg)';

  return (
    <div className="flex flex-col items-center flex-1 max-w-[240px]">
      <div
        className={`relative w-full h-72 rounded-t-3xl border-2 bg-slate-950 overflow-hidden transition-transform duration-150 ${
          placeConfig.frame
        } ${knocking ? 'scale-[1.03] -translate-y-1' : ''}`}
        style={{ perspective: '900px' }}
      >
        {/* Interior behind the door */}
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
          {/* Glowing light peeking out when door cracks */}
          {openLevel > 0 && !isRevealed && (
            <div
              className={`absolute inset-0 ${placeConfig.glow} animate-pulse pointer-events-none`}
            />
          )}

          {isRevealed ? (
            <div className="flex flex-col items-center animate-fadeIn">
              <span className="text-3xl mb-1">{placeConfig.medal}</span>
              <div
                className={`flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 p-0.5 ${colorStyle.bg} ${placeConfig.ring}`}
              >
                <AvatarIcon avatar={player.avatar} alt={player.nickname} />
              </div>
              <p className="mt-3 text-xl font-black text-white tracking-tight">
                {player.nickname}
              </p>
              <p className={`font-mono text-base font-extrabold ${placeConfig.text}`}>
                {player.score} pts
              </p>
            </div>
          ) : (
            <div className="text-xs font-bold uppercase tracking-widest text-slate-600">
              {openLevel > 0 ? '...' : ''}
            </div>
          )}
        </div>

        {/* Swinging door panel */}
        <div
          className={`absolute inset-0 rounded-t-[22px] border-2 bg-gradient-to-b ${placeConfig.doorBg} flex flex-col items-center justify-center gap-3 transition-transform duration-500 ease-out shadow-2xl`}
          style={{
            transformOrigin: 'left center',
            transform: doorAngle,
            backfaceVisibility: 'hidden',
          }}
        >
          <div
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-black uppercase tracking-widest ${placeConfig.plaque}`}
          >
            {placeConfig.label}
          </div>
          <span className="text-4xl font-black text-white/20">#{place}</span>

          {/* Brass doorknob */}
          <span className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.6)]" />
        </div>
      </div>

      {/* Stage threshold */}
      <div className="h-3 w-[106%] rounded-b-lg bg-slate-800 border-x border-b border-slate-700" />
    </div>
  );
}

export function ThreeDoorsFinisher({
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

  const hasThird = sorted.length >= 3;

  const [door3, setDoor3] = useState<DoorOpenLevel>(0);
  const [door2, setDoor2] = useState<DoorOpenLevel>(0);
  const [door1, setDoor1] = useState<DoorOpenLevel>(0);
  const [knockingPlace, setKnockingPlace] = useState<1 | 2 | 3 | null>(null);

  useEffect(() => {
    setDoor3(0);
    setDoor2(0);
    setDoor1(0);
    setKnockingPlace(null);

    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    if (hasThird) {
      // 3rd place: 3s knock -> 5s open
      at(3000, () => {
        setKnockingPlace(3);
        soundEngine.playSfx('knock');
      });
      at(3750, () => setKnockingPlace(null));
      at(5000, () => {
        setDoor3(3);
        soundEngine.playSfx('doorOpen');
      });

      // 2nd place: 8s knock -> 10s open
      at(8000, () => {
        setKnockingPlace(2);
        soundEngine.playSfx('knock');
      });
      at(8750, () => setKnockingPlace(null));
      at(10000, () => {
        setDoor2(3);
        soundEngine.playSfx('doorOpen');
      });

      // 1st place: 15s Knock #1 -> 17s Knock #2 -> 19s Tease #1 -> 21.5s Tease #2 -> 23.5s Full Open
      at(15000, () => {
        setKnockingPlace(1);
        soundEngine.playSfx('knock');
      });
      at(15750, () => setKnockingPlace(null));
      at(17000, () => {
        setKnockingPlace(1);
        soundEngine.playSfx('knock');
      });
      at(17750, () => setKnockingPlace(null));

      at(19000, () => {
        setDoor1(1);
        soundEngine.playSfx('doorOpen');
      });
      at(21500, () => {
        setDoor1(2);
        soundEngine.playSfx('doorOpen');
      });
      at(23500, () => {
        setDoor1(3);
        soundEngine.playSfx('winner');
      });
    } else {
      // 2-player game: 2nd place -> 1st place
      at(3000, () => {
        setKnockingPlace(2);
        soundEngine.playSfx('knock');
      });
      at(3750, () => setKnockingPlace(null));
      at(5000, () => {
        setDoor2(3);
        soundEngine.playSfx('doorOpen');
      });

      at(10000, () => {
        setKnockingPlace(1);
        soundEngine.playSfx('knock');
      });
      at(10750, () => setKnockingPlace(null));
      at(12000, () => {
        setKnockingPlace(1);
        soundEngine.playSfx('knock');
      });
      at(12750, () => setKnockingPlace(null));

      at(14000, () => {
        setDoor1(1);
        soundEngine.playSfx('doorOpen');
      });
      at(16500, () => {
        setDoor1(2);
        soundEngine.playSfx('doorOpen');
      });
      at(18500, () => {
        setDoor1(3);
        soundEngine.playSfx('winner');
      });
    }

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [hasThird]);

  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];
  const rest = sorted.slice(3);
  const isFirstRevealed = door1 === 3;

  const handleSkip = () => {
    setKnockingPlace(null);
    if (hasThird) setDoor3(3);
    setDoor2(3);
    setDoor1(3);
    soundEngine.playSfx('winner');
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/95 p-8 md:p-10 shadow-2xl space-y-8">
      {/* Winner spotlight once 1st place door swings open */}
      {isFirstRevealed && (
        <>
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(251,191,36,0.24) 0%, rgba(251,191,36,0.06) 45%, rgba(2,6,23,0) 72%)',
            }}
          />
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
        </>
      )}

      <div className="relative z-10 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
            {gameName}
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-white">
            {isFirstRevealed ? 'Meet Your Winners!' : 'Who’s Behind the Doors?'}
          </h2>
        </div>

        {!isFirstRevealed ? (
          <button
            type="button"
            onClick={handleSkip}
            className="rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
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

      {/* Three doors: 2nd (left), 1st (center), 3rd (right) */}
      <div className="relative z-10 flex items-end justify-center gap-4 md:gap-6 pt-4">
        <DoorSlot
          place={2}
          player={second}
          openLevel={door2}
          knocking={knockingPlace === 2}
        />
        <DoorSlot
          place={1}
          player={first}
          openLevel={door1}
          knocking={knockingPlace === 1}
        />
        {hasThird && (
          <DoorSlot
            place={3}
            player={third}
            openLevel={door3}
            knocking={knockingPlace === 3}
          />
        )}
      </div>

      {isFirstRevealed && rest.length > 0 && (
        <div className="relative z-10 border-t border-slate-800/80 pt-5">
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 max-w-3xl mx-auto">
            {rest.map((player, idx) => (
              <div
                key={player.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2 text-slate-200 font-semibold">
                  <span className="font-mono text-xs text-slate-500">#{idx + 4}</span>
                  <AvatarIcon avatar={player.avatar} alt={player.nickname} className="h-6 w-6" />
                  <span>{player.nickname}</span>
                </span>
                <span className="font-mono font-bold text-slate-300">
                  {player.score} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
