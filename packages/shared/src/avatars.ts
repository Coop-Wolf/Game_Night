export const PLAYER_AVATARS = [
  '🦊',
  '🐸',
  '🐼',
  '🐙',
  '🦁',
  '🦄',
  '🦖',
  '🐧',
  '🤖',
  '👾',
  '🐝',
  '🌮',
] as const;

export const PLAYER_COLORS = [
  'indigo',
  'emerald',
  'rose',
  'amber',
  'cyan',
  'purple',
  'orange',
  'pink',
] as const;

export type PlayerColor = (typeof PLAYER_COLORS)[number];
