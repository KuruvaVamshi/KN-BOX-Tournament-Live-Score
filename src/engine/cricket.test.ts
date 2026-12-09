import { describe, expect, it } from 'vitest';
import {
  applyBall,
  emptyLiveState,
  endCurrentInnings,
  formatOvers,
  selectNextBatsman,
  selectNextBowler,
  startInnings2,
  startMatchInnings1,
  swapStrike,
} from './cricket';

const teams = {
  teamAId: 'team-a',
  teamAName: 'Turf Strikers',
  teamBId: 'team-b',
  teamBName: 'Night Hawks',
  battingSquadSize: 6,
};

describe('Box Cricket Scoring Engine', () => {
  it('tracks runs, strike rotation, extras, and over completion cleanly', () => {
    let state = startMatchInnings1({
      prevState: emptyLiveState(2),
      oversLimit: 2,
      battingTeamId: 'team-a',
      bowlingTeamId: 'team-b',
      strikerId: 'p1',
      nonStrikerId: 'p2',
      bowlerId: 'b1',
    });

    // Ball 1: 1 run -> strike swaps to p2
    let res = applyBall(state, { runsBat: 1 }, teams);
    state = res.nextState;
    expect(state.innings1?.runs).toBe(1);
    expect(state.innings1?.legal_balls).toBe(1);
    expect(state.innings1?.striker_id).toBe('p2');

    // Wide -> +1 extra, legal_balls stays 1, strike stays p2
    res = applyBall(state, { extraType: 'wide' }, teams);
    state = res.nextState;
    expect(state.innings1?.runs).toBe(2);
    expect(state.innings1?.legal_balls).toBe(1);
    expect(state.innings1?.extras.wides).toBe(1);
    expect(state.innings1?.striker_id).toBe('p2');

    // No ball + 4 off the bat -> +5 runs (4 bat + 1 NB), legal_balls stays 1
    res = applyBall(state, { extraType: 'noball', runsBat: 4 }, teams);
    state = res.nextState;
    expect(state.innings1?.runs).toBe(7);
    expect(state.innings1?.legal_balls).toBe(1);
    expect(state.innings1?.batters['p2'].runs).toBe(4);
    expect(state.innings1?.batters['p2'].fours).toBe(1);
    expect(state.innings1?.extras.no_balls).toBe(1);

    // Balls 2..5: dots (0)
    for (let i = 0; i < 4; i++) {
      state = applyBall(state, { runsBat: 0 }, teams).nextState;
    }
    expect(state.innings1?.legal_balls).toBe(5);

    // Ball 6: 6 runs -> over completes, strike swaps to p1, needs_next_bowler = true
    state = applyBall(state, { runsBat: 6 }, teams).nextState;
    expect(state.innings1?.runs).toBe(13);
    expect(formatOvers(state.innings1!.legal_balls)).toBe('1.0');
    expect(state.innings1?.needs_next_bowler).toBe(true);
    expect(state.innings1?.striker_id).toBe('p1');
    expect(state.innings1?.recent_overs).toHaveLength(1);
  });

  it('handles wickets (Bowled vs Run Out), next batsman, and Last Man Standing across over end', () => {
    let state = startMatchInnings1({
      prevState: emptyLiveState(2),
      oversLimit: 2,
      battingTeamId: 'team-a',
      bowlingTeamId: 'team-b',
      strikerId: 'p1',
      nonStrikerId: 'p2',
      bowlerId: 'b1',
    });

    // Wicket: Bowled credits bowler
    state = applyBall(
      state,
      { isWicket: true, dismissalType: 'Bowled', dismissedPlayerId: 'p1' },
      teams
    ).nextState;
    expect(state.innings1?.wickets).toBe(1);
    expect(state.innings1?.bowlers['b1'].wickets).toBe(1);
    expect(state.innings1?.needs_next_batsman).toBe(true);

    // Select p3
    state = selectNextBatsman(state, 'p3');
    expect(state.innings1?.needs_next_batsman).toBe(false);
    expect(state.innings1?.striker_id).toBe('p3');

    // Run Out non-striker p2 on 1 run -> does NOT credit bowler
    state = applyBall(
      state,
      { runsBat: 1, isWicket: true, dismissalType: 'Run Out', dismissedPlayerId: 'p2' },
      teams
    ).nextState;
    expect(state.innings1?.wickets).toBe(2);
    expect(state.innings1?.bowlers['b1'].wickets).toBe(1);

    // Continue solo (Last Man Standing)
    state = selectNextBatsman(state, null);
    expect(state.innings1?.non_striker_id).toBeNull();
    expect(state.innings1?.striker_id).toBe('p3');

    // Finish remaining 4 balls of over 1
    for (let i = 0; i < 4; i++) {
      state = applyBall(state, { runsBat: 2 }, teams).nextState;
    }
    expect(state.innings1?.needs_next_bowler).toBe(true);
    // Solo batter must remain striker after over completes
    expect(state.innings1?.striker_id).toBe('p3');
    expect(state.innings1?.non_striker_id).toBeNull();

    state = selectNextBowler(state, 'b2');
    expect(state.innings1?.current_over_balls).toHaveLength(0);
    state = applyBall(state, { runsBat: 4 }, teams).nextState;
    expect(state.innings1?.runs).toBe(13);
  });

  it('completes 1st innings, chases target in 2nd innings, and supports manual end innings', () => {
    let state = startMatchInnings1({
      prevState: emptyLiveState(1),
      oversLimit: 1,
      battingTeamId: 'team-a',
      bowlingTeamId: 'team-b',
      strikerId: 'a1',
      nonStrikerId: 'a2',
      bowlerId: 'b1',
    });

    // 1 over of 6 runs (1, 1, 1, 1, 1, 1)
    for (let i = 0; i < 6; i++) {
      state = applyBall(state, { runsBat: 1 }, teams).nextState;
    }
    expect(state.phase).toBe('innings_break');
    expect(state.target).toBe(7);

    state = startInnings2({
      prevState: state,
      strikerId: 'b1',
      nonStrikerId: 'b2',
      bowlerId: 'a1',
    });
    expect(state.current_innings).toBe(2);
    expect(state.phase).toBe('playing');

    // Chase target 7 with 6 + 1
    state = applyBall(state, { runsBat: 6 }, teams).nextState;
    expect(state.phase).toBe('playing');
    const finalRes = applyBall(state, { runsBat: 1 }, teams);
    expect(finalRes.nextState.phase).toBe('completed');
    expect(finalRes.nextStatus).toBe('completed');
    expect(finalRes.winnerId).toBe('team-b');
    expect(finalRes.resultText).toContain('Night Hawks won by');

    // Swap strike & manual end innings check
    const s2 = startMatchInnings1({
      prevState: emptyLiveState(2),
      oversLimit: 2,
      battingTeamId: 'team-a',
      bowlingTeamId: 'team-b',
      strikerId: 'a1',
      nonStrikerId: 'a2',
      bowlerId: 'b1',
    });
    const swapped = swapStrike(s2);
    expect(swapped.innings1?.striker_id).toBe('a2');
    const ended = endCurrentInnings(swapped, teams);
    expect(ended.nextState.phase).toBe('innings_break');
  });
});
