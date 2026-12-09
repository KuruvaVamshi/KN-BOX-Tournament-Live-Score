import { calcEconomy, formatOvers } from '../engine/cricket';
import type { BallChip, CompletedOverSummary, Player } from '../types/tournament';
import { PlayerAvatar } from './Avatars';

/** Custom crisp SVG emblem: crossed bats, stitched cricket ball, and wickets */
export function CricketBadgeIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M8.5 27.5L22 9.5l3.4 2.5L11.9 30z"
        fill="#FACC15"
        stroke="#062015"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M23 10.5l3.8-5 2 1.5-3.8 5z"
        fill="#22D3EE"
        stroke="#062015"
        strokeWidth="1"
      />
      <line x1="15" y1="8" x2="15" y2="27" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <line x1="18" y1="8" x2="18" y2="27" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <line x1="21" y1="8" x2="21" y2="27" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <line x1="14" y1="8.2" x2="22" y2="8.2" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      <circle cx="26.5" cy="24.5" r="5.5" fill="#F43F5E" stroke="#062015" strokeWidth="1.3" />
      <path
        d="M23 21.8c2.4 1.3 4.5 3.4 5.8 5.8"
        stroke="#FFF1F2"
        strokeWidth="1.1"
        strokeDasharray="1.6 1.6"
      />
    </svg>
  );
}

/** Detailed Cricket Helmet SVG */
export function CricketHelmetSvg({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Shell */}
      <path
        d="M11 26c0-9 6.5-15.5 15-15.5 7.5 0 13 5 13 12.5v3H11z"
        fill="#0EA5E9"
        stroke="#E0F2FE"
        strokeWidth="1.8"
      />
      {/* Peak / Visor */}
      <path
        d="M35 24h7.5c.8 0 1.3.8 1 1.6l-1.2 2.4H33l2-4z"
        fill="#FACC15"
        stroke="#082F49"
        strokeWidth="1.3"
      />
      {/* Crest stripe */}
      <path d="M18 11.5c3-1.2 8-1 11.5 1" stroke="#FACC15" strokeWidth="2.5" strokeLinecap="round" />
      {/* Face grille */}
      <path
        d="M27 28h12.5v6.5c0 2.8-2.2 5-5 5H27V28z"
        fill="rgba(15,23,42,0.45)"
        stroke="#E2E8F0"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line x1="27" y1="32" x2="39.5" y2="32" stroke="#E2E8F0" strokeWidth="1.4" />
      <line x1="27" y1="36" x2="38.5" y2="36" stroke="#E2E8F0" strokeWidth="1.4" />
      <line x1="32.5" y1="28" x2="32.5" y2="39.5" stroke="#E2E8F0" strokeWidth="1.4" />
      {/* Ear guard */}
      <circle cx="19" cy="28" r="4.5" fill="#0284C7" stroke="#E0F2FE" strokeWidth="1.5" />
    </svg>
  );
}

/** Detailed Willow Cricket Bat SVG */
export function CricketBatSvg({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(-32 24 24)">
        {/* Handle grip */}
        <rect x="21" y="4" width="6" height="12" rx="2.5" fill="#F43F5E" stroke="#FFF1F2" strokeWidth="1.3" />
        <line x1="21" y1="8" x2="27" y2="8" stroke="#FACC15" strokeWidth="1.4" />
        <line x1="21" y1="12" x2="27" y2="12" stroke="#FACC15" strokeWidth="1.4" />
        {/* Blade */}
        <rect
          x="17"
          y="16"
          width="14"
          height="26"
          rx="3"
          fill="#FDE68A"
          stroke="#92400E"
          strokeWidth="1.6"
        />
        {/* Sticker */}
        <path d="M19 22h10l-2 9h-6l-2-9z" fill="#10B981" />
        <line x1="24" y1="17" x2="24" y2="40" stroke="#D97706" strokeWidth="1.4" />
      </g>
    </svg>
  );
}

