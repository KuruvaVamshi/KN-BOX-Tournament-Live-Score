import type {
  BallChip,
  BallEvent,
  BallInput,
  BatterLine,
  BowlerLine,
  DismissalType,
  InningsState,
  LiveState,
  Match,
  MatchStatus,
} from '../types/tournament';

export function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function calcRunRate(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return ((runs * 6) / legalBalls).toFixed(2);
}

export function calcStrikeRate(runs: number, balls: number): string {
  if (balls <= 0) return '0.0';
  return ((runs * 100) / balls).toFixed(1);
}

export function calcEconomy(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return ((runs * 6) / legalBalls).toFixed(2);
}

export function getActiveInnings(state: LiveState | null | undefined): InningsState | null {
  if (!state || state.phase === 'not_started') return null;
  return state.current_innings === 2 ? state.innings2 : state.innings1;
}

export function emptyLiveState(oversLimit: number): LiveState {
  return {
    seq: 0,
    phase: 'not_started',
    overs_limit: oversLimit,
    current_innings: 1,
    target: null,
    innings1: null,
    innings2: null,
  };
}

function createBatter(playerId: string): BatterLine {
  return {
    player_id: playerId,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    is_out: false,
    dismissal_text: null,
  };
}

function createBowler(playerId: string): BowlerLine {
  return {
    player_id: playerId,
    legal_balls: 0,
    runs: 0,
    wickets: 0,
    wides: 0,
    no_balls: 0,
  };
}

function createInningsState(
  inningsNo: 1 | 2,
  battingTeamId: string,
  bowlingTeamId: string,
  strikerId: string,
  nonStrikerId: string | null,
  bowlerId: string
): InningsState {
  const batters: Record<string, BatterLine> = {
    [strikerId]: createBatter(strikerId),
  };
  const batterOrder = [strikerId];
  if (nonStrikerId && nonStrikerId !== strikerId) {
    batters[nonStrikerId] = createBatter(nonStrikerId);
    batterOrder.push(nonStrikerId);
  }

  return {
    innings_no: inningsNo,
    batting_team_id: battingTeamId,
    bowling_team_id: bowlingTeamId,
    runs: 0,
    wickets: 0,
    legal_balls: 0,
    extras: { total: 0, wides: 0, no_balls: 0 },
    striker_id: strikerId,
    non_striker_id: nonStrikerId,
    bowler_id: bowlerId,
    last_bowler_id: null,
    batters,
    batter_order: batterOrder,
    bowlers: {
      [bowlerId]: createBowler(bowlerId),
    },
    bowler_order: [bowlerId],
    current_over_balls: [],
    recent_overs: [],
    fall_of_wickets: [],
    needs_next_batsman: false,
    needs_next_bowler: false,
    is_completed: false,
  };
}

export function startMatchInnings1(params: {
  prevState: LiveState;
  oversLimit: number;
  battingTeamId: string;
  bowlingTeamId: string;
  strikerId: string;
  nonStrikerId: string | null;
  bowlerId: string;
}): LiveState {
  return {
    seq: (params.prevState?.seq ?? 0) + 1,
    phase: 'playing',
    overs_limit: params.oversLimit,
    current_innings: 1,
    target: null,
    innings1: createInningsState(
      1,
      params.battingTeamId,
      params.bowlingTeamId,
      params.strikerId,
      params.nonStrikerId,
      params.bowlerId
    ),
    innings2: null,
  };
}

export function startInnings2(params: {
  prevState: LiveState;
  strikerId: string;
  nonStrikerId: string | null;
  bowlerId: string;
}): LiveState {
  if (!params.prevState.innings1) {
    throw new Error('Cannot start 2nd innings before 1st innings exists');
  }
  const inn1 = params.prevState.innings1;
  return {
    ...params.prevState,
    seq: params.prevState.seq + 1,
    phase: 'playing',
    current_innings: 2,
    target: inn1.runs + 1,
    innings1: {
      ...inn1,
      is_completed: true,
      needs_next_batsman: false,
      needs_next_bowler: false,
    },
    innings2: createInningsState(
      2,
      inn1.bowling_team_id,
      inn1.batting_team_id,
      params.strikerId,
      params.nonStrikerId,
      params.bowlerId
    ),
  };
}

