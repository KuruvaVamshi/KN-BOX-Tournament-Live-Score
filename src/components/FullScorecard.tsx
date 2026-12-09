import { calcEconomy, calcRunRate, calcStrikeRate, formatOvers } from '../engine/cricket';
import type { InningsState, Player, Team } from '../types/tournament';
import { PlayerAvatar } from './Avatars';
import { BallPill } from './BallPill';

export function FullScorecard({
  innings,
  teamMap,
  playerMap,
  oversLimit,
}: {
  innings: InningsState;
  teamMap: Record<string, Team>;
  playerMap: Record<string, Player>;
  oversLimit: number;
}) {
  const battingTeam = teamMap[innings.batting_team_id];
  const battingRows = innings.batter_order.map((pid) => innings.batters[pid]).filter(Boolean);
  const bowlingRows = innings.bowler_order.map((pid) => innings.bowlers[pid]).filter(Boolean);

  return (
    <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0E1813] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            Innings {innings.innings_no}
          </span>
          <h3 className="font-display text-lg font-bold text-white">
            {battingTeam?.name ?? 'Batting Team'}
          </h3>
        </div>
        <div className="text-right">
          <div className="font-display text-2xl font-extrabold tabular-nums text-white">
            {innings.runs}/{innings.wickets}
          </div>
          <div className="font-mono text-xs text-slate-400 tabular-nums">
            {formatOvers(innings.legal_balls)}/{oversLimit} ov · RR {calcRunRate(innings.runs, innings.legal_balls)}
          </div>
        </div>
      </div>

      {/* Batting table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
              <th className="py-2 pr-2 font-medium">Batter</th>
              <th className="py-2 px-2 text-right font-medium">R</th>
              <th className="py-2 px-2 text-right font-medium">B</th>
              <th className="py-2 px-2 text-right font-medium">4s</th>
              <th className="py-2 px-2 text-right font-medium">6s</th>
              <th className="py-2 pl-2 text-right font-medium">SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {battingRows.map((b) => {
              const p = playerMap[b.player_id];
              const isCrease =
                b.player_id === innings.striker_id || b.player_id === innings.non_striker_id;
              const isStriker = b.player_id === innings.striker_id;
              return (
                <tr key={b.player_id} className={isCrease && !innings.is_completed ? 'bg-emerald-500/5' : ''}>
                  <td className="py-2.5 pr-2">
                    <div className="flex items-center gap-2">
                      <PlayerAvatar
                        name={p?.name ?? 'Player'}
                        photoUrl={p?.photo_url ?? null}
                        isCaptain={p?.is_captain}
                        size="sm"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 font-semibold text-white">
                          <span>{p?.name ?? 'Player'}</span>
                          {isStriker && !innings.is_completed && (
                            <span className="rounded bg-emerald-500/20 px-1 py-0.5 text-[10px] text-emerald-300">
                              *
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {b.is_out ? b.dismissal_text ?? 'Out' : 'not out'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono font-bold tabular-nums text-white">
                    {b.runs}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-300">
                    {b.balls}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-300">
                    {b.fours}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-300">
                    {b.sixes}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-slate-400">
                    {calcStrikeRate(b.runs, b.balls)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Extras */}
      <div className="flex items-center justify-between rounded-xl bg-[#070D0A]/70 px-3 py-2 text-xs">
        <span className="text-slate-400">Extras</span>
        <span className="font-mono font-semibold text-slate-200 tabular-nums">
          {innings.extras.total} (WD {innings.extras.wides}, NB {innings.extras.no_balls})
        </span>
      </div>

      {/* Fall of wickets */}
      {innings.fall_of_wickets.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Fall of Wickets
          </div>
          <div className="flex flex-wrap gap-1.5">
            {innings.fall_of_wickets.map((fow) => (
              <span
                key={`${fow.wicket_no}-${fow.overs}`}
                className="rounded-lg border border-white/10 bg-[#070D0A]/60 px-2 py-1 text-[11px] text-slate-300 tabular-nums"
              >
                <span className="font-semibold text-rose-300">
                  {fow.runs}-{fow.wicket_no}
                </span>{' '}
                ({playerMap[fow.player_id]?.name ?? 'Batter'}, {fow.overs})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Bowling table */}
      {bowlingRows.length > 0 && (
        <div className="overflow-x-auto pt-1">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-2 font-medium">Bowler</th>
                <th className="py-2 px-2 text-right font-medium">O</th>
                <th className="py-2 px-2 text-right font-medium">R</th>
                <th className="py-2 px-2 text-right font-medium">W</th>
                <th className="py-2 px-2 text-right font-medium">WD</th>
                <th className="py-2 px-2 text-right font-medium">NB</th>
                <th className="py-2 pl-2 text-right font-medium">ECON</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {bowlingRows.map((bw) => {
                const bp = playerMap[bw.player_id];
                return (
                  <tr key={bw.player_id}>
                    <td className="py-2 pr-2 font-semibold text-white">
                      <div className="flex items-center gap-2">
                        <PlayerAvatar
                          name={bp?.name ?? 'Bowler'}
                          photoUrl={bp?.photo_url ?? null}
                          isCaptain={bp?.is_captain}
                          size="sm"
                        />
                        <span>{bp?.name ?? 'Bowler'}</span>
                      </div>
                    </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-300">
                    {formatOvers(bw.legal_balls)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-300">
                    {bw.runs}
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-bold tabular-nums text-emerald-300">
                    {bw.wickets}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-400">
                    {bw.wides}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-400">
                    {bw.no_balls}
                  </td>
                  <td className="py-2 pl-2 text-right font-mono tabular-nums text-slate-400">
                    {calcEconomy(bw.runs, bw.legal_balls)}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Over-by-over summary */}
      {innings.recent_overs.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Completed Overs
          </div>
          <div className="space-y-1.5">
            {innings.recent_overs.map((ov) => (
              <div
                key={ov.over_no}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-[#070D0A]/60 px-3 py-2"
              >
                <div className="text-xs">
                  <span className="font-mono font-bold text-emerald-300">Ov {ov.over_no}</span>
                  <span className="mx-1.5 text-slate-600">·</span>
                  <span className="text-slate-300">
                    {playerMap[ov.bowler_id]?.name ?? 'Bowler'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {ov.balls.map((b, i) => (
                    <BallPill key={i} ball={b} compact />
                  ))}
                  <span className="ml-1.5 font-mono text-xs font-bold text-slate-200 tabular-nums">
                    = {ov.runs}
                    {ov.wickets > 0 ? `/${ov.wickets}w` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
