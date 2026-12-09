import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Radio, Trophy } from 'lucide-react';
import { formatOvers, getMatchHeadline } from '../../engine/cricket';
import {
  fetchTournamentBundle,
  subscribeToMatchesList,
} from '../../services/tournamentStore';
import type { Match, MatchStatus, Team } from '../../types/tournament';
import { TeamAvatar } from '../../components/Avatars';

export function MatchesPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [filter, setFilter] = useState<'all' | MatchStatus>('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const bundle = await fetchTournamentBundle();
      setTeams(bundle.teams);
      setMatches(bundle.matches);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    return subscribeToMatchesList(load);
  }, [load]);

  const teamMap = useMemo(
    () => Object.fromEntries(teams.map((t) => [t.id, t])),
    [teams]
  );

  const counts = useMemo(
    () => ({
      all: matches.length,
      live: matches.filter((m) => m.status === 'live').length,
      upcoming: matches.filter((m) => m.status === 'upcoming').length,
      completed: matches.filter((m) => m.status === 'completed').length,
    }),
    [matches]
  );

  const filtered = useMemo(() => {
    const list = filter === 'all' ? matches : matches.filter((m) => m.status === filter);
    return [...list].sort((a, b) => {
      const rank = { live: 0, upcoming: 1, completed: 2 };
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return a.match_number - b.match_number;
    });
  }, [matches, filter]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Tournament Matches
        </h1>
        <p className="text-xs text-slate-400">
          Tap any match to inspect its full scorecard and ball-by-ball summary.
        </p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['all', `All (${counts.all})`],
            ['live', `Live (${counts.live})`],
            ['upcoming', `Upcoming (${counts.upcoming})`],
            ['completed', `Completed (${counts.completed})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === key
                ? 'border-emerald-400/50 bg-emerald-500 text-black'
                : 'border-white/10 bg-[#0E1813] text-slate-300 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-28 rounded-2xl bg-[#0E1813] animate-pulse" />
          <div className="h-28 rounded-2xl bg-[#0E1813] animate-pulse" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0E1813] p-8 text-center text-sm text-slate-400">
          No {filter === 'all' ? '' : filter} matches right now.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((match) => {
            const teamA = teamMap[match.team_a_id];
            const teamB = teamMap[match.team_b_id];
            const inn1 = match.live_state?.innings1;
            const inn2 = match.live_state?.innings2;

            const scoreForTeam = (teamId: string) => {
              const found =
                inn2?.batting_team_id === teamId
                  ? inn2
                  : inn1?.batting_team_id === teamId
                    ? inn1
                    : null;
              if (!found) return null;
              return `${found.runs}/${found.wickets} (${formatOvers(found.legal_balls)})`;
            };

            return (
              <Link
                key={match.id}
                to={`/matches/${match.id}`}
                className="block rounded-2xl border border-white/10 bg-[#0E1813] p-4 card-hover"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-300">
                    {getMatchHeadline(
                      match,
                      teamA?.short_name ?? 'A',
                      teamB?.short_name ?? 'B'
                    )}{' '}
                    · {match.overs_limit} Overs
                  </span>
                  {match.status === 'live' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-300 border border-rose-500/30">
                      <Radio className="h-3 w-3" /> Live
                    </span>
                  ) : match.status === 'completed' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300 border border-emerald-500/30">
                      <Trophy className="h-3 w-3" /> Result
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-300 border border-sky-500/30">
                      <Calendar className="h-3 w-3" /> Upcoming
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-2">
                  {[teamA, teamB].map((team, idx) => {
                    const tid = idx === 0 ? match.team_a_id : match.team_b_id;
                    const sc = scoreForTeam(tid);
                    const isWinner = match.winner_id === tid;
                    return (
                      <div key={tid} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <TeamAvatar
                            name={team?.name ?? 'Team'}
                            shortName={team?.short_name ?? 'TM'}
                            logoUrl={team?.logo_url ?? null}
                            size="sm"
                          />
                          <span
                            className={`truncate text-sm font-bold ${
                              isWinner ? 'text-emerald-300' : 'text-white'
                            }`}
                          >
                            {team?.name ?? 'Team'}
                          </span>
                        </div>
                        <span className="font-mono text-sm font-bold tabular-nums text-slate-200">
                          {sc ?? '—'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5 text-xs">
                  <span className="font-medium text-emerald-300">
                    {match.result_text ||
                      (match.status === 'live'
                        ? 'Match in progress — tap for live scorecard'
                        : match.scheduled_at
                          ? `Scheduled: ${new Date(match.scheduled_at).toLocaleString([], {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}`
                          : 'Fixture scheduled')}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
