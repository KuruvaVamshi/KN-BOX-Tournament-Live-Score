-- Turf Hunter Box Cricket Tournament - Supabase Schema, RLS, Storage & Atomic RPCs
-- Run this once in the Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor).

create extension if not exists pgcrypto;

-- 1. TABLES
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text not null,
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  name text not null,
  role text not null check (role in ('Batsman', 'Bowler', 'All-Rounder', 'Wicket-Keeper')),
  is_captain boolean not null default false,
  jersey_number integer check (jersey_number is null or (jersey_number >= 0 and jersey_number <= 999)),
  photo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  match_number integer not null default 1,
  title text,
  scheduled_at timestamptz,
  team_a_id uuid not null references public.teams(id) on delete restrict,
  team_b_id uuid not null references public.teams(id) on delete restrict,
  overs_limit integer not null check (overs_limit >= 1 and overs_limit <= 50),
  status text not null default 'upcoming' check (status in ('upcoming', 'live', 'completed')),
  toss_winner_id uuid references public.teams(id) on delete set null,
  toss_decision text check (toss_decision in ('bat', 'bowl')),
  batting_first_id uuid references public.teams(id) on delete set null,
  winner_id uuid references public.teams(id) on delete set null,
  result_text text,
  live_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matches_distinct_teams check (team_a_id <> team_b_id)
);

create table if not exists public.ball_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  seq integer not null,
  client_ball_id uuid not null,
  innings integer not null check (innings in (1, 2)),
  over_no integer not null,
  ball_in_over integer not null,
  batsman_id uuid references public.players(id) on delete set null,
  non_striker_id uuid references public.players(id) on delete set null,
  bowler_id uuid references public.players(id) on delete set null,
  runs_bat integer not null default 0,
  extra_type text check (extra_type in ('wide', 'noball')),
  extra_runs integer not null default 0,
  is_legal_ball boolean not null default true,
  is_wicket boolean not null default false,
  dismissal_type text,
  dismissed_player_id uuid references public.players(id) on delete set null,
  label text not null,
  created_at timestamptz not null default now(),
  unique (match_id, client_ball_id),
  unique (match_id, seq)
);

create table if not exists public.ball_undo_snapshots (
  ball_event_id uuid primary key references public.ball_events(id) on delete cascade,
  match_id uuid not null references public.matches(id) on delete cascade,
  prev_live_state jsonb not null,
  prev_status text not null,
  prev_winner_id uuid,
  prev_result_text text,
  created_at timestamptz not null default now()
);

create index if not exists idx_players_team_id on public.players(team_id);
create index if not exists idx_matches_status_num on public.matches(status, match_number);
create index if not exists idx_ball_events_match_seq on public.ball_events(match_id, seq);

-- 2. REALTIME (Subscribe only to matches table for 1-row live updates)
alter table public.matches replica identity full;
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'matches'
  ) then
    alter publication supabase_realtime add table public.matches;
  end if;
end $$;

-- 3. ROW LEVEL SECURITY
alter table public.teams enable row level security;
alter table public.players enable row level security;
alter table public.matches enable row level security;
alter table public.ball_events enable row level security;
alter table public.ball_undo_snapshots enable row level security;

-- Public read access (no login needed for spectators)
create policy "Public read teams" on public.teams for select using (true);
create policy "Public read players" on public.players for select using (true);
create policy "Public read matches" on public.matches for select using (true);
create policy "Public read ball_events" on public.ball_events for select using (true);

-- Authenticated admin full access (IMPORTANT: Disable public signups in Supabase Auth!)
create policy "Admin write teams" on public.teams for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "Admin write players" on public.players for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "Admin write matches" on public.matches for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "Admin write ball_events" on public.ball_events for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "Admin manage ball_undo_snapshots" on public.ball_undo_snapshots for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

-- Explicit Data API table privileges (works even if "Grant API access to new tables automatically" is unchecked)
grant usage on schema public to anon, authenticated;
grant select on public.teams, public.players, public.matches, public.ball_events to anon, authenticated;
grant insert, update, delete on public.teams, public.players, public.matches, public.ball_events, public.ball_undo_snapshots to authenticated;
grant select on public.ball_undo_snapshots to authenticated;