export function swapStrike(state: LiveState): LiveState {
  const active = getActiveInnings(state);
  if (!active || state.phase !== 'playing') return state;
  if (!active.striker_id || !active.non_striker_id) return state;

  const updated: InningsState = {
    ...active,
    striker_id: active.non_striker_id,
    non_striker_id: active.striker_id,
  };

  return patchActiveInnings(state, updated, state.seq + 1);
}

export function selectNextBatsman(
  state: LiveState,
  nextBatsmanId: string | null
): LiveState {
  const active = getActiveInnings(state);
  if (!active) return state;

  // Null means Last Man Standing (continue solo without adding another batter)
  if (!nextBatsmanId) {
    const promotedStriker = active.striker_id ?? active.non_striker_id;
    const updated: InningsState = {
      ...active,
      striker_id: promotedStriker,
      non_striker_id: null,
      needs_next_batsman: false,
    };
    return patchActiveInnings(state, updated, state.seq + 1);
  }

  const batters = { ...active.batters };
  const batterOrder = [...active.batter_order];
  if (!batters[nextBatsmanId]) {
    batters[nextBatsmanId] = createBatter(nextBatsmanId);
    batterOrder.push(nextBatsmanId);
  }

  let strikerId = active.striker_id;
  let nonStrikerId = active.non_striker_id;
  if (!strikerId) {
    strikerId = nextBatsmanId;
  } else if (!nonStrikerId) {
    nonStrikerId = nextBatsmanId;
  }

  const updated: InningsState = {
    ...active,
    striker_id: strikerId,
    non_striker_id: nonStrikerId,
    batters,
    batter_order: batterOrder,
    needs_next_batsman: false,
  };

  return patchActiveInnings(state, updated, state.seq + 1);
}

export function selectNextBowler(state: LiveState, bowlerId: string): LiveState {
  const active = getActiveInnings(state);
  if (!active) return state;

  const bowlers = { ...active.bowlers };
  const bowlerOrder = [...active.bowler_order];
  if (!bowlers[bowlerId]) {
    bowlers[bowlerId] = createBowler(bowlerId);
    bowlerOrder.push(bowlerId);
  }

  const updated: InningsState = {
    ...active,
    bowler_id: bowlerId,
    current_over_balls: [],
    bowlers,
    bowler_order: bowlerOrder,
    needs_next_bowler: false,
  };

  return patchActiveInnings(state, updated, state.seq + 1);
}

export function endCurrentInnings(
  state: LiveState,
  teamsInfo: {
    teamAId: string;
    teamAName: string;
    teamBId: string;
    teamBName: string;
    battingSquadSize?: number;
  }
): {
  nextState: LiveState;
  nextStatus: MatchStatus;
  winnerId: string | null;
  resultText: string | null;
} {
  const active = getActiveInnings(state);
  if (!active) {
    throw new Error('No active innings to end');
  }

  const closedInnings: InningsState = {
    ...active,
    is_completed: true,
    needs_next_batsman: false,
    needs_next_bowler: false,
  };

  if (state.current_innings === 1) {
    return {
      nextState: {
        ...state,
        seq: state.seq + 1,
        phase: 'innings_break',
        target: closedInnings.runs + 1,
        innings1: closedInnings,
      },
      nextStatus: 'live',
      winnerId: null,
      resultText: null,
    };
  }

  const inn1 = state.innings1!;
  const outcome = computeMatchResult(
    inn1,
    closedInnings,
    teamsInfo
  );

  return {
    nextState: {
      ...state,
      seq: state.seq + 1,
      phase: 'completed',
      innings2: closedInnings,
    },
    nextStatus: 'completed',
    winnerId: outcome.winnerId,
    resultText: outcome.resultText,
  };
}

function patchActiveInnings(
  state: LiveState,
  updatedInnings: InningsState,
  nextSeq: number
): LiveState {
  return {
    ...state,
    seq: nextSeq,
    innings1: state.current_innings === 1 ? updatedInnings : state.innings1,
    innings2: state.current_innings === 2 ? updatedInnings : state.innings2,
  };
}

