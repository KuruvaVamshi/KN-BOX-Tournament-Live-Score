import { calcEconomy, formatOvers } from '../engine/cricket';
import type { BallChip, CompletedOverSummary, Player } from '../types/tournament';
import { PlayerAvatar } from './Avatars';

/** Custom crisp SVG emblem: crossed bats, stitched cricket ball, and wickets */
export function CricketBadgeIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Crossed cricket bats */}
      <path
        d="M9 27L22 10l3 2.3L12 29.3z"
        fill="#FBBF24"
        stroke="#07100B"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M23 11l3.5-4.5 1.8 1.4-3.5 4.5z"
        fill="#34D399"
        stroke="#07100B"
        strokeWidth="1"
      />
      {/* Stumps */}
      <line x1="15" y1="8" x2="15" y2="27" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="18" y1="8" x2="18" y2="27" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="21" y1="8" x2="21" y2="27" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="14.2" y1="8.5" x2="21.8" y2="8.5" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />
      {/* Leather cricket ball */}
      <circle cx="26" cy="24" r="5" fill="#EF4444" stroke="#07100B" strokeWidth="1.4" />
      <path
        d="M22.8 21.5c2.2 1.2 4.2 3.2 5.4 5.4"
        stroke="#FEF2F2"
        strokeWidth="1"
        strokeDasharray="1.5 1.5"
      />
    </svg>
  );
}