-- 4. ATOMIC RPC FUNCTIONS
create or replace function public.record_ball(
  p_match_id uuid,
  p_client_ball_id uuid,
  p_expected_seq integer,
  p_event jsonb,
  p_next_live_state jsonb,
  p_next_status text,
  p_winner_id uuid default null,
  p_result_text text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_match public.matches%rowtype;
  v_existing public.ball_events%rowtype;
  v_current_seq integer;
  v_ball_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Unauthorized';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'Match not found';
  end if;

  -- Idempotency check (safe retry after mobile network drop)
  select * into v_existing
  from public.ball_events
  where match_id = p_match_id and client_ball_id = p_client_ball_id;

  if found then
    return jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'live_state', v_match.live_state,
      'status', v_match.status,
      'winner_id', v_match.winner_id,
      'result_text', v_match.result_text
    );
  end if;

  v_current_seq := coalesce((v_match.live_state->>'seq')::integer, 0);
  if v_current_seq <> p_expected_seq then
    raise exception 'STALE_STATE: expected seq %, actual %', p_expected_seq, v_current_seq;
  end if;

  insert into public.ball_events (
    match_id,
    seq,
    client_ball_id,
    innings,
    over_no,
    ball_in_over,
    batsman_id,
    non_striker_id,
    bowler_id,
    runs_bat,
    extra_type,
    extra_runs,
    is_legal_ball,
    is_wicket,
    dismissal_type,
    dismissed_player_id,
    label
  ) values (
    p_match_id,
    (p_next_live_state->>'seq')::integer,
    p_client_ball_id,
    (p_event->>'innings')::integer,
    (p_event->>'over_no')::integer,
    (p_event->>'ball_in_over')::integer,
    nullif(p_event->>'batsman_id', '')::uuid,
    nullif(p_event->>'non_striker_id', '')::uuid,
    nullif(p_event->>'bowler_id', '')::uuid,
    coalesce((p_event->>'runs_bat')::integer, 0),
    nullif(p_event->>'extra_type', ''),
    coalesce((p_event->>'extra_runs')::integer, 0),
    coalesce((p_event->>'is_legal_ball')::boolean, true),
    coalesce((p_event->>'is_wicket')::boolean, false),
    nullif(p_event->>'dismissal_type', ''),
    nullif(p_event->>'dismissed_player_id', '')::uuid,
    coalesce(p_event->>'label', '0')
  )
  returning id into v_ball_id;

  insert into public.ball_undo_snapshots (
    ball_event_id,
    match_id,
    prev_live_state,
    prev_status,
    prev_winner_id,
    prev_result_text
  ) values (
    v_ball_id,
    p_match_id,
    v_match.live_state,
    v_match.status,
    v_match.winner_id,
    v_match.result_text
  );

  update public.matches
  set
    live_state = p_next_live_state,
    status = p_next_status,
    winner_id = p_winner_id,
    result_text = p_result_text,
    updated_at = now()
  where id = p_match_id;

  return jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'live_state', p_next_live_state,
    'status', p_next_status,
    'winner_id', p_winner_id,
    'result_text', p_result_text
  );
end;
$$;

create or replace function public.undo_last_ball(
  p_match_id uuid
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_match public.matches%rowtype;
  v_last_ball public.ball_events%rowtype;
  v_snap public.ball_undo_snapshots%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Unauthorized';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'Match not found';
  end if;

  select * into v_last_ball
  from public.ball_events
  where match_id = p_match_id
  order by seq desc
  limit 1;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'reason', 'NO_BALLS_TO_UNDO',
      'live_state', v_match.live_state,
      'status', v_match.status
    );
  end if;

  select * into v_snap
  from public.ball_undo_snapshots
  where ball_event_id = v_last_ball.id;

  if not found then
    raise exception 'Undo snapshot missing for ball %', v_last_ball.id;
  end if;

  delete from public.ball_events where id = v_last_ball.id;

  update public.matches
  set
    live_state = v_snap.prev_live_state,
    status = v_snap.prev_status,
    winner_id = v_snap.prev_winner_id,
    result_text = v_snap.prev_result_text,
    updated_at = now()
  where id = p_match_id;

  return jsonb_build_object(
    'ok', true,
    'live_state', v_snap.prev_live_state,
    'status', v_snap.prev_status,
    'winner_id', v_snap.prev_winner_id,
    'result_text', v_snap.prev_result_text
  );
end;
$$;

create or replace function public.update_match_state(
  p_match_id uuid,
  p_expected_seq integer,
  p_next_live_state jsonb,
  p_status text,
  p_toss_winner_id uuid default null,
  p_toss_decision text default null,
  p_batting_first_id uuid default null,
  p_winner_id uuid default null,
  p_result_text text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_match public.matches%rowtype;
  v_current_seq integer;
begin
  if auth.uid() is null then
    raise exception 'Unauthorized';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'Match not found';
  end if;

  v_current_seq := coalesce((v_match.live_state->>'seq')::integer, 0);
  if v_current_seq <> p_expected_seq then
    raise exception 'STALE_STATE: expected seq %, actual %', p_expected_seq, v_current_seq;
  end if;

  update public.matches
  set
    live_state = p_next_live_state,
    status = p_status,
    toss_winner_id = coalesce(p_toss_winner_id, toss_winner_id),
    toss_decision = coalesce(p_toss_decision, toss_decision),
    batting_first_id = coalesce(p_batting_first_id, batting_first_id),
    winner_id = p_winner_id,
    result_text = p_result_text,
    updated_at = now()
  where id = p_match_id;

  return jsonb_build_object(
    'ok', true,
    'live_state', p_next_live_state,
    'status', p_status,
    'winner_id', p_winner_id,
    'result_text', p_result_text
  );
end;
$$;

revoke all on function public.record_ball(uuid, uuid, integer, jsonb, jsonb, text, uuid, text) from public;
revoke all on function public.undo_last_ball(uuid) from public;
revoke all on function public.update_match_state(uuid, integer, jsonb, text, uuid, text, uuid, uuid, text) from public;
grant execute on function public.record_ball(uuid, uuid, integer, jsonb, jsonb, text, uuid, text) to authenticated;
grant execute on function public.undo_last_ball(uuid) to authenticated;
grant execute on function public.update_match_state(uuid, integer, jsonb, text, uuid, text, uuid, uuid, text) to authenticated;

-- 5. STORAGE BUCKET & POLICIES (100% Free Standard Public Bucket)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tournament-media',
  'tournament-media',
  true,
  1048576,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

create policy "Public read tournament-media"
  on storage.objects for select
  using (bucket_id = 'tournament-media');

create policy "Admin upload tournament-media"
  on storage.objects for insert
  with check (bucket_id = 'tournament-media' and auth.uid() is not null);

create policy "Admin update tournament-media"
  on storage.objects for update
  using (bucket_id = 'tournament-media' and auth.uid() is not null);

create policy "Admin delete tournament-media"
  on storage.objects for delete
  using (bucket_id = 'tournament-media' and auth.uid() is not null);