function getTeamName(
  teamId: string,
  info: { teamAId: string; teamAName: string; teamBId: string; teamBName: string }
): string {
  return teamId === info.teamAId ? info.teamAName : info.teamBName;
}

export function computeMatchResult(
  innings1: InningsState,
  innings2: InningsState,
  teamsInfo: {
    teamAId: string;
    teamAName: string;
    teamBId: string;
    teamBName: string;
    battingSquadSize?: number;
  }
): { winnerId: string | null; resultText: string } {
  const team1Name = getTeamName(innings1.batting_team_id, teamsInfo);
  const team2Name = getTeamName(innings2.batting_team_id, teamsInfo);

  if (innings2.runs > innings1.runs) {
    const squadSize = teamsInfo.battingSquadSize ?? Math.max(innings2.batter_order.length, 2);
    const maxWickets = Math.max(1, squadSize - 1);
    const wicketsLeft = Math.max(1, maxWickets - innings2.wickets);
    return {
      winnerId: innings2.batting_team_id,
      resultText: `${team2Name} won by ${wicketsLeft} ${wicketsLeft === 1 ? 'wicket' : 'wickets'}`,
    };
  }

  if (innings1.runs > innings2.runs) {
    const margin = innings1.runs - innings2.runs;
    return {
      winnerId: innings1.batting_team_id,
      resultText: `${team1Name} won by ${margin} ${margin === 1 ? 'run' : 'runs'}`,
    };
  }

  return {
    winnerId: null,
    resultText: 'Match Tied',
  };
}

function isBowlerWicket(type: DismissalType | null | undefined): boolean {
  if (!type) return false;
  return type !== 'Run Out' && type !== 'Retired';
}

function buildBallLabel(
  runsBat: number,
  extraType: 'wide' | 'noball' | null,
  wideExtraRuns: number,
  isWicket: boolean
): BallChip {
  if (extraType === 'wide') {
    const totalWide = 1 + wideExtraRuns;
    const suffix = isWicket ? '+W' : '';
    return {
      label: totalWide > 1 ? `WD+${wideExtraRuns}${suffix}` : `WD${suffix}`,
      kind: isWicket ? 'wicket' : 'wide',
    };
  }

  if (extraType === 'noball') {
    const parts = ['NB'];
    if (runsBat > 0) parts.push(`${runsBat}`);
    if (isWicket) parts.push('W');
    return {
      label: parts.join('+'),
      kind: isWicket ? 'wicket' : 'noball',
    };
  }

  if (isWicket) {
    return {
      label: runsBat > 0 ? `W+${runsBat}` : 'W',
      kind: 'wicket',
    };
  }

  if (runsBat === 4) return { label: '4', kind: 'four' };
  if (runsBat === 6) return { label: '6', kind: 'six' };
  return { label: String(runsBat), kind: 'normal' };
}

export interface ApplyBallResult {
  nextState: LiveState;
  nextStatus: MatchStatus;
  winnerId: string | null;
  resultText: string | null;
  event: Omit<BallEvent, 'id' | 'match_id' | 'created_at' | 'client_ball_id'>;
}

