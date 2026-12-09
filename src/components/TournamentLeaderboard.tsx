import { Award, Flame, Zap } from 'lucide-react';
import { calcStrikeRate, formatOvers } from '../engine/cricket';
import type { Match, Player, Team } from '../types/tournament';
import { PlayerAvatar } from './Avatars';

interface BatterAgg {
  playerId: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
}

interface BowlerAgg {
  playerId: string;
  wickets: number;
  runs: number;
  legalBalls: number;
}

export function TournamentLeaderboard({
  matches,
  players,
  teams,
}: {
  matches: Match[];
  players: Player[];
  teams: Team[];
}) {
  const playerMap = Object.fromEntries(players.map((p) => [p.id, p]));
  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t]));

  const batTotals: Record<string, BatterAgg> = {};
  const bowlTotals: Record<string, BowlerAgg> = {};

  for (const m of matches) {
    const inns = [m.live_state?.innings1, m.live_state?.innings2];
    for (const inn of inns) {
      if (!inn) continue;
      for (const b of Object.values(inn.batters ?? {})) {
        if (!batTotals[b.player_id]) {
          batTotals[b.player_id] = {
            playerId: b.player_id,
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
          };
        }
        batTotals[b.player_id].runs += b.runs;
        batTotals[b.player_id].balls += b.balls;
        batTotals[b.player_id].fours += b.fours;
        batTotals[b.player_id].sixes += b.sixes;
      }

      for (const bw of Object.values(inn.bowlers ?? {})) {
        if (!bowlTotals[bw.player_id]) {
          bowlTotals[bw.player_id] = {
            playerId: bw.player_id,
            wickets: 0,
            runs: 0,
            legalBalls: 0,
          };
        }
        bowlTotals[bw.player_id].wickets += bw.wickets;
        bowlTotals[bw.player_id].runs += bw.runs;
        bowlTotals[bw.player_id].legalBalls += bw.legal_balls;
      }
    }
  }

  const topBatters = Object.values(batTotals)
    .filter((b) => b.runs > 0 && playerMap[b.playerId])
    .sort((a, b) => b.runs - a.runs || a.balls - b.balls)
    .slice(0, 3);

  const topBowlers = Object.values(bowlTotals)
    .filter((b) => b.wickets > 0 && playerMap[b.playerId])
    .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)
    .slice(0, 3);

  const topSixers = Object.values(batTotals)
    .filter((b) => b.sixes > 0 && playerMap[b.playerId])
    .sort((a, b) => b.sixes - a.sixes || b.runs - a.runs)
    .slice(0, 3);

  if (topBatters.length === 0 && topBowlers.length === 0 && topSixers.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-extrabold text-white">
          Tournament Leaders
        </h2>
        <span className="text-[11px] font-medium text-emerald-300">
          Live Tournament Caps
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {/* Orange Cap */}
        <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-b from-amber-500/12 to-black/40 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
            <Award className="h-4 w-4" /> Orange Cap · Runs
          </div>
          <div className="mt-2.5 space-y-2">
            {topBatters.length === 0 ? (
              <p className="text-xs text-slate-400">No runs scored yet.</p>
            ) : (
              topBatters.map((b, idx) => {
                const p = playerMap[b.playerId];
                const t = p ? teamMap[p.team_id] : null;
                return (
                  <div
                    key={b.playerId}
                    className="flex items-center justify-between gap-2 rounded-xl bg-black/35 px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold text-amber-300">
                        #{idx + 1}
                      </span>
                      <PlayerAvatar
                        name={p.name}
                        photoUrl={p.photo_url}
                        isCaptain={p.is_captain}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {t?.short_name ?? '—'} · SR {calcStrikeRate(b.runs, b.balls)}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">
                      {b.runs}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Purple Cap */}
        <div className="rounded-2xl border border-purple-500/30 bg-gradient-to-b from-purple-500/12 to-black/40 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-purple-300">
            <Zap className="h-4 w-4" /> Purple Cap · Wickets
          </div>
          <div className="mt-2.5 space-y-2">
            {topBowlers.length === 0 ? (
              <p className="text-xs text-slate-400">No wickets taken yet.</p>
            ) : (
              topBowlers.map((b, idx) => {
                const p = playerMap[b.playerId];
                const t = p ? teamMap[p.team_id] : null;
                return (
                  <div
                    key={b.playerId}
                    className="flex items-center justify-between gap-2 rounded-xl bg-black/35 px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold text-purple-300">
                        #{idx + 1}
                      </span>
                      <PlayerAvatar
                        name={p.name}
                        photoUrl={p.photo_url}
                        isCaptain={p.is_captain}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {t?.short_name ?? '—'} · {formatOvers(b.legalBalls)} ov
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-extrabold text-purple-300 tabular-nums">
                      {b.wickets}W
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Sixes King */}
        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-emerald-500/12 to-black/40 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
            <Flame className="h-4 w-4" /> Sixes King · Roof Hits
          </div>
          <div className="mt-2.5 space-y-2">
            {topSixers.length === 0 ? (
              <p className="text-xs text-slate-400">Waiting for the first six!</p>
            ) : (
              topSixers.map((b, idx) => {
                const p = playerMap[b.playerId];
                const t = p ? teamMap[p.team_id] : null;
                return (
                  <div
                    key={b.playerId}
                    className="flex items-center justify-between gap-2 rounded-xl bg-black/35 px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold text-emerald-300">
                        #{idx + 1}
                      </span>
                      <PlayerAvatar
                        name={p.name}
                        photoUrl={p.photo_url}
                        isCaptain={p.is_captain}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {t?.short_name ?? '—'} · {b.runs} runs
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-extrabold text-emerald-300 tabular-nums">
                      {b.sixes}×6
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