/** Glossy Stitched Cricket Ball SVG */
export function CricketBallSvg({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <circle cx="22" cy="22" r="16" fill="#EF4444" stroke="#FFE4E6" strokeWidth="1.8" />
      <ellipse cx="16" cy="14" rx="4.5" ry="2.5" transform="rotate(-25 16 14)" fill="rgba(255,255,255,0.35)" />
      <path
        d="M11 12c6.5 4.5 14.5 12.5 21 20"
        stroke="#FEF2F2"
        strokeWidth="1.8"
        strokeDasharray="2.5 2"
        strokeLinecap="round"
      />
      <path
        d="M13 10c6.5 4.5 14.5 12.5 21 20"
        stroke="#FCA5A5"
        strokeWidth="1.2"
        strokeDasharray="2.5 2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Cricket Wickets / Stumps & Bails SVG */
export function CricketWicketsSvg({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Turf base */}
      <ellipse cx="24" cy="41" rx="16" ry="3.5" fill="rgba(34,197,94,0.45)" />
      {/* 3 Stumps */}
      <rect x="14.5" y="12" width="3.5" height="28" rx="1.5" fill="#FDE047" stroke="#713F12" strokeWidth="1.2" />
      <rect x="22.25" y="12" width="3.5" height="28" rx="1.5" fill="#FDE047" stroke="#713F12" strokeWidth="1.2" />
      <rect x="30" y="12" width="3.5" height="28" rx="1.5" fill="#FDE047" stroke="#713F12" strokeWidth="1.2" />
      {/* Bails */}
      <rect x="14.5" y="9" width="9" height="3" rx="1.5" fill="#FB923C" stroke="#7C2D12" strokeWidth="1" />
      <rect x="24.5" y="9" width="9" height="3" rx="1.5" fill="#FB923C" stroke="#7C2D12" strokeWidth="1" />
    </svg>
  );
}

/** Visible Tiled Cricket Equipment Backdrop (Bats, Balls, Helmets, Wickets) */
export function CricketPatternBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 overflow-hidden opacity-[0.16]"
    >
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="kn-cricket-gear"
            width="180"
            height="180"
            patternUnits="userSpaceOnUse"
          >
            {/* Box-net diamond guide */}
            <path
              d="M90 0L180 90L90 180L0 90Z"
              fill="none"
              stroke="#4ADE80"
              strokeWidth="0.7"
              strokeOpacity="0.45"
            />
            {/* Cricket Bat (top-left) */}
            <g transform="translate(22 18) rotate(-25 18 22)">
              <rect x="15" y="2" width="4" height="10" rx="1.5" fill="#F43F5E" />
              <rect x="11" y="12" width="12" height="22" rx="2.5" fill="#FACC15" />
            </g>
            {/* Cricket Ball (top-right) */}
            <g transform="translate(118 22)">
              <circle cx="16" cy="16" r="11" fill="#F43F5E" />
              <path
                d="M9 9c4 3 10 9 14 14"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                strokeDasharray="2 2"
              />
            </g>
            {/* Cricket Helmet (bottom-left) */}
            <g transform="translate(20 112)">
              <path d="M4 18c0-7 5-12 12-12 6 0 10 4 10 10v2H4z" fill="#38BDF8" />
              <path d="M23 16h7v3h-7z" fill="#FACC15" />
              <rect x="17" y="18" width="10" height="8" rx="2" fill="none" stroke="#E0F2FE" strokeWidth="1.5" />
            </g>
            {/* Wickets / Stumps (bottom-right) */}
            <g transform="translate(118 110)">
              <rect x="6" y="6" width="3" height="24" rx="1" fill="#FACC15" />
              <rect x="14" y="6" width="3" height="24" rx="1" fill="#FACC15" />
              <rect x="22" y="6" width="3" height="24" rx="1" fill="#FACC15" />
              <rect x="6" y="3" width="8.5" height="2.5" rx="1" fill="#FB923C" />
              <rect x="16.5" y="3" width="8.5" height="2.5" rx="1" fill="#FB923C" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#kn-cricket-gear)" />
      </svg>
    </div>
  );
}

