import {
  applyBall,
  emptyLiveState,
  startMatchInnings1,
} from '../engine/cricket';
import type { BallEvent, Match, Player, Team } from '../types/tournament';

export interface DemoDatabase {
  teams: Team[];
  players: Player[];
  matches: Match[];
  ball_events: BallEvent[];
  undo_snapshots: Record<
    string,
    {
      prev_live_state: Match['live_state'];
      prev_status: Match['status'];
      prev_winner_id: string | null;
      prev_result_text: string | null;
    }
  >;
}

export function createInitialDemoDatabase(): DemoDatabase {
  const now = new Date().toISOString();

  const teams: Team[] = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      name: 'Turf Strikers',
      short_name: 'TST',
      logo_url: null,
      created_at: now,
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      name: 'Night Hawks',
      short_name: 'NHK',
      logo_url: null,
      created_at: now,
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      name: 'Box Blitzers',
      short_name: 'BBL',
      logo_url: null,
      created_at: now,
    },
    {
      id: '11111111-1111-4111-8111-111111111104',
      name: 'Floodlight XI',
      short_name: 'FXI',
      logo_url: null,
      created_at: now,
    },
  ];

  const players: Player[] = [
    // Turf Strikers
    { id: '22222222-2222-4222-8222-222222220101', team_id: teams[0].id, name: 'Aarav Mehta', role: 'Batsman', is_captain: true, jersey_number: 7, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220102', team_id: teams[0].id, name: 'Rohan Kulkarni', role: 'All-Rounder', is_captain: false, jersey_number: 18, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220103', team_id: teams[0].id, name: 'Siddharth Rao', role: 'Wicket-Keeper', is_captain: false, jersey_number: 1, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220104', team_id: teams[0].id, name: 'Karan Verma', role: 'Bowler', is_captain: false, jersey_number: 24, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220105', team_id: teams[0].id, name: 'Devansh Joshi', role: 'Bowler', is_captain: false, jersey_number: 99, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220106', team_id: teams[0].id, name: 'Nikhil Kapoor', role: 'All-Rounder', is_captain: false, jersey_number: 11, photo_url: null, created_at: now },

    // Night Hawks
    { id: '22222222-2222-4222-8222-222222220201', team_id: teams[1].id, name: 'Vikram Nair', role: 'All-Rounder', is_captain: true, jersey_number: 45, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220202', team_id: teams[1].id, name: 'Zaid Khan', role: 'Bowler', is_captain: false, jersey_number: 10, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220203', team_id: teams[1].id, name: 'Kabir Sharma', role: 'Batsman', is_captain: false, jersey_number: 33, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220204', team_id: teams[1].id, name: 'Pranav Desai', role: 'Wicket-Keeper', is_captain: false, jersey_number: 17, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220205', team_id: teams[1].id, name: 'Arjun Shetty', role: 'Bowler', is_captain: false, jersey_number: 21, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220206', team_id: teams[1].id, name: 'Tanmay Bose', role: 'Batsman', is_captain: false, jersey_number: 8, photo_url: null, created_at: now },

    // Box Blitzers
    { id: '22222222-2222-4222-8222-222222220301', team_id: teams[2].id, name: 'Harsh Patel', role: 'Batsman', is_captain: true, jersey_number: 12, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220302', team_id: teams[2].id, name: 'Ishaan Gill', role: 'Bowler', is_captain: false, jersey_number: 55, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220303', team_id: teams[2].id, name: 'Manav Roy', role: 'All-Rounder', is_captain: false, jersey_number: 4, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220304', team_id: teams[2].id, name: 'Omkar Mane', role: 'Wicket-Keeper', is_captain: false, jersey_number: 27, photo_url: null, created_at: now },

    // Floodlight XI
    { id: '22222222-2222-4222-8222-222222220401', team_id: teams[3].id, name: 'Yashwant Rao', role: 'All-Rounder', is_captain: true, jersey_number: 9, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220402', team_id: teams[3].id, name: 'Rehan Qureshi', role: 'Bowler', is_captain: false, jersey_number: 77, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220403', team_id: teams[3].id, name: 'Samarth Iyer', role: 'Batsman', is_captain: false, jersey_number: 14, photo_url: null, created_at: now },
    { id: '22222222-2222-4222-8222-222222220404', team_id: teams[3].id, name: 'Tushar Negi', role: 'Wicket-Keeper', is_captain: false, jersey_number: 3, photo_url: null, created_at: now },
  ];

  // Build 1 realistic LIVE match using the exact engine
  const liveMatchId = '33333333-3333-4333-8333-333333330001';
  const teamsInfo = {
    teamAId: teams[0].id,
    teamAName: teams[0].name,
    teamBId: teams[1].id,
    teamBName: teams[1].name,
    battingSquadSize: 6,
  };

  let liveState = startMatchInnings1({
    prevState: emptyLiveState(6),
    oversLimit: 6,
    battingTeamId: teams[0].id,
    bowlingTeamId: teams[1].id,
    strikerId: players[0].id,
    nonStrikerId: players[1].id,
    bowlerId: players[7].id, // Zaid Khan
  });

  const ballEvents: BallEvent[] = [];
  const undoSnapshots: DemoDatabase['undo_snapshots'] = {};
  const sampleDeliveries = [
    { runsBat: 4 },
    { runsBat: 1 },
    { extraType: 'wide' as const },
    { runsBat: 6 },
    { runsBat: 0 },
  ];

  for (const input of sampleDeliveries) {
    const prev = liveState;
    const res = applyBall(liveState, input, teamsInfo);
    const id = crypto.randomUUID();
    ballEvents.push({
      id,
      match_id: liveMatchId,
      client_ball_id: crypto.randomUUID(),
      ...res.event,
      created_at: now,
    });
    undoSnapshots[id] = {
      prev_live_state: prev,
      prev_status: 'live',
      prev_winner_id: null,
      prev_result_text: null,
    };
    liveState = res.nextState;
  }

  const matches: Match[] = [
    {
      id: liveMatchId,
      match_number: 1,
      title: 'Match 1 — Opening Clash',
      scheduled_at: now,
      team_a_id: teams[0].id,
      team_b_id: teams[1].id,
      overs_limit: 6,
      status: 'live',
      toss_winner_id: teams[0].id,
      toss_decision: 'bat',
      batting_first_id: teams[0].id,
      winner_id: null,
      result_text: null,
      live_state: liveState,
      created_at: now,
      updated_at: now,
    },
    {
      id: '33333333-3333-4333-8333-333333330002',
      match_number: 2,
      title: 'Match 2 — Turf Qualifier',
      scheduled_at: new Date(Date.now() + 45 * 60 * 1000).toISOString(),
      team_a_id: teams[2].id,
      team_b_id: teams[3].id,
      overs_limit: 6,
      status: 'upcoming',
      toss_winner_id: null,
      toss_decision: null,
      batting_first_id: null,
      winner_id: null,
      result_text: null,
      live_state: emptyLiveState(6),
      created_at: now,
      updated_at: now,
    },
  ];

  return {
    teams,
    players,
    matches,
    ball_events: ballEvents,
    undo_snapshots: undoSnapshots,
  };
}
