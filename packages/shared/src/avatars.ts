export const PLAYER_AVATARS = [
  'cow',
  'fox',
  'frog',
  'panda',
  'turtle',
  'burger',
  'pizza',
  'crab',
  'chicken',
  'tree',
  'saber-tooth-tiger',
  'octopus',
  'robot',
  'alien',
  'taco',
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
  'teal',
  'lime',
  'sky',
  'blue',
  'red',
  'fuchsia',
  'yellow',
] as const;

export type PlayerColor = (typeof PLAYER_COLORS)[number];
