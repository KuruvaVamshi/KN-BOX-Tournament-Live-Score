import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Radio } from 'lucide-react';
import { formatOvers, getMatchHeadline } from '../../engine/cricket';
import {
  fetchMatchBalls,
  fetchMatchById,
  fetchTournamentBundle,
  subscribeToMatch,
} from '../../services/tournamentStore';
import type { BallEvent, Match, Player, Team } from '../../types/tournament';
import { BallPill } from '../../components/BallPill';
import { FullScorecard } from '../../components/FullScorecard';
import { TeamAvatar } from '../../components/Avatars';

export function MatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [match, setMatch] = useState<Match | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [balls, setBalls] = useState<BallEvent[]>([]);
  const [tab, setTab] = useState<'scorecard' | 'balls'>('scorecard');
  const [loading, setLoading] = useState(true);

  const loadInitial = useCallback(async () => {
    if (!id) return;
    try {
      const [m, bundle] = await Promise.all([
        fetchMatchById(id),
        fetchTournamentBundle(),
      ]);
      setMatch(m);
      setTeams(bundle.teams);
      setPlayers(bundle.players);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!id || !match || match.status !== 'live') return;
    return subscribeToMatch(id, setMatch);
  }, [id, match?.status]);

  useEffect(() => {
    if (tab !== 'balls' || !id) return;
    fetchMatchBalls(id).then(setBalls).catch(() => setBalls([]));
  }, [tab, id, match?.live_state?.seq]);

  const teamMap = useMemo(
    () => Object.fromEntries(teams.map((t) => [t.id, t])),
    [teams]
  );
  const playerMap = useMemo(
    () => Object.fromEntries(players.map((p) => [p.id, p])),
    [players]
  );

  if (loading) {
    return <div className="h-48 rounded-2xl bg-[#0E1813] animate-pulse" />;
  }

  if (!match) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0E1813] p-6 text-center">
        <p className="text-sm text-slate-300">Match not found.</p>
        <Link
          to="/matches"
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Matches
        </Link>
      </div>
    );
  }

  const teamA = teamMap[match.team_a_id];
  const teamB = teamMap[match.team_b_id];
  const ls = match.live_state;

  return (
    <div className="space-y-4">
      <Link
        to="/matches"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> All Matches
      </Link>

      {/* Match Header */}
      <div className="rounded-2xl border border-white/10 bg-[#0E1813] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-lg font-bold text-white">
            {getMatchHeadline(match, teamA?.name ?? 'Team A', teamB?.name ?? 'Team B')}
          </h1>
          {match.status === 'live' ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-rose-300">
              <Radio className="h-3 w-3" /> Live
            </span>
          ) : (
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-300">
              {match.status}
            </span>
          )}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {[teamA, teamB].map((t, idx) => {
            const tid = idx === 0 ? match.team_a_id : match.team_b_id;
            const inn =
              ls?.innings2?.batting_team_id === tid
                ? ls.innings2
                : ls?.innings1?.batting_team_id === tid
                  ? ls.innings1
                  : null;
            return (
              <div
                key={tid}
                className="flex items-center justify-between rounded-xl border border-white/5 bg-[#070D0A]/70 px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <TeamAvatar
                    name={t?.name ?? 'Team'}
                    shortName={t?.short_name ?? 'TM'}
                    logoUrl={t?.logo_url ?? null}
                    size="sm"
                  />
                  <span className="font-display text-sm font-bold text-white">
                    {t?.name ?? 'Team'}
                  </span>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-emerald-300">
                  {inn ? `${inn.runs}/${inn.wickets} (${formatOvers(inn.legal_balls)})` : 'Yet to bat'}
                </span>
              </div>
            );
          })}
        </div>

        {match.result_text && (
          <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200">
            {match.result_text}
          </div>
        )}
      </div>

      {/* Tabs */}
      {ls?.innings1 && (
        <>
          <div className="inline-flex rounded-xl border border-white/10 bg-[#0E1813] p-1">
            <button
              type="button"
              onClick={() => setTab('scorecard')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === 'scorecard' ? 'bg-emerald-500 text-black' : 'text-slate-300'
              }`}
            >
              Scorecard
            </button>
            <button
              type="button"
              onClick={() => setTab('balls')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === 'balls' ? 'bg-emerald-500 text-black' : 'text-slate-300'
              }`}
            >
              Ball-by-Ball
            </button>
          </div>

          {tab === 'scorecard' ? (
            <div className="space-y-4">
              {ls.innings2 && (
                <FullScorecard
                  innings={ls.innings2}
                  teamMap={teamMap}
                  playerMap={playerMap}
                  oversLimit={match.overs_limit}
                />
              )}
              <FullScorecard
                innings={ls.innings1}
                teamMap={teamMap}
                playerMap={playerMap}
                oversLimit={match.overs_limit}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[#0E1813] p-4 space-y-2">
              {balls.length === 0 ? (
                <p className="text-xs text-slate-400">No balls bowled yet.</p>
              ) : (
                [...balls].reverse().map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#070D0A]/70 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-emerald-300">
                        Inn {b.innings} · {b.over_no}.{b.ball_in_over}
                      </span>
                      <div className="truncate text-slate-300">
                        {playerMap[b.bowler_id ?? '']?.name ?? 'Bowler'} to{' '}
                        {playerMap[b.batsman_id ?? '']?.name ?? 'Batter'}
                        {b.is_wicket && b.dismissal_type
                          ? ` — OUT (${b.dismissal_type})`
                          : ''}
                      </div>
                    </div>
                    <BallPill
                      ball={{
                        label: b.label,
                        kind: b.is_wicket
                          ? 'wicket'
                          : b.extra_type === 'wide'
                            ? 'wide'
                            : b.extra_type === 'noball'
                              ? 'noball'
                              : b.runs_bat === 6
                                ? 'six'
                                : b.runs_bat === 4
                                  ? 'four'
                                  : 'normal',
                      }}
                      compact
                    />
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
