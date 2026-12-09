export type PlayerRole = 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicket-Keeper';

export type MatchStatus = 'upcoming' | 'live' | 'completed';

export type TossDecision = 'bat' | 'bowl';

export type DismissalType =
  | 'Bowled'
  | 'Caught'
  | 'Run Out'
  | 'Stumped'
  | 'LBW'
  | 'Hit Wicket'
  | 'Retired';

export interface Team {
  id: string;
  name: string;
  short_name: string;
  logo_url: string | null;
  created_at: string;
}

export interface Player {
  id: string;
  team_id: string;
  name: string;
  role: PlayerRole;
  is_captain: boolean;
  jersey_number: number | null;
  photo_url: string | null;
  created_at: string;
}

export interface BallChip {
  label: string;
  kind: 'normal' | 'four' | 'six' | 'wide' | 'noball' | 'wicket';
}

export interface BatterLine {
  player_id: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  is_out: boolean;
  dismissal_text: string | null;
}

export interface BowlerLine {
  player_id: string;
  legal_balls: number;
  runs: number;
  wickets: number;
  wides: number;
  no_balls: number;
}

export interface FallOfWicket {
  wicket_no: number;
  runs: number;
  overs: string;
  player_id: string;
  dismissal: string;
}

export interface CompletedOverSummary {
  over_no: number;
  bowler_id: string;
  runs: number;
  wickets: number;
  balls: BallChip[];
}

export interface InningsState {
  innings_no: 1 | 2;
  batting_team_id: string;
  bowling_team_id: string;
  runs: number;
  wickets: number;
  legal_balls: number;
  extras: {
    total: number;
    wides: number;
    no_balls: number;
  };
  striker_id: string | null;
  non_striker_id: string | null;
  bowler_id: string | null;
  last_bowler_id: string | null;
  batters: Record<string, BatterLine>;
  batter_order: string[];
  bowlers: Record<string, BowlerLine>;
  bowler_order: string[];
  current_over_balls: BallChip[];
  recent_overs: CompletedOverSummary[];
  fall_of_wickets: FallOfWicket[];
  needs_next_batsman: boolean;
  needs_next_bowler: boolean;
  is_completed: boolean;
}

export type MatchPhase = 'not_started' | 'playing' | 'innings_break' | 'completed';

export interface LiveState {
  seq: number;
  phase: MatchPhase;
  overs_limit: number;
  current_innings: 1 | 2;
  target: number | null;
  innings1: InningsState | null;
  innings2: InningsState | null;
}

export interface Match {
  id: string;
  match_number: number;
  title: string | null;
  scheduled_at: string | null;
  team_a_id: string;
  team_b_id: string;
  overs_limit: number;
  status: MatchStatus;
  toss_winner_id: string | null;
  toss_decision: TossDecision | null;
  batting_first_id: string | null;
  winner_id: string | null;
  result_text: string | null;
  live_state: LiveState;
  created_at: string;
  updated_at: string;
}

export interface BallEvent {
  id: string;
  match_id: string;
  seq: number;
  client_ball_id: string;
  innings: 1 | 2;
  over_no: number;
  ball_in_over: number;
  batsman_id: string | null;
  non_striker_id: string | null;
  bowler_id: string | null;
  runs_bat: number;
  extra_type: 'wide' | 'noball' | null;
  extra_runs: number;
  is_legal_ball: boolean;
  is_wicket: boolean;
  dismissal_type: DismissalType | null;
  dismissed_player_id: string | null;
  label: string;
  created_at: string;
}

export interface BallInput {
  runsBat?: number;
  extraType?: 'wide' | 'noball' | null;
  /** Additional runs run on a wide (e.g. +1/+2); base 1 wide penalty is added automatically */
  wideExtraRuns?: number;
  isWicket?: boolean;
  dismissalType?: DismissalType | null;
  dismissedPlayerId?: string | null;
}
