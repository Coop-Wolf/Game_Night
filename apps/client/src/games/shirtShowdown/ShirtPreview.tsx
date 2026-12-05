import type { ShirtColor } from '@game-night/shared';

interface ShirtPreviewProps {
  imageDataUrl: string;
  slogan: string;
  shirtColor: ShirtColor;
  compact?: boolean;
}

const COLOR_CLASSES: Record<
  ShirtColor,
  { bg: string; border: string; text: string }
> = {
  black: { bg: 'bg-slate-900', border: 'border-slate-700', text: 'text-white' },
  white: { bg: 'bg-slate-100', border: 'border-slate-300', text: 'text-slate-900' },
  red: { bg: 'bg-rose-700', border: 'border-rose-500', text: 'text-white' },
  blue: { bg: 'bg-blue-700', border: 'border-blue-500', text: 'text-white' },
  green: { bg: 'bg-emerald-700', border: 'border-emerald-500', text: 'text-white' },
  purple: { bg: 'bg-purple-700', border: 'border-purple-500', text: 'text-white' },
};

export function ShirtPreview({
  imageDataUrl,
  slogan,
  shirtColor,
  compact = false,
}: ShirtPreviewProps) {
  const palette = COLOR_CLASSES[shirtColor] ?? COLOR_CLASSES.black;

  return (
    <div
      className={`relative mx-auto flex flex-col items-center justify-center rounded-3xl border-2 shadow-xl ${palette.bg} ${palette.border} ${
        compact ? 'p-4 gap-2.5' : 'p-6 gap-3.5'
      }`}
    >
      {/* Collar notch */}
      <div className="h-3 w-16 rounded-b-full bg-slate-950/50 border-b border-x border-white/10 -mt-2" />

      <div
        className={`rounded-xl bg-white p-1.5 shadow-md ${
          compact ? 'w-28 h-28' : 'w-44 h-44 md:w-52 md:h-52'
        }`}
      >
        <img
          src={imageDataUrl}
          alt="T-shirt artwork"
          className="w-full h-full object-contain rounded-lg"
        />
      </div>

      <p
        className={`text-center font-extrabold uppercase tracking-wide leading-tight break-words max-w-[240px] ${palette.text} ${
          compact ? 'text-sm' : 'text-lg md:text-xl'
        }`}
      >
        &ldquo;{slogan}&rdquo;
      </p>
    </div>
  );
}
