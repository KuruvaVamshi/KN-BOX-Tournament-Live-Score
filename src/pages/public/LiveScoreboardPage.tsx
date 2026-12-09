import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Flame,
  RefreshCw,
  Sparkles,
  Trophy,
  Wifi,
} from 'lucide-react';
import {
  calcEconomy,
  calcRunRate,
  calcStrikeRate,
  formatOvers,
  getActiveInnings,
  getMatchHeadline,
} from '../../engine/cricket';
import {
  fetchTournamentBundle,
  subscribeToMatch,
} from '../../services/tournamentStore';
import type { BallChip, Match, Player, Team } from '../../types/tournament';
import { PlayerAvatar, TeamAvatar } from '../../components/Avatars';
import { BallPill } from '../../components/BallPill';
import {
  BoxPitchDiagram,
  CricketBadgeIcon,
  OverMomentumChart,
} from '../../components/CricketArt';
import { FullScorecard } from '../../components/FullScorecard';
import { TournamentLeaderboard } from '../../components/TournamentLeaderboard';

interface CheerBurst {
  id: number;
  emoji: string;
  xPercent: number;
}

function buildBoxCommentary(params: {
  lastBall: BallChip | null;
  strikerName: string;
  bowlerName: string;
  runsNeeded: number | null;
  ballsRemaining: number;
  phase: string;
}): string {
  const { lastBall, strikerName, bowlerName, runsNeeded, ballsRemaining, phase } =
    params;

  if (phase === 'innings_break') {
    return 'Innings break at KN Box Cricket! Teams swapping ends under the floodlights.';
  }
  if (lastBall?.kind === 'six') {
    return `BOOM! ${strikerName} launches ${bowlerName} straight into the top roof net for SIX!`;
  }
  if (lastBall?.kind === 'four') {
    return `Crack! ${strikerName} threads the side cage cleanly—bullet FOUR off the turf!`;
  }
  if (lastBall?.kind === 'wicket') {
    return `OUT! ${bowlerName} strikes! Big roar around the KN Box cage!`;
  }
  if (lastBall?.kind === 'wide' || lastBall?.kind === 'noball') {
    return `Free extra for the batting side—pressure building on ${bowlerName}!`;
  }
  if (runsNeeded !== null && runsNeeded > 0 && ballsRemaining <= 12) {
    return `Crunch time! ${runsNeeded} needed from ${ballsRemaining} balls — every net bounce matters!`;
  }
  if (lastBall) {
    return `Tidy turf delivery from ${bowlerName} to ${strikerName}. Crowd locked in!`;
  }
  return 'Floodlights on, cage locked—get ready for action at KN Box Cricket!';
}

