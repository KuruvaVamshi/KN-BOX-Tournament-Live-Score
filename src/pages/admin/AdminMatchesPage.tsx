import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Plus, Radio, Trash2, Trophy } from 'lucide-react';
import { formatOvers, getMatchHeadline } from '../../engine/cricket';
import {
  createMatch,
  deleteMatch,
  fetchTournamentBundle,
} from '../../services/tournamentStore';
import type { Match, Team } from '../../types/tournament';
import { TeamAvatar } from '../../components/Avatars';
import {
  alertError,
  alertWarning,
  confirmAction,
  toastSuccess,
} from '../../utils/sweetAlert';

export function AdminMatchesPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New match form
  const [teamAId, setTeamAId] = useState('');
  const [teamBId, setTeamBId] = useState('');
  const [oversLimit, setOversLimit] = useState(6);
  const [title, setTitle] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const bundle = await fetchTournamentBundle();
      setTeams(bundle.teams);
      setMatches(bundle.matches);
      if (bundle.teams.length >= 2) {
        setTeamAId((prev) => prev || bundle.teams[0].id);
        setTeamBId((prev) => prev || bundle.teams[1].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const teamMap = useMemo(
    () => Object.fromEntries(teams.map((t) => [t.id, t])),
    [teams]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamAId || !teamBId || teamAId === teamBId) {
      await alertWarning('Select Different Teams', 'Team A and Team B must be different.');
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const nextNum =
        matches.reduce((max, m) => Math.max(max, m.match_number), 0) + 1;
      await createMatch({
        match_number: nextNum,
        title: title.trim() || undefined,
        team_a_id: teamAId,
        team_b_id: teamBId,
        overs_limit: oversLimit,
      });
      setTitle('');
      await load();
      toastSuccess('Match scheduled!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create match';
      setError(msg);
      alertError('Could Not Schedule Match', msg);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (match: Match) => {
    const ok = await confirmAction({
      title: 'Delete this match?',
      text: 'This removes the fixture and all ball-by-ball history.',
      confirmText: 'Yes, Delete Match',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteMatch(match.id);
      await load();
      toastSuccess('Match deleted');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete match';
      setError(msg);
      alertError('Delete Failed', msg);
    }
  };

  const orderedMatches = useMemo(() => {
    const rank = { live: 0, upcoming: 1, completed: 2 };
    return [...matches].sort((a, b) => {
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return a.match_number - b.match_number;
    });
  }, [matches]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Matches & Live Scoring
        </h1>
        <p className="text-xs text-slate-400">
          Schedule fixtures manually and open the phone-ready live scoring console.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Manual Match Creation */}
      <section className="rounded-2xl border border-white/10 bg-[#0E1813] p-4">
        <h2 className="font-display text-base font-bold text-white">
          Create New Match
        </h2>
        {teams.length < 2 ? (
          <div className="mt-2 text-xs text-slate-400">
            You need at least 2 teams before creating a match.{' '}
            <Link to="/admin/teams" className="text-emerald-400 underline">
              Go to Teams & Players
            </Link>
          </div>
        ) : (
          <form onSubmit={handleCreate} className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Team A
                </label>
                <select
                  value={teamAId}
                  onChange={(e) => setTeamAId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070D0A] px-3 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.short_name})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Team B
                </label>
                <select
                  value={teamBId}
                  onChange={(e) => setTeamBId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070D0A] px-3 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.short_name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Overs per Innings
                </label>
                <div className="mt-1 flex items-center gap-1.5">
                  {[4, 6, 8, 10].map((ov) => (
                    <button
                      key={ov}
                      type="button"
                      onClick={() => setOversLimit(ov)}
                      className={`rounded-lg border px-2.5 py-2 font-mono text-xs font-bold ${
                        oversLimit === ov
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                          : 'border-white/10 bg-[#070D0A] text-slate-300'
                      }`}
                    >
                      {ov}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={oversLimit}
                    onChange={(e) =>
                      setOversLimit(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-16 rounded-lg border border-white/10 bg-[#070D0A] px-2.5 py-2 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Match Label (Optional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Match 3 — Semi-Final"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070D0A] px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-black tap-feedback hover:bg-emerald-400 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {creating ? 'Creating...' : 'Schedule Match'}
            </button>
          </form>
        )}
      </section>

      {/* Matches List */}
      <section className="space-y-3">
        {loading ? (
          <div className="h-36 rounded-2xl bg-[#0E1813] animate-pulse" />
        ) : orderedMatches.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0E1813] p-6 text-center text-xs text-slate-400">
            No matches scheduled yet.
          </div>
        ) : (
          orderedMatches.map((m) => {
            const ta = teamMap[m.team_a_id];
            const tb = teamMap[m.team_b_id];
            const inn1 = m.live_state?.innings1;
            const inn2 = m.live_state?.innings2;

            return (
              <div
                key={m.id}
                className="rounded-2xl border border-white/10 bg-[#0E1813] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-300">
                    {getMatchHeadline(m, ta?.short_name ?? 'A', tb?.short_name ?? 'B')} ·{' '}
                    {m.overs_limit} Overs
                  </div>
                  {m.status === 'live' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-rose-300">
                      <Radio className="h-3 w-3" /> Live
                    </span>
                  ) : m.status === 'completed' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                      <Trophy className="h-3 w-3" /> Completed
                    </span>
                  ) : (
                    <span className="rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-sky-300">
                      Upcoming
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <TeamAvatar
                      name={ta?.name ?? 'Team A'}
                      shortName={ta?.short_name ?? 'TA'}
                      logoUrl={ta?.logo_url ?? null}
                      size="sm"
                    />
                    <span className="font-display text-sm font-bold text-white">
                      {ta?.name ?? 'Team A'}
                    </span>
                    <span className="text-xs text-slate-500">vs</span>
                    <TeamAvatar
                      name={tb?.name ?? 'Team B'}
                      shortName={tb?.short_name ?? 'TB'}
                      logoUrl={tb?.logo_url ?? null}
                      size="sm"
                    />
                    <span className="font-display text-sm font-bold text-white">
                      {tb?.name ?? 'Team B'}
                    </span>
                  </div>

                  {(inn1 || inn2) && (
                    <div className="font-mono text-xs text-emerald-300 tabular-nums">
                      {inn1 && `${teamMap[inn1.batting_team_id]?.short_name}: ${inn1.runs}/${inn1.wickets} (${formatOvers(inn1.legal_balls)})`}
                      {inn2 && ` · ${teamMap[inn2.batting_team_id]?.short_name}: ${inn2.runs}/${inn2.wickets} (${formatOvers(inn2.legal_balls)})`}
                    </div>
                  )}
                </div>

                {m.result_text && (
                  <div className="text-xs font-semibold text-emerald-300">
                    {m.result_text}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2.5">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/admin/score/${m.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-black tap-feedback hover:bg-emerald-400"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {m.status === 'upcoming'
                        ? 'Toss & Start Match'
                        : m.status === 'live'
                          ? 'Resume Live Scoring'
                          : 'Open Console / Undo'}
                    </Link>
                    <Link
                      to={`/matches/${m.id}`}
                      className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                    >
                      Public Card
                    </Link>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(m)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                    aria-label="Delete match"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
