import { createContext, useContext, type ReactNode } from 'react';
import type { PlayerColor, PlayerPublic } from '@game-night/shared';

export const PLAYER_COLOR_STYLES: Record<
  PlayerColor,
  { ring: string; bg: string; swatch: string; text: string }
> = {
  indigo: {
    ring: 'border-indigo-500/60',
    bg: 'bg-indigo-500/20',
    swatch: 'bg-indigo-500',
    text: 'text-indigo-300',
  },
  emerald: {
    ring: 'border-emerald-500/60',
    bg: 'bg-emerald-500/20',
    swatch: 'bg-emerald-500',
    text: 'text-emerald-300',
  },
  rose: {
    ring: 'border-rose-500/60',
    bg: 'bg-rose-500/20',
    swatch: 'bg-rose-500',
    text: 'text-rose-300',
  },
  amber: {
    ring: 'border-amber-500/60',
    bg: 'bg-amber-500/20',
    swatch: 'bg-amber-500',
    text: 'text-amber-300',
  },
  cyan: {
    ring: 'border-cyan-500/60',
    bg: 'bg-cyan-500/20',
    swatch: 'bg-cyan-500',
    text: 'text-cyan-300',
  },
  purple: {
    ring: 'border-purple-500/60',
    bg: 'bg-purple-500/20',
    swatch: 'bg-purple-500',
    text: 'text-purple-300',
  },
  orange: {
    ring: 'border-orange-500/60',
    bg: 'bg-orange-500/20',
    swatch: 'bg-orange-500',
    text: 'text-orange-300',
  },
  pink: {
    ring: 'border-pink-500/60',
    bg: 'bg-pink-500/20',
    swatch: 'bg-pink-500',
    text: 'text-pink-300',
  },
  teal: {
    ring: 'border-teal-500/60',
    bg: 'bg-teal-500/20',
    swatch: 'bg-teal-500',
    text: 'text-teal-300',
  },
  lime: {
    ring: 'border-lime-500/60',
    bg: 'bg-lime-500/20',
    swatch: 'bg-lime-500',
    text: 'text-lime-300',
  },
  sky: {
    ring: 'border-sky-500/60',
    bg: 'bg-sky-500/20',
    swatch: 'bg-sky-500',
    text: 'text-sky-300',
  },
  blue: {
    ring: 'border-blue-500/60',
    bg: 'bg-blue-500/20',
    swatch: 'bg-blue-500',
    text: 'text-blue-300',
  },
  red: {
    ring: 'border-red-500/60',
    bg: 'bg-red-500/20',
    swatch: 'bg-red-500',
    text: 'text-red-300',
  },
  fuchsia: {
    ring: 'border-fuchsia-500/60',
    bg: 'bg-fuchsia-500/20',
    swatch: 'bg-fuchsia-500',
    text: 'text-fuchsia-300',
  },
  yellow: {
    ring: 'border-yellow-500/60',
    bg: 'bg-yellow-500/20',
    swatch: 'bg-yellow-500',
    text: 'text-yellow-300',
  },
};

const SVG_AVATARS = new Set(['chicken']);

export function AvatarIcon({
  avatar,
  alt,
  className = 'h-full w-full',
}: {
  avatar: string;
  alt?: string;
  className?: string;
}) {
  const ext = SVG_AVATARS.has(avatar) ? 'svg' : 'jpg';
  return (
    <img
      src={`/avatars/${avatar}.${ext}`}
      alt={alt ?? avatar}
      className={`rounded-full object-cover ${className}`}
      draggable={false}
    />
  );
}

const PlayersContext = createContext<Map<string, PlayerPublic>>(new Map());

export function PlayersProvider({
  players,
  children,
}: {
  players: PlayerPublic[];
  children: ReactNode;
}) {
  const map = new Map(players.map((p) => [p.id, p]));
  return <PlayersContext.Provider value={map}>{children}</PlayersContext.Provider>;
}

interface PlayerBadgeProps {
  playerId?: string;
  name: string;
  avatar?: string;
  color?: PlayerColor;
  size?: 'sm' | 'md' | 'lg';
}

export function PlayerBadge({
  playerId,
  name,
  avatar: avatarProp,
  color: colorProp,
  size = 'md',
}: PlayerBadgeProps) {
  const playersMap = useContext(PlayersContext);
  const found = playerId ? playersMap.get(playerId) : undefined;

  const avatar = avatarProp ?? found?.avatar ?? 'fox';
  const color = colorProp ?? found?.color ?? 'indigo';
  const style = PLAYER_COLOR_STYLES[color] ?? PLAYER_COLOR_STYLES.indigo;

  const avatarBoxClass =
    size === 'sm'
      ? 'h-7 w-7'
      : size === 'lg'
        ? 'h-10 w-10'
        : 'h-8 w-8';

  const nameClass =
    size === 'sm'
      ? 'text-sm font-semibold text-white'
      : size === 'lg'
        ? 'text-lg font-bold text-white'
        : 'text-base font-bold text-white';

  return (
    <span className="inline-flex items-center gap-2.5 min-w-0">
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border p-0.5 ${style.ring} ${style.bg} ${avatarBoxClass}`}
      >
        <AvatarIcon avatar={avatar} alt={name} />
      </span>
      <span className={`truncate ${nameClass}`}>{name}</span>
    </span>
  );
}