export function LiveScoreboardPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedLiveId, setSelectedLiveId] = useState<string | null>(null);
  const [syncMode, setSyncMode] = useState<'realtime' | 'polling' | 'reconnecting'>(
    'realtime'
  );
  const [tab, setTab] = useState<'overview' | 'scorecard'>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Signature celebration banner on live 4 / 6 / W updates
  const [celebration, setCelebration] = useState<{
    title: string;
    kind: 'four' | 'six' | 'wicket';
  } | null>(null);
  const prevSeqRef = useRef<{ matchId: string; seq: number } | null>(null);

  // Local client-side spectator cheers (zero DB writes)
  const [cheers, setCheers] = useState<CheerBurst[]>([]);
  const [cheerTally, setCheerTally] = useState(0);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const bundle = await fetchTournamentBundle();
      setTeams(bundle.teams);
      setPlayers(bundle.players);
      setMatches(bundle.matches);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load scoreboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const liveMatches = useMemo(
    () => matches.filter((m) => m.status === 'live'),
    [matches]
  );

  const activeMatch = useMemo(() => {
    if (liveMatches.length > 0) {
      return liveMatches.find((m) => m.id === selectedLiveId) ?? liveMatches[0];
    }
    const completed = matches.filter((m) => m.status === 'completed');
    if (completed.length > 0) return completed[completed.length - 1];
    return matches[0] ?? null;
  }, [liveMatches, matches, selectedLiveId]);

  useEffect(() => {
    if (!activeMatch || activeMatch.status !== 'live') return;
    return subscribeToMatch(
      activeMatch.id,
      (updated) => {
        setMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      },
      setSyncMode
    );
  }, [activeMatch?.id, activeMatch?.status]);

  const teamMap = useMemo(
    () => Object.fromEntries(teams.map((t) => [t.id, t])),
    [teams]
  );
  const playerMap = useMemo(
    () => Object.fromEntries(players.map((p) => [p.id, p])),
    [players]
  );

  // Detect live boundary or wicket events for broadcast celebration
  useEffect(() => {
    if (!activeMatch?.live_state) return;
    const seq = activeMatch.live_state.seq;
    const prev = prevSeqRef.current;

    if (!prev || prev.matchId !== activeMatch.id) {
      prevSeqRef.current = { matchId: activeMatch.id, seq };
      return;
    }

    if (seq > prev.seq) {
      prevSeqRef.current = { matchId: activeMatch.id, seq };
      const inn = getActiveInnings(activeMatch.live_state);
      const balls = inn?.current_over_balls ?? [];
      const latest = balls[balls.length - 1] ?? null;

      if (latest && (latest.kind === 'six' || latest.kind === 'four' || latest.kind === 'wicket')) {
        setCelebration({
          kind: latest.kind,
          title:
            latest.kind === 'six'
              ? 'MASSIVE SIX! INTO THE NETS!'
              : latest.kind === 'four'
                ? 'CRACKING FOUR! OFF THE TURF!'
                : 'BIG WICKET! BOX CAGE ROARS!',
        });
        const t = window.setTimeout(() => setCelebration(null), 2600);
        return () => window.clearTimeout(t);
      }
    }
  }, [activeMatch?.id, activeMatch?.live_state?.seq]);

  const triggerCheer = (emoji: string) => {
    const id = Date.now() + Math.random();
    const xPercent = 15 + Math.round(Math.random() * 70);
    setCheers((prev) => [...prev.slice(-10), { id, emoji, xPercent }]);
    setCheerTally((n) => n + 1);
    window.setTimeout(() => {
      setCheers((prev) => prev.filter((c) => c.id !== id));
    }, 900);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-52 rounded-2xl border border-white/10 bg-[#0E1813] animate-pulse" />
        <div className="h-32 rounded-2xl border border-white/10 bg-[#0E1813] animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-center">
        <p className="text-sm font-medium text-rose-200">{error}</p>
        <button
          type="button"
          onClick={loadAll}
          className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  if (!activeMatch) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-b from-[#10251A] to-[#0B1410] p-8 text-center shadow-xl">
          <CricketBadgeIcon className="mx-auto h-14 w-14" />
          <h1 className="mt-3 font-display text-2xl font-extrabold text-white">
            KN Box Cricket
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Floodlights are ready! No matches scheduled yet—check squads or open Admin to create fixtures.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              to="/teams"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              View Teams
            </Link>
            <Link
              to="/admin"
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400"
            >
              Admin Setup
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const teamA = teamMap[activeMatch.team_a_id];
  const teamB = teamMap[activeMatch.team_b_id];
  const ls = activeMatch.live_state;
  const activeInn = getActiveInnings(ls);
  const battingTeam = activeInn ? teamMap[activeInn.batting_team_id] : null;
  const bowlingTeam = activeInn ? teamMap[activeInn.bowling_team_id] : null;

  const striker = activeInn?.striker_id ? activeInn.batters[activeInn.striker_id] : null;
  const nonStriker = activeInn?.non_striker_id
    ? activeInn.batters[activeInn.non_striker_id]
    : null;
  const bowler = activeInn?.bowler_id ? activeInn.bowlers[activeInn.bowler_id] : null;

  const strikerPlayer = activeInn?.striker_id ? playerMap[activeInn.striker_id] ?? null : null;
  const nonStrikerPlayer = activeInn?.non_striker_id
    ? playerMap[activeInn.non_striker_id] ?? null
    : null;
  const bowlerPlayer = activeInn?.bowler_id ? playerMap[activeInn.bowler_id] ?? null : null;

  const totalBallsAllowed = activeMatch.overs_limit * 6;
  const ballsRemaining = activeInn ? Math.max(0, totalBallsAllowed - activeInn.legal_balls) : 0;
  const runsNeeded =
    ls?.current_innings === 2 && ls.target !== null && activeInn
      ? Math.max(0, ls.target - activeInn.runs)
      : null;
  const chaseProgress =
    ls?.current_innings === 2 && ls.target && activeInn
      ? Math.min(1, activeInn.runs / ls.target)
      : null;
  const reqRunRate =
    runsNeeded !== null && ballsRemaining > 0
      ? ((runsNeeded * 6) / ballsRemaining).toFixed(2)
      : runsNeeded === 0
        ? '0.00'
        : '—';

  const lastBall =
    activeInn && activeInn.current_over_balls.length > 0
      ? activeInn.current_over_balls[activeInn.current_over_balls.length - 1]
      : null;

  const commentary = buildBoxCommentary({
    lastBall,
    strikerName: strikerPlayer?.name ?? 'Batter',
    bowlerName: bowlerPlayer?.name ?? 'Bowler',
    runsNeeded,
    ballsRemaining,
    phase: ls?.phase ?? 'not_started',
  });

  const tossWinner = activeMatch.toss_winner_id ? teamMap[activeMatch.toss_winner_id] : null;

  return (
    <div className="space-y-4">
      {/* Live match switcher if 2 matches run simultaneously */}
      {liveMatches.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {liveMatches.map((m) => {
            const ta = teamMap[m.team_a_id]?.short_name ?? 'A';
            const tb = teamMap[m.team_b_id]?.short_name ?? 'B';
            const selected = m.id === activeMatch.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedLiveId(m.id)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
                  selected
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/10 bg-[#0E1813] text-slate-300'
                }`}
              >
                LIVE: {ta} vs {tb}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Broadcast Hero Card */}
      <section
        style={{
          borderColor: 'var(--turf-border)',
          background: 'linear-gradient(180deg, var(--turf-hero-from), var(--turf-hero-to))',
        }}
        className="relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-2xl"
      >
        {/* Top turf boundary stripe */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-amber-400 to-cyan-400"
        />

        {/* Signature Boundary / Wicket Celebration Banner */}
        {celebration && (
          <div
            className={`mb-3 flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-center font-display text-xs sm:text-sm font-extrabold tracking-wider uppercase animate-banner-pop ${
              celebration.kind === 'six'
                ? 'border-amber-300/70 bg-gradient-to-r from-amber-500/30 via-orange-500/30 to-amber-500/30 text-amber-200'
                : celebration.kind === 'four'
                  ? 'border-emerald-300/70 bg-emerald-500/25 text-emerald-100'
                  : 'border-rose-400/70 bg-rose-500/25 text-rose-100'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{celebration.title}</span>
          </div>
        )}

        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {activeMatch.status === 'live' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-rose-300">
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-live-beacon" />
                Live
              </span>
            ) : activeMatch.status === 'completed' ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                <Trophy className="h-3 w-3" /> Final Result
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                <Calendar className="h-3 w-3" /> Upcoming
              </span>
            )}
            <span className="text-xs font-medium text-slate-200">
              {getMatchHeadline(activeMatch, teamA?.short_name ?? 'A', teamB?.short_name ?? 'B')} ·{' '}
              {activeMatch.overs_limit} Overs
            </span>
          </div>

          <div className="flex items-center gap-2">
            {activeMatch.status === 'live' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-200">
                <Wifi className="h-3 w-3 text-emerald-400" />
                {syncMode === 'realtime'
                  ? 'Auto Live'
                  : syncMode === 'polling'
                    ? '5s Sync'
                    : 'Connecting'}
              </span>
            )}
            <button
              type="button"
              onClick={loadAll}
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              title="Refresh data"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Team header strip */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamAvatar
              name={teamA?.name ?? 'Team A'}
              shortName={teamA?.short_name ?? 'TA'}
              logoUrl={teamA?.logo_url ?? null}
              size="md"
            />
            <div className="min-w-0">
              <div className="truncate font-display text-base font-bold text-white">
                {teamA?.name ?? 'Team A'}
              </div>
              {ls?.innings1 && ls.innings1.batting_team_id === activeMatch.team_a_id && (
                <div className="font-mono text-xs text-slate-300 tabular-nums">
                  {ls.innings1.runs}/{ls.innings1.wickets} ({formatOvers(ls.innings1.legal_balls)} ov)
                </div>
              )}
              {ls?.innings2 && ls.innings2.batting_team_id === activeMatch.team_a_id && (
                <div className="font-mono text-xs text-emerald-300 tabular-nums">
                  {ls.innings2.runs}/{ls.innings2.wickets} ({formatOvers(ls.innings2.legal_balls)} ov)
                </div>
              )}
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-white/15 bg-black/40 px-2.5 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
            VS
          </span>

          <div className="flex items-center justify-end gap-2.5 min-w-0 text-right">
            <div className="min-w-0">
              <div className="truncate font-display text-base font-bold text-white">
                {teamB?.name ?? 'Team B'}
              </div>
              {ls?.innings1 && ls.innings1.batting_team_id === activeMatch.team_b_id && (
                <div className="font-mono text-xs text-slate-300 tabular-nums">
                  {ls.innings1.runs}/{ls.innings1.wickets} ({formatOvers(ls.innings1.legal_balls)} ov)
                </div>
              )}
              {ls?.innings2 && ls.innings2.batting_team_id === activeMatch.team_b_id && (
                <div className="font-mono text-xs text-emerald-300 tabular-nums">
                  {ls.innings2.runs}/{ls.innings2.wickets} ({formatOvers(ls.innings2.legal_balls)} ov)
                </div>
              )}
            </div>
            <TeamAvatar
              name={teamB?.name ?? 'Team B'}
              shortName={teamB?.short_name ?? 'TB'}
              logoUrl={teamB?.logo_url ?? null}
              size="md"
            />
          </div>
        </div>

        {/* Primary Live Score Block */}
        {activeInn ? (
          <div className="mt-4 rounded-xl border border-white/10 bg-[#070D0A]/80 p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  {battingTeam?.name} ·{' '}
                  {ls.current_innings === 1 ? '1st Innings' : '2nd Innings (Chasing)'}
                </div>
                <div
                  key={`${ls.seq}-${activeInn.runs}-${activeInn.wickets}`}
                  className="mt-0.5 flex items-baseline gap-2.5 animate-score-tick"
                >
                  <span className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums text-white">
                    {activeInn.runs}/{activeInn.wickets}
                  </span>
                  <span className="font-mono text-base sm:text-lg font-medium tabular-nums text-slate-300">
                    ({formatOvers(activeInn.legal_balls)} / {activeMatch.overs_limit} ov)
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 text-right">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">CRR</div>
                  <div className="font-mono text-sm font-bold tabular-nums text-emerald-300">
                    {calcRunRate(activeInn.runs, activeInn.legal_balls)}
                  </div>
                </div>
                {ls.current_innings === 2 && ls.target !== null && (
                  <>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Target
                      </div>
                      <div className="font-mono text-sm font-bold tabular-nums text-amber-300">
                        {ls.target}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        RRR
                      </div>
                      <div className="font-mono text-sm font-bold tabular-nums text-white">
                        {reqRunRate}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Chase / Innings Break / Result Banner + GPU Chase Progress Bar */}
            {activeMatch.status === 'completed' && activeMatch.result_text ? (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-400/40 bg-gradient-to-r from-emerald-500/20 to-amber-500/20 px-3 py-2 text-xs font-extrabold text-amber-100">
                <Trophy className="h-4 w-4 text-amber-300 shrink-0" />
                <span>{activeMatch.result_text}</span>
              </div>
            ) : ls.phase === 'innings_break' ? (
              <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200">
                Innings Break · {bowlingTeam?.name} need {ls.target} runs to win in{' '}
                {activeMatch.overs_limit} overs
              </div>
            ) : (
              ls.current_innings === 2 &&
              runsNeeded !== null && (
                <div className="mt-3 space-y-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-200 tabular-nums">
                    <span>
                      {battingTeam?.short_name ?? 'Batting'} need{' '}
                      <strong className="text-white">{runsNeeded}</strong>{' '}
                      {runsNeeded === 1 ? 'run' : 'runs'} in{' '}
                      <strong className="text-white">{ballsRemaining}</strong>{' '}
                      {ballsRemaining === 1 ? 'ball' : 'balls'}
                    </span>
                    <span className="font-mono text-[11px] text-amber-300">
                      {Math.round((chaseProgress ?? 0) * 100)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/50">
                    <div
                      style={{ transform: `scaleX(${chaseProgress ?? 0})` }}
                      className="h-full w-full origin-left rounded-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-transform duration-300"
                    />
                  </div>
                </div>
              )
            )}

            {/* Lively Box-Cricket Commentary Strip */}
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-200">
              <Flame className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{commentary}</span>
            </div>

            {/* Current Over Balls */}
            <div className="mt-3.5 border-t border-white/10 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {activeInn.needs_next_bowler ? 'Last Over Completed' : 'This Over'}
                </span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  Extras: {activeInn.extras.total} (WD {activeInn.extras.wides}, NB{' '}
                  {activeInn.extras.no_balls})
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 min-h-[34px]">
                {activeInn.current_over_balls.length > 0 ? (
                  activeInn.current_over_balls.map((ball, idx) => (
                    <BallPill
                      key={`${ls.seq}-${idx}-${ball.label}`}
                      ball={ball}
                      animate={idx === activeInn.current_over_balls.length - 1}
                    />
                  ))
                ) : (
                  <span className="text-xs text-slate-500">New over ready to start</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-white/10 bg-[#070D0A]/60 p-4 text-center text-xs text-slate-300">
            Match scheduled for {activeMatch.overs_limit} overs per side. Waiting for toss & opening lineup.
          </div>
        )}

        {tossWinner && activeMatch.toss_decision && (
          <div className="mt-2.5 text-[11px] text-slate-300">
            Toss: <span className="text-white font-semibold">{tossWinner.name}</span> won the toss
            and elected to <span className="text-white font-semibold">{activeMatch.toss_decision}</span> first.
          </div>
        )}
      </section>

      {/* Interactive Spectator Cheer Bar (zero DB cost) */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-3">
        {/* Floating animated cheers */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-4 h-20">
          {cheers.map((c) => (
            <span
              key={c.id}
              style={{ left: `${c.xPercent}%` }}
              className="absolute bottom-0 text-xl animate-float-cheer"
            >
              {c.emoji}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-300">
            Turf Hype Zone{' '}
            {cheerTally > 0 && (
              <span className="ml-1.5 rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                {cheerTally} cheers
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {[
              { emoji: '🏏', label: 'Shot!' },
              { emoji: '🔥', label: 'Sixer!' },
              { emoji: '🎯', label: 'Out!' },
              { emoji: '👏', label: 'Clap!' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => triggerCheer(item.emoji)}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white tap-feedback hover:border-emerald-400/40 hover:bg-white/10"
              >
                <span>{item.emoji}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Box Turf Pitch Visualizer + Batsmen / Bowler Cards */}
      {activeInn && activeMatch.status === 'live' && ls.phase === 'playing' && (
        <div className="space-y-3">
          <BoxPitchDiagram
            striker={strikerPlayer}
            nonStriker={nonStrikerPlayer}
            bowler={bowlerPlayer}
            strikerRuns={striker?.runs ?? 0}
            strikerBalls={striker?.balls ?? 0}
            nonStrikerRuns={nonStriker?.runs ?? 0}
            nonStrikerBalls={nonStriker?.balls ?? 0}
            bowlerWickets={bowler?.wickets ?? 0}
            bowlerRuns={bowler?.runs ?? 0}
            bowlerLegalBalls={bowler?.legal_balls ?? 0}
            lastBall={lastBall}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            {/* Batsmen at crease */}
            <div className="rounded-2xl border border-white/10 bg-[#0E1813]/90 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Batsmen at Crease
              </div>
              <div className="mt-2.5 space-y-2.5">
                {[
                  { data: striker, isStriker: true },
                  { data: nonStriker, isStriker: false },
                ].map((slot, idx) => {
                  if (!slot.data) return null;
                  const p = playerMap[slot.data.player_id];
                  return (
                    <div
                      key={slot.data.player_id || idx}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 ${
                        slot.isStriker
                          ? 'border border-emerald-500/35 bg-emerald-500/12'
                          : 'border border-white/5 bg-[#070D0A]/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar
                          name={p?.name ?? 'Batter'}
                          photoUrl={p?.photo_url ?? null}
                          isCaptain={p?.is_captain}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-white">
                            {p?.name ?? 'Batter'}
                            {slot.isStriker && (
                              <span className="ml-1.5 text-emerald-400">*</span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                            4s: {slot.data.fours} · 6s: {slot.data.sixes} · SR{' '}
                            {calcStrikeRate(slot.data.runs, slot.data.balls)}
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <span className="text-lg font-extrabold text-white">
                          {slot.data.runs}
                        </span>
                        <span className="ml-0.5 text-xs text-slate-400">
                          ({slot.data.balls})
                        </span>
                      </div>
                    </div>
                  );
                })}
                {!striker && !nonStriker && (
                  <div className="text-xs text-slate-500">Selecting batsmen...</div>
                )}
              </div>
            </div>

            {/* Current Bowler */}
            <div className="rounded-2xl border border-white/10 bg-[#0E1813]/90 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Current Bowler
              </div>
              {bowler ? (
                <div className="mt-2.5 rounded-xl border border-white/10 bg-[#070D0A]/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PlayerAvatar
                        name={playerMap[bowler.player_id]?.name ?? 'Bowler'}
                        photoUrl={playerMap[bowler.player_id]?.photo_url ?? null}
                        isCaptain={playerMap[bowler.player_id]?.is_captain}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-white">
                          {playerMap[bowler.player_id]?.name ?? 'Bowler'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {bowlingTeam?.name}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <span className="text-lg font-extrabold text-emerald-300">
                        {bowler.wickets}-{bowler.runs}
                      </span>
                      <div className="text-[11px] text-slate-400">
                        {formatOvers(bowler.legal_balls)} ov · Econ{' '}
                        {calcEconomy(bowler.runs, bowler.legal_balls)}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-3 text-xs text-slate-500">Selecting next bowler...</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Overview vs Full Scorecard Tabs */}
      {activeInn && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-xl border border-white/10 bg-[#0E1813] p-1">
              <button
                type="button"
                onClick={() => setTab('overview')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'overview'
                    ? 'bg-emerald-500 text-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Over Momentum
              </button>
              <button
                type="button"
                onClick={() => setTab('scorecard')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'scorecard'
                    ? 'bg-emerald-500 text-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Full Scorecard
              </button>
            </div>

            <Link
              to={`/matches/${activeMatch.id}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Match Center <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {tab === 'scorecard' ? (
            <div className="space-y-4">
              {ls.innings2 && (
                <FullScorecard
                  innings={ls.innings2}
                  teamMap={teamMap}
                  playerMap={playerMap}
                  oversLimit={activeMatch.overs_limit}
                />
              )}
              {ls.innings1 && (
                <FullScorecard
                  innings={ls.innings1}
                  teamMap={teamMap}
                  playerMap={playerMap}
                  oversLimit={activeMatch.overs_limit}
                />
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <OverMomentumChart overs={activeInn.recent_overs} />

              <div className="rounded-2xl border border-white/10 bg-[#0E1813]/90 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Recent Completed Overs
                  </span>
                  <Link
                    to="/matches"
                    className="text-xs font-medium text-emerald-400 hover:underline"
                  >
                    All Matches ({matches.length})
                  </Link>
                </div>
                {activeInn.recent_overs.length > 0 ? (
                  <div className="space-y-2">
                    {[...activeInn.recent_overs].reverse().map((ov) => (
                      <div
                        key={ov.over_no}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-[#070D0A]/70 px-3 py-2"
                      >
                        <div className="text-xs">
                          <span className="font-mono font-bold text-emerald-300">
                            Over {ov.over_no}
                          </span>
                          <span className="mx-1.5 text-slate-600">·</span>
                          <span className="text-slate-300">
                            {playerMap[ov.bowler_id]?.name ?? 'Bowler'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          {ov.balls.map((b, i) => (
                            <BallPill key={i} ball={b} compact />
                          ))}
                          <span className="ml-1.5 font-mono text-xs font-bold text-white tabular-nums">
                            {ov.runs}r{ov.wickets > 0 ? `/${ov.wickets}w` : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Over-by-over breakdown will appear after the 1st over is completed.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tournament Leaders: Orange Cap, Purple Cap, Sixes King */}
      <TournamentLeaderboard
        matches={matches}
        players={players}
        teams={teams}
      />
    </div>
  );
}
