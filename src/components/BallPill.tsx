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
        ? 'bg-white/5 text-slate-400 border-white/10'
        : 'bg-white/10 text-white border-white/20',
    four: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50 font-bold',
    six: 'bg-amber-500/25 text-amber-300 border-amber-400/60 font-bold',
    wide: 'bg-sky-500/15 text-sky-300 border-sky-400/40',
    noball: 'bg-orange-500/20 text-orange-300 border-orange-400/45',
    wicket: 'bg-rose-500/25 text-rose-300 border-rose-400/60 font-bold',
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
