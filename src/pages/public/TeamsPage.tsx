import { useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { fetchTournamentBundle } from '../../services/tournamentStore';
import type { Player, Team } from '../../types/tournament';
import { PlayerAvatar, RoleBadge, TeamAvatar } from '../../components/Avatars';
import { StadiumMatchdayBanner } from '../../components/CricketArt';

export function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTournamentBundle()
      .then((b) => {
        setTeams(b.teams);
        setPlayers(b.players);
      })
      .finally(() => setLoading(false));
  }, []);

  const playersByTeam = useMemo(() => {
    const grouped: Record<string, Player[]> = {};
    for (const p of players) {
      if (!grouped[p.team_id]) grouped[p.team_id] = [];
      grouped[p.team_id].push(p);
    }
    return grouped;
  }, [players]);

  return (
    <div className="space-y-4">
      <StadiumMatchdayBanner
        title="Teams & Playing Squads"
        subtitle="Participating squads for KN Box Cricket Tournament"
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-48 rounded-2xl bg-[#0E1813] animate-pulse" />
          <div className="h-48 rounded-2xl bg-[#0E1813] animate-pulse" />
        </div>
      ) : teams.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0E1813] p-8 text-center text-sm text-slate-400">
          <Users className="mx-auto mb-2 h-8 w-8 text-slate-500" />
          No teams added yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {teams.map((team) => {
            const squad = playersByTeam[team.id] ?? [];
            return (
              <div
                key={team.id}
                style={{ backgroundColor: 'var(--turf-card)' }}
                className="relative overflow-hidden rounded-2xl border border-white/15 p-4 space-y-3 card-hover shadow-lg"
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-400"
                />
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <TeamAvatar
                      name={team.name}
                      shortName={team.short_name}
                      logoUrl={team.logo_url}
                      size="md"
                    />
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-base font-bold text-white">
                        {team.name}
                      </h2>
                      <div className="font-mono text-[11px] text-emerald-400">
                        {team.short_name} · {squad.length}{' '}
                        {squad.length === 1 ? 'player' : 'players'}
                      </div>
                    </div>
                  </div>
                </div>

                {squad.length === 0 ? (
                  <p className="text-xs text-slate-500">No players registered yet.</p>
                ) : (
                  <div className="space-y-2">
                    {squad.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar
                            name={p.name}
                            photoUrl={p.photo_url}
                            isCaptain={p.is_captain}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 truncate text-sm font-bold text-white">
                              <span className="truncate">{p.name}</span>
                              {p.is_captain && (
                                <span className="rounded bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                  Captain
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <RoleBadge role={p.role} />
                              {p.jersey_number !== null && (
                                <span className="font-mono text-[10px] text-slate-400">
                                  #{p.jersey_number}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