/** Colorful Cricket Gear Showcase Strip shown at top of Matchday pages */
export function StadiumMatchdayBanner({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-r from-emerald-600/35 via-sky-600/25 to-amber-500/35 px-4 py-3 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-black/35 shadow-inner">
            <CricketHelmetSvg className="h-9 w-9" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm sm:text-base font-extrabold tracking-wide text-white uppercase">
              {title}
            </div>
            <div className="text-[11px] font-medium text-amber-100/90">
              {subtitle}
            </div>
          </div>
        </div>

        {/* Visible Cricket Gear Row */}
        <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/30 px-2.5 py-1.5">
          <CricketBatSvg className="h-7 w-7" />
          <CricketBallSvg className="h-6 w-6" />
          <CricketWicketsSvg className="h-7 w-7" />
          <CricketHelmetSvg className="h-7 w-7 hidden sm:block" />
        </div>
      </div>
    </div>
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
    <div className="relative overflow-hidden rounded-2xl border border-emerald-400/45 bg-gradient-to-b from-[#0D3A22] to-[#082415] p-3.5 shadow-xl">
      {/* Bright mowed turf stripes + white boundary cage lines */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(74,222,128,0.14)_0px,rgba(74,222,128,0.14)_22px,rgba(16,185,129,0.05)_22px,rgba(16,185,129,0.05)_44px)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-1.5 rounded-xl border border-dashed border-white/25"
      />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 border border-emerald-400/30">
          <CricketBatSvg className="h-4 w-4" /> Box Turf Pitch Live
        </span>
        {lastBall && (
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-extrabold shadow ${
              lastBall.kind === 'six'
                ? 'bg-amber-400 text-black'
                : lastBall.kind === 'four'
                  ? 'bg-emerald-400 text-black'
                  : lastBall.kind === 'wicket'
                    ? 'bg-rose-500 text-white'
                    : 'bg-sky-400/25 text-sky-100 border border-sky-300/40'
            }`}
          >
            Last Ball: {lastBall.label}
          </span>
        )}
      </div>

      {/* Turf Pitch Track */}
      <div className="relative z-10 mt-3 grid grid-cols-11 items-center gap-1.5">
        {/* Striker End */}
        <div className="col-span-4 rounded-xl border border-amber-400/45 bg-black/55 p-2 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <PlayerAvatar
              name={striker?.name ?? 'Striker'}
              photoUrl={striker?.photo_url ?? null}
              isCaptain={striker?.is_captain}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
                Striker *
              </div>
              <div className="truncate text-xs font-bold text-white">
                {striker?.name ?? '—'}
              </div>
              <div className="font-mono text-[11px] font-bold text-emerald-300 tabular-nums">
                {strikerRuns} ({strikerBalls})
              </div>
            </div>
          </div>
        </div>

        {/* Center Pitch Strip with Wickets & Ball */}
        <div className="col-span-3 flex flex-col items-center justify-center">
          <div className="relative flex h-14 w-full items-center justify-between rounded-lg border-2 border-amber-300/50 bg-gradient-to-r from-[#A17C4E] via-[#C6A06C] to-[#A17C4E] px-1.5 shadow-inner">
            <CricketWicketsSvg className="h-7 w-7 shrink-0" />
            <CricketBallSvg className="h-6 w-6 shrink-0" />
            <CricketWicketsSvg className="h-7 w-7 shrink-0" />
          </div>
          <span className="mt-1 text-[9px] font-bold uppercase tracking-widest text-amber-200">
            Turf Strip
          </span>
        </div>

        {/* Bowler End */}
        <div className="col-span-4 rounded-xl border border-sky-400/45 bg-black/55 p-2 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <PlayerAvatar
              name={bowler?.name ?? 'Bowler'}
              photoUrl={bowler?.photo_url ?? null}
              isCaptain={bowler?.is_captain}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-[9px] font-extrabold uppercase tracking-wider text-sky-300">
                Bowling
              </div>
              <div className="truncate text-xs font-bold text-white">
                {bowler?.name ?? '—'}
              </div>
              <div className="font-mono text-[11px] font-bold text-sky-200 tabular-nums">
                {bowlerWickets}-{bowlerRuns} ({formatOvers(bowlerLegalBalls)}) · E{' '}
                {calcEconomy(bowlerRuns, bowlerLegalBalls)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Non-striker footer pill */}
      {nonStriker && (
        <div className="relative z-10 mt-2 flex items-center justify-between rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-[11px]">
          <span className="flex items-center gap-1.5 text-slate-200">
            <CricketHelmetSvg className="h-4 w-4" />
            Non-Striker: <strong className="text-white">{nonStriker.name}</strong>
          </span>
          <span className="font-mono font-bold text-amber-300 tabular-nums">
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
    <div
      style={{ backgroundColor: 'var(--turf-card)' }}
      className="rounded-2xl border border-white/15 p-3.5"
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
          Over-by-Over Momentum
        </span>
        <span className="text-[10px] text-slate-300">Runs per over (W = wicket)</span>
      </div>

      <div className="mt-3 flex items-end gap-2 h-24 overflow-x-auto pb-1">
        {overs.map((ov) => {
          const pct = Math.max(14, Math.round((ov.runs / maxRuns) * 100));
          const bigOver = ov.runs >= 12;
          return (
            <div
              key={ov.over_no}
              className="flex flex-col items-center gap-1 min-w-[36px] flex-1"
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
                  className={`w-6 rounded-t-lg transition-transform shadow-md ${
                    ov.wickets > 0
                      ? 'bg-gradient-to-t from-rose-500 to-amber-400'
                      : bigOver
                        ? 'bg-gradient-to-t from-emerald-400 to-yellow-300'
                        : 'bg-gradient-to-t from-cyan-500 to-emerald-400'
                  }`}
                />
              </div>
              <span className="font-mono text-[10px] text-slate-300">Ov{ov.over_no}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
