import type { BallChip } from '../types/tournament';

export function BallPill({
  ball,
  animate = false,
  compact = false,
}: {
  ball: BallChip;
  animate?: boolean;
  compact?: boolean;
}) {
  const kindStyle: Record<BallChip['kind'], string> = {
    normal:
      ball.label === '0'
        ? 'bg-white/10 text-slate-300 border-white/20'
        : 'bg-white/20 text-white border-white/35 font-semibold',
    four: 'bg-gradient-to-br from-emerald-400 to-teal-500 text-black border-emerald-200 font-black shadow-md',
    six: 'bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-black border-yellow-200 font-black shadow-md',
    wide: 'bg-sky-500/30 text-sky-100 border-sky-300/60 font-bold',
    noball: 'bg-orange-500/35 text-orange-100 border-orange-300/60 font-bold',
    wicket: 'bg-gradient-to-br from-rose-500 to-red-600 text-white border-rose-200 font-black shadow-md',
  };

  const sizing = compact
    ? 'min-w-[26px] h-[26px] px-1.5 text-[11px]'
    : 'min-w-[34px] h-[34px] px-2 text-xs';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border font-mono tabular-nums ${sizing} ${kindStyle[ball.kind]} ${animate ? 'animate-ball-pop' : ''}`}
    >
      {ball.label}
    </span>
  );
}