/** Mini Box-Cricket Turf Pitch & Live Crease Visualizer */
export function BoxPitchDiagram({
  striker,
  nonStriker,
  bowler,
  strikerRuns,
  strikerBalls,
  nonStrikerRuns,
  nonStrikerBalls,
  bowlerWickets,
  bowlerRuns,
  bowlerLegalBalls,
  lastBall,
}: {
  striker: Player | null;
  nonStriker: Player | null;
  bowler: Player | null;
  strikerRuns: number;
  strikerBalls: number;
  nonStrikerRuns: number;
  nonStrikerBalls: number;
  bowlerWickets: number;
  bowlerRuns: number;
  bowlerLegalBalls: number;
  lastBall: BallChip | null;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-emerald-400/25 bg-[#0A1F14] p-3.5 shadow-inner">
      {/* Mowed turf stripes + cage border */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(16,185,129,0.08)_0px,rgba(16,185,129,0.08)_22px,rgba(6,78,59,0.12)_22px,rgba(6,78,59,0.12)_44px)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-1.5 rounded-xl border border-dashed border-emerald-300/25"
      />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
          Box Turf Pitch View
        </span>
        {lastBall && (
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-extrabold ${
              lastBall.kind === 'six'
                ? 'bg-amber-400 text-black'
                : lastBall.kind === 'four'
                  ? 'bg-emerald-400 text-black'
                  : lastBall.kind === 'wicket'
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/15 text-white'
            }`}
          >
            Last Ball: {lastBall.label}
          </span>
        )}
      </div>

      {/* Turf Pitch Track */}
      <div className="relative z-10 mt-3 grid grid-cols-11 items-center gap-1.5">
        {/* Striker End */}
        <div className="col-span-4 rounded-xl border border-emerald-400/35 bg-black/55 p-2 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <PlayerAvatar
              name={striker?.name ?? 'Striker'}
              photoUrl={striker?.photo_url ?? null}
              isCaptain={striker?.is_captain}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                Striker *
              </div>
              <div className="truncate text-xs font-bold text-white">
                {striker?.name ?? '—'}
              </div>
              <div className="font-mono text-[11px] font-semibold text-amber-300 tabular-nums">
                {strikerRuns} ({strikerBalls})
              </div>
            </div>
          </div>
        </div>

        {/* Center Pitch Strip SVG */}
        <div className="col-span-3 flex flex-col items-center justify-center">
          <div className="relative flex h-14 w-full items-center justify-between rounded-lg border border-amber-300/30 bg-gradient-to-r from-[#8D6E48]/65 via-[#B59262]/70 to-[#8D6E48]/65 px-2">
            {/* Left Stumps */}
            <div className="flex flex-col gap-0.5">
              <span className="h-1 w-2.5 rounded-full bg-amber-200" />
              <span className="h-1 w-2.5 rounded-full bg-amber-200" />
              <span className="h-1 w-2.5 rounded-full bg-amber-200" />
            </div>
            {/* Seam ball */}
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 shadow-md ring-2 ring-white/30">
              <span className="h-3 w-0.5 rotate-45 border-l border-dashed border-white/80" />
            </div>
            {/* Right Stumps */}
            <div className="flex flex-col gap-0.5">
              <span className="h-1 w-2.5 rounded-full bg-amber-200" />
              <span className="h-1 w-2.5 rounded-full bg-amber-200" />
              <span className="h-1 w-2.5 rounded-full bg-amber-200" />
            </div>
          </div>
          <span className="mt-1 text-[9px] font-medium uppercase tracking-widest text-emerald-200/70">
            22 Yards Box
          </span>
        </div>

        {/* Bowler & Non-Striker End */}
        <div className="col-span-4 rounded-xl border border-sky-400/30 bg-black/55 p-2 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <PlayerAvatar
              name={bowler?.name ?? 'Bowler'}
              photoUrl={bowler?.photo_url ?? null}
              isCaptain={bowler?.is_captain}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-[9px] font-bold uppercase tracking-wider text-sky-300">
                Bowling
              </div>
              <div className="truncate text-xs font-bold text-white">
                {bowler?.name ?? '—'}
              </div>
              <div className="font-mono text-[11px] font-semibold text-sky-200 tabular-nums">
                {bowlerWickets}-{bowlerRuns} ({formatOvers(bowlerLegalBalls)}) · E{' '}
                {calcEconomy(bowlerRuns, bowlerLegalBalls)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Non-striker footer pill */}
      {nonStriker && (
        <div className="relative z-10 mt-2 flex items-center justify-between rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-[11px]">
          <span className="text-slate-300">
            Non-Striker: <strong className="text-white">{nonStriker.name}</strong>
          </span>
          <span className="font-mono font-bold text-slate-200 tabular-nums">
            {nonStrikerRuns} ({nonStrikerBalls})
          </span>
        </div>
      )}
    </div>
  );
}

/** Colorful Over-by-Over Runs Momentum Bars */
export function OverMomentumChart({ overs }: { overs: CompletedOverSummary[] }) {
  if (overs.length === 0) return null;
  const maxRuns = Math.max(12, ...overs.map((o) => o.runs));

  return (
    <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          Over-by-Over Momentum
        </span>
        <span className="text-[10px] text-slate-400">Runs per over (● = wicket)</span>
      </div>

      <div className="mt-3 flex items-end gap-2 h-24 overflow-x-auto pb-1">
        {overs.map((ov) => {
          const pct = Math.max(12, Math.round((ov.runs / maxRuns) * 100));
          const bigOver = ov.runs >= 12;
          return (
            <div
              key={ov.over_no}
              className="flex flex-col items-center gap-1 min-w-[34px] flex-1"
            >
              <div className="flex items-center gap-0.5 text-[10px] font-mono font-bold tabular-nums text-white">
                <span>{ov.runs}</span>
                {ov.wickets > 0 && (
                  <span className="inline-flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] text-white">
                    {ov.wickets}W
                  </span>
                )}
              </div>
              <div className="flex w-full items-end justify-center h-14">
                <div
                  style={{ height: `${pct}%` }}
                  className={`w-6 rounded-t-lg transition-transform ${
                    ov.wickets > 0
                      ? 'bg-gradient-to-t from-rose-500/80 to-amber-400'
                      : bigOver
                        ? 'bg-gradient-to-t from-emerald-500 to-amber-400'
                        : 'bg-gradient-to-t from-emerald-600/80 to-emerald-400'
                  }`}
                />
              </div>
              <span className="font-mono text-[10px] text-slate-400">Ov{ov.over_no}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