export function applyBall(
  state: LiveState,
  input: BallInput,
  teamsInfo: {
    teamAId: string;
    teamAName: string;
    teamBId: string;
    teamBName: string;
    battingSquadSize?: number;
  }
): ApplyBallResult {
  const active = getActiveInnings(state);
  if (!active || state.phase !== 'playing') {
    throw new Error('Match is not currently live in a playable state');
  }
  if (active.needs_next_batsman) {
    throw new Error('Select the next batsman before scoring the next ball');
  }
  if (active.needs_next_bowler) {
    throw new Error('Select the next bowler before starting the new over');
  }
  if (!active.striker_id || !active.bowler_id) {
    throw new Error('Striker and bowler must be selected');
  }

  const extraType = input.extraType ?? null;
  const wideExtraRuns = extraType === 'wide' ? Math.max(0, input.wideExtraRuns ?? 0) : 0;
  const runsBat = extraType === 'wide' ? 0 : Math.max(0, input.runsBat ?? 0);
  const extraRuns = extraType === 'wide' ? 1 + wideExtraRuns : extraType === 'noball' ? 1 : 0;
  const isLegalBall = extraType === null;
  const totalRunsOnBall = runsBat + extraRuns;

  const isWicket = Boolean(input.isWicket);
  const dismissalType: DismissalType | null = isWicket ? input.dismissalType ?? 'Bowled' : null;
  const dismissedPlayerId = isWicket
    ? input.dismissedPlayerId ?? active.striker_id
    : null;

  const overNo = Math.floor(active.legal_balls / 6) + 1;
  const ballInOver = (active.legal_balls % 6) + (isLegalBall ? 1 : 0);

  // If starting fresh over after a completed over, reset current_over_balls
  const baseOverBalls =
    active.legal_balls > 0 && active.legal_balls % 6 === 0 && active.current_over_balls.length >= 6
      ? []
      : active.current_over_balls;

  const chip = buildBallLabel(runsBat, extraType, wideExtraRuns, isWicket);
  const nextOverBalls = [...baseOverBalls, chip];

  const batters: Record<string, BatterLine> = { ...active.batters };
  const prevStriker = batters[active.striker_id] ?? createBatter(active.striker_id);
  const updatedStriker: BatterLine = {
    ...prevStriker,
    runs: prevStriker.runs + runsBat,
    balls: prevStriker.balls + (extraType === 'wide' ? 0 : 1),
    fours: prevStriker.fours + (runsBat === 4 ? 1 : 0),
    sixes: prevStriker.sixes + (runsBat === 6 ? 1 : 0),
  };
  batters[active.striker_id] = updatedStriker;

  if (isWicket && dismissedPlayerId) {
    const outBatter = batters[dismissedPlayerId] ?? createBatter(dismissedPlayerId);
    batters[dismissedPlayerId] = {
      ...outBatter,
      is_out: true,
      dismissal_text: dismissalType ?? 'Out',
    };
  }

  const bowlers: Record<string, BowlerLine> = { ...active.bowlers };
  const prevBowler = bowlers[active.bowler_id] ?? createBowler(active.bowler_id);
  bowlers[active.bowler_id] = {
    ...prevBowler,
    legal_balls: prevBowler.legal_balls + (isLegalBall ? 1 : 0),
    runs: prevBowler.runs + totalRunsOnBall,
    wickets: prevBowler.wickets + (isWicket && isBowlerWicket(dismissalType) ? 1 : 0),
    wides: prevBowler.wides + (extraType === 'wide' ? 1 : 0),
    no_balls: prevBowler.no_balls + (extraType === 'noball' ? 1 : 0),
  };

  const nextLegalBalls = active.legal_balls + (isLegalBall ? 1 : 0);
  const nextRuns = active.runs + totalRunsOnBall;
  const nextWickets = active.wickets + (isWicket ? 1 : 0);

  // Strike rotation from runs completed between wickets
  const physicalRunsCrossed = runsBat + wideExtraRuns;
  let nextStrikerId: string | null = active.striker_id;
  let nextNonStrikerId: string | null = active.non_striker_id;

  if (physicalRunsCrossed % 2 === 1 && nextNonStrikerId) {
    const temp = nextStrikerId;
    nextStrikerId = nextNonStrikerId;
    nextNonStrikerId = temp;
  }

  // Remove dismissed player from crease
  if (isWicket && dismissedPlayerId) {
    if (dismissedPlayerId === nextStrikerId) {
      nextStrikerId = null;
    } else if (dismissedPlayerId === nextNonStrikerId) {
      nextNonStrikerId = null;
    }
  }

  const overFinished = isLegalBall && nextLegalBalls % 6 === 0;
  const maxLegalBalls = state.overs_limit * 6;
  const oversExhausted = nextLegalBalls >= maxLegalBalls;

  // End-of-over strike rotation (skip swap if solo Last Man Standing)
  if (overFinished && (nextStrikerId && nextNonStrikerId || isWicket)) {
    const temp = nextStrikerId;
    nextStrikerId = nextNonStrikerId;
    nextNonStrikerId = temp;
  }

  const fallOfWickets = [...active.fall_of_wickets];
  if (isWicket && dismissedPlayerId) {
    fallOfWickets.push({
      wicket_no: nextWickets,
      runs: nextRuns,
      overs: formatOvers(nextLegalBalls),
      player_id: dismissedPlayerId,
      dismissal: dismissalType ?? 'Out',
    });
  }

  const recentOvers = [...active.recent_overs];
  if (overFinished) {
    const overRuns = nextOverBalls.reduce((sum, b) => {
      if (b.label.startsWith('WD')) {
        const extra = b.label.includes('+') ? parseInt(b.label.split('+')[1], 10) || 0 : 0;
        return sum + 1 + extra;
      }
      if (b.label.startsWith('NB')) {
        const parts = b.label.split('+').slice(1);
        const bat = parts.find((p) => /^\d+$/.test(p));
        return sum + 1 + (bat ? parseInt(bat, 10) : 0);
      }
      if (b.label.startsWith('W+')) {
        return sum + (parseInt(b.label.split('+')[1], 10) || 0);
      }
      if (b.label === 'W') return sum;
      return sum + (parseInt(b.label, 10) || 0);
    }, 0);
    const overWickets = nextOverBalls.filter((b) => b.kind === 'wicket').length;
    recentOvers.push({
      over_no: Math.floor(nextLegalBalls / 6),
      bowler_id: active.bowler_id,
      runs: overRuns,
      wickets: overWickets,
      balls: nextOverBalls,
    });
  }

  const chasedTarget =
    state.current_innings === 2 &&
    state.target !== null &&
    nextRuns >= state.target;

  const inningsEndedByOvers = oversExhausted;
  const inningsCompleted = chasedTarget || inningsEndedByOvers;

  // Both batters out (e.g. Last Man Standing bowled out)
  const noBattersAtCrease = !nextStrikerId && !nextNonStrikerId;
  const finalInningsCompleted = inningsCompleted || noBattersAtCrease;

  const updatedInnings: InningsState = {
    ...active,
    runs: nextRuns,
    wickets: nextWickets,
    legal_balls: nextLegalBalls,
    extras: {
      total: active.extras.total + extraRuns,
      wides: active.extras.wides + (extraType === 'wide' ? extraRuns : 0),
      no_balls: active.extras.no_balls + (extraType === 'noball' ? extraRuns : 0),
    },
    striker_id: nextStrikerId,
    non_striker_id: nextNonStrikerId,
    last_bowler_id: overFinished ? active.bowler_id : active.last_bowler_id,
    batters,
    bowlers,
    current_over_balls: nextOverBalls,
    recent_overs: recentOvers,
    fall_of_wickets: fallOfWickets,
    needs_next_batsman: isWicket && !finalInningsCompleted,
    needs_next_bowler: overFinished && !finalInningsCompleted,
    is_completed: finalInningsCompleted,
  };

  const nextSeq = state.seq + 1;
  let nextState = patchActiveInnings(state, updatedInnings, nextSeq);
  let nextStatus: MatchStatus = 'live';
  let winnerId: string | null = null;
  let resultText: string | null = null;

  if (finalInningsCompleted) {
    if (state.current_innings === 1) {
      nextState = {
        ...nextState,
        phase: 'innings_break',
        target: nextRuns + 1,
      };
    } else {
      const outcome = computeMatchResult(
        state.innings1!,
        updatedInnings,
        teamsInfo
      );
      nextState = {
        ...nextState,
        phase: 'completed',
      };
      nextStatus = 'completed';
      winnerId = outcome.winnerId;
      resultText = outcome.resultText;
    }
  }

  return {
    nextState,
    nextStatus,
    winnerId,
    resultText,
    event: {
      seq: nextSeq,
      innings: state.current_innings,
      over_no: overNo,
      ball_in_over: ballInOver,
      batsman_id: active.striker_id,
      non_striker_id: active.non_striker_id,
      bowler_id: active.bowler_id,
      runs_bat: runsBat,
      extra_type: extraType,
      extra_runs: extraRuns,
      is_legal_ball: isLegalBall,
      is_wicket: isWicket,
      dismissal_type: dismissalType,
      dismissed_player_id: dismissedPlayerId,
      label: chip.label,
    },
  };
}

export function getMatchHeadline(match: Match, teamAName: string, teamBName: string): string {
  if (match.title?.trim()) return match.title;
  return `Match #${match.match_number}: ${teamAName} vs ${teamBName}`;
}
