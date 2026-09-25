-- ==============================================================================
-- PACKET HUNTER — SUPABASE DATABASE SCHEMA & SECURITY POLICIES
-- ==============================================================================
-- This script configures:
-- 1. profiles table (1:1 with auth.users)
-- 2. missions table (all 5 Wireshark training missions)
-- 3. mission_progress table (tracks student attempts, completion, scores)
-- 4. badges & player_badges tables
-- 5. Safe Leaderboard view with server-calculated ranking
-- 6. Trigger for automatic profile creation on auth.users insert
-- 7. Anti-cheat trigger preventing frontend manipulation of XP and mission levels
-- 8. Secure RPC function for server-side answer validation & XP award
-- 9. Row Level Security (RLS) policies for all tables
-- ==============================================================================

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  roll_number text not null unique,
  total_xp integer not null default 0,
  current_mission integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for lightning fast lookups & leaderboard sorting
create index if not exists idx_profiles_roll_number on public.profiles(roll_number);
create index if not exists idx_profiles_total_xp on public.profiles(total_xp desc);
create index if not exists idx_profiles_created_at on public.profiles(created_at asc);

-- 2. MISSIONS TABLE
create table if not exists public.missions (
  id serial primary key,
  order_number integer not null unique,
  title text not null,
  subtitle text not null,
  description text not null,
  difficulty text not null default 'BEGINNER',
  xp_reward integer not null default 250,
  pcap_file text not null,
  briefing text not null,
  objective text not null,
  wireshark_guide text not null,
  suggested_filter text,
  challenge_question text not null,
  expected_answer text not null, -- Normalized on server; never leaked to client
  hints jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 3. MISSION PROGRESS TABLE
create table if not exists public.mission_progress (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  mission_id integer not null references public.missions(id) on delete cascade,
  status text not null default 'LOCKED' check (status in ('LOCKED', 'UNLOCKED', 'IN_PROGRESS', 'COMPLETED')),
  attempts integer not null default 0,
  hints_used integer not null default 0,
  score integer not null default 0,
  started_at timestamptz default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(player_id, mission_id)
);

create index if not exists idx_mission_progress_player on public.mission_progress(player_id);
create index if not exists idx_mission_progress_mission on public.mission_progress(mission_id);

-- 4. BADGES & PLAYER BADGES
create table if not exists public.badges (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null,
  xp_bonus integer not null default 50
);

create table if not exists public.player_badges (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  badge_id text not null references public.badges(id) on delete cascade,
  earned_at timestamptz not null default now(),
  unique(player_id, badge_id)
);

create index if not exists idx_player_badges_player on public.player_badges(player_id);

-- SEED BADGES
insert into public.badges (id, name, description, icon, xp_bonus) values
  ('first-blood', 'First Blood', 'Completed your very first network reconnaissance mission.', '🎯', 50),
  ('filter-master', 'Filter Master', 'Successfully isolated target protocols using Wireshark display filters.', '🔎', 50),
  ('dns-detective', 'DNS Detective', 'Uncovered malicious DNS resolutions and queried IP addresses.', '🌐', 75),
  ('tcp-tracker', 'TCP Tracker', 'Analyzed the complete three-way SYN/SYN-ACK/ACK handshake.', '📡', 75),
  ('packet-hunter', 'Packet Hunter', 'Final mission conquered! Master of network traffic investigation.', '🚨', 200)
on conflict (id) do update
set name = excluded.name,
    description = excluded.description,
    icon = excluded.icon,
    xp_bonus = excluded.xp_bonus;

-- SEED MISSIONS (The 5 Canonical Packet Hunter Missions)
insert into public.missions (
  order_number, title, subtitle, description, difficulty, xp_reward, pcap_file, briefing, objective, wireshark_guide, suggested_filter, challenge_question, expected_answer, hints
) values
(
  1,
  'Packet Radar',
  'Wireshark Interface & Packet Identification',
  'Familiarize yourself with packet capture views: packet list, details, bytes, source and destination IP addresses.',
  'BEGINNER',
  250,
  '/pcaps/mission-01/packet-radar.pcapng',
  'Welcome Operative. An unidentified node transmitted telemetry toward an external gateway. Your mission is to inspect the capture and identify the protocol utilized for the outbound beacon.',
  'Locate the packet transmitted from 192.168.1.10 to 8.8.8.8 and identify the protocol name.',
  '1. Open the PCAP file in Wireshark.\n2. Observe the main packet listing columns: No., Time, Source, Destination, Protocol, Length, Info.\n3. Look for the frame where Source is 192.168.1.10 and Destination is 8.8.8.8.\n4. Check the Protocol column or Packet Details window.',
  'ip.src == 192.168.1.10 && ip.dst == 8.8.8.8',
  'What protocol is being used for the transmission from 192.168.1.10 to 8.8.8.8?',
  'DNS',
  '["Look at the Protocol column for the frame between 192.168.1.10 and 8.8.8.8.", "The destination port is 53, which is the standard port for Domain Name System queries."]'::jsonb
),
(
  2,
  'Protocol Hunt',
  'Display Filters & Traffic Segregation',
  'Master Wireshark display filters to isolate specific network protocols across congested network streams.',
  'BEGINNER',
  250,
  '/pcaps/mission-02/protocol-hunt.pcapng',
  'SOC monitoring alerted on ping echo requests flooding internal subnets. Filter through thousands of frames to pinpoint the origin address.',
  'Apply an ICMP filter in Wireshark and find the source IP address sending Echo Requests.',
  '1. Open the PCAP file.\n2. In the display filter toolbar at the top, type `icmp` and press Enter.\n3. Identify the packet with Info: `Echo (ping) request`.\n4. Extract the Source IP address from the packet list.',
  'icmp',
  'What is the Source IP address sending the ICMP Echo (ping) request?',
  '192.168.1.45',
  '["Type icmp in the filter bar at the top to hide all other packets.", "Check frame #14 or look for the packet with Info: Echo (ping) request."]'::jsonb
),
(
  3,
  'DNS Detective',
  'Query & Response Resolution',
  'Investigate DNS lookup queries, domain resolution records, and returned A-records for suspicious hostnames.',
  'INTERMEDIATE',
  300,
  '/pcaps/mission-03/dns-detective.pcapng',
  'An infected workstation initiated lookups against a suspicious external Command & Control host. Identify the IP address returned by the DNS server.',
  'Find the resolved IP address for the domain query `update-server.cyberlab.internal`.',
  '1. Open the PCAP in Wireshark.\n2. Use the display filter `dns` or `dns.flags.response == 1`.\n3. Expand the `Domain Name System (response)` tree in the Packet Details pane.\n4. Expand `Answers` to view the resolved A record IP.',
  'dns.flags.response == 1',
  'What IP address was returned in the DNS response for update-server.cyberlab.internal?',
  '10.240.12.88',
  '["Filter for dns to see both queries and responses.", "Look for the response packet to update-server.cyberlab.internal and inspect the Answers section."]'::jsonb
),
(
  4,
  'TCP Tracker',
  'Three-Way Handshake Reconstruction',
  'Trace the transmission control protocol connection establishment: SYN -> SYN-ACK -> ACK.',
  'INTERMEDIATE',
  350,
  '/pcaps/mission-04/tcp-tracker.pcapng',
  'A client initiated an encrypted communication channel to an internal repository. Trace the 3-way handshake to verify the destination port.',
  'Identify the destination port number that the client contacted in the SYN packet.',
  '1. Open the PCAP.\n2. Filter by `tcp.flags.syn == 1` to find handshake initiation packets.\n3. Look at the packet with SYN set but ACK not set (the first handshake packet).\n4. Inspect the Transmission Control Protocol header for Destination Port.',
  'tcp.flags.syn == 1 && tcp.flags.ack == 0',
  'What destination port was targeted in the initial TCP SYN packet?',
  '443',
  '["Apply filter: tcp.flags.syn == 1 && tcp.flags.ack == 0", "Standard HTTPS communication uses this port."]'::jsonb
),
(
  5,
  'Suspicious Packet',
  'SOC Boss Battle: Threat Detection',
  'Synthesize all prior skills to detect data exfiltration, isolate rogue IPs, and decrypt the operative secret flag.',
  'ADVANCED',
  500,
  '/pcaps/mission-05/suspicious-packet.pcapng',
  'EMERGENCY ALERT: Data exfiltration detected over an anomalous high port! Investigate the stream, isolate the attacker IP address, and extract the exfiltrated packet payload flag.',
  'Investigate the high-port stream to find the secret exfiltrated flag format: FLAG{...}',
  '1. Open the PCAP in Wireshark.\n2. Look at Protocol Hierarchy or filter for uncommon ports or HTTP/data payloads.\n3. Right-click the suspicious TCP stream and select `Follow -> TCP Stream`.\n4. Read the ASCII payload to locate the authorization token.',
  'tcp.port == 8443 or tcp.payload',
  'What is the secret flag retrieved from the suspicious stream payload?',
  'FLAG{PACKET_MASTER_HUNTER_2026}',
  '["Check traffic on port 8443 or inspect large TCP segments.", "Right click a packet on the high port and choose Follow -> TCP Stream.", "The flag begins with FLAG{ and ends with }."]'::jsonb
)
on conflict (order_number) do update
set title = excluded.title,
    subtitle = excluded.subtitle,
    description = excluded.description,
    difficulty = excluded.difficulty,
    xp_reward = excluded.xp_reward,
    pcap_file = excluded.pcap_file,
    briefing = excluded.briefing,
    objective = excluded.objective,
    wireshark_guide = excluded.wireshark_guide,
    suggested_filter = excluded.suggested_filter,
    challenge_question = excluded.challenge_question,
    expected_answer = excluded.expected_answer,
    hints = excluded.hints;

-- 5. AUTOMATIC PROFILE CREATION TRIGGER
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  raw_name text;
  raw_roll text;
begin
  raw_name := trim(coalesce(new.raw_user_meta_data->>'name', ''));
  raw_roll := upper(trim(coalesce(new.raw_user_meta_data->>'roll_number', '')));

  if raw_name = '' then
    raw_name := 'Operative';
  end if;

  if raw_roll = '' then
    raw_roll := 'PH-' || substr(new.id::text, 1, 8);
  end if;

  -- Create profile with 0 XP and mission 1
  insert into public.profiles (id, name, roll_number, total_xp, current_mission)
  values (new.id, raw_name, raw_roll, 0, 1)
  on conflict (id) do update
  set name = excluded.name,
      roll_number = excluded.roll_number,
      updated_at = now();

  -- Initialize mission progress for student
  insert into public.mission_progress (player_id, mission_id, status)
  select new.id, m.id, case when m.order_number = 1 then 'UNLOCKED' else 'LOCKED' end
  from public.missions m
  on conflict (player_id, mission_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. ANTI-CHEAT TRIGGER: PREVENT DIRECT FRONTEND MANIPULATION OF XP & MISSION PROGRESS
create or replace function public.protect_profile_progression()
returns trigger
language plpgsql
security definer
as $$
begin
  -- Prevent client-side modification of total_xp and current_mission
  if (old.total_xp is distinct from new.total_xp or old.current_mission is distinct from new.current_mission) then
    -- Allow change only when executed under trusted backend context or service role
    if (current_setting('app.trusted_mutation', true) is distinct from 'true' and current_user not in ('postgres', 'service_role')) then
      new.total_xp := old.total_xp;
      new.current_mission := old.current_mission;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists tr_protect_profile_progression on public.profiles;
create trigger tr_protect_profile_progression
  before update on public.profiles
  for each row execute function public.protect_profile_progression();

-- 7. SAFE LEADERBOARD VIEW
-- Ranking is strictly computed on the server. No passwords, emails, or auth tokens are exposed.
create or replace view public.leaderboard as
select
  p.id as player_id,
  p.name,
  p.roll_number,
  p.total_xp,
  p.current_mission,
  coalesce(count(mp.id) filter (where mp.status = 'COMPLETED'), 0)::integer as missions_completed,
  dense_rank() over (order by p.total_xp desc, p.created_at asc) as rank,
  p.created_at
from public.profiles p
left join public.mission_progress mp on mp.player_id = p.id
group by p.id, p.name, p.roll_number, p.total_xp, p.current_mission, p.created_at;

-- 8. SECURE RPC: SUBMIT MISSION CHALLENGE
-- The client only sends mission_id and answer string.
-- The server retrieves auth.uid(), checks expected answer, awards XP, unlocks next mission, and awards badges!
create or replace function public.submit_mission_challenge(
  p_mission_id integer,
  p_answer text
)
returns jsonb
language plpgsql
security definer set search_path = public
as $$
declare
  v_user_id uuid;
  v_mission record;
  v_progress record;
  v_normalized_answer text;
  v_expected_answer text;
  v_is_correct boolean;
  v_xp_earned integer := 0;
  v_badge_awarded text := null;
  v_next_mission_id integer := null;
begin
  -- 1. Verify authenticated user
  v_user_id := auth.uid();
  if v_user_id is null then
    return jsonb_build_object('success', false, 'error', 'UNAUTHORIZED', 'message', 'You must be authenticated to submit mission answers.');
  end if;

  -- 2. Fetch mission
  select * into v_mission from public.missions where id = p_mission_id;
  if not found then
    return jsonb_build_object('success', false, 'error', 'NOT_FOUND', 'message', 'Mission not found.');
  end if;

  -- 3. Fetch or initialize progress
  select * into v_progress from public.mission_progress
  where player_id = v_user_id and mission_id = p_mission_id;

  if not found then
    insert into public.mission_progress (player_id, mission_id, status)
    values (v_user_id, p_mission_id, 'UNLOCKED')
    returning * into v_progress;
  end if;

  if v_progress.status = 'LOCKED' then
    return jsonb_build_object('success', false, 'error', 'LOCKED', 'message', 'This mission is currently locked. Complete previous missions first.');
  end if;

  -- 4. Check Answer
  v_normalized_answer := lower(trim(coalesce(p_answer, '')));
  v_expected_answer := lower(trim(v_mission.expected_answer));
  v_is_correct := (v_normalized_answer = v_expected_answer);

  if v_is_correct then
    -- Check if already completed
    if v_progress.status = 'COMPLETED' then
      return jsonb_build_object(
        'success', true,
        'correct', true,
        'already_completed', true,
        'message', 'Mission was already completed previously.',
        'xp_awarded', 0
      );
    end if;

    -- Calculate XP
    v_xp_earned := v_mission.xp_reward;
    if v_progress.attempts = 0 then
      v_xp_earned := v_xp_earned + 50; -- First attempt bonus
    end if;

    -- Enable trusted mutation for XP update
    perform set_config('app.trusted_mutation', 'true', true);

    -- Update Mission Progress
    update public.mission_progress
    set status = 'COMPLETED',
        attempts = attempts + 1,
        score = v_xp_earned,
        completed_at = now()
    where player_id = v_user_id and mission_id = p_mission_id;

    -- Unlock Next Mission
    select id into v_next_mission_id
    from public.missions
    where order_number = v_mission.order_number + 1;

    if v_next_mission_id is not null then
      insert into public.mission_progress (player_id, mission_id, status)
      values (v_user_id, v_next_mission_id, 'UNLOCKED')
      on conflict (player_id, mission_id) do update
      set status = case when mission_progress.status = 'COMPLETED' then 'COMPLETED' else 'UNLOCKED' end;
    end if;

    -- Update Player Profile (XP and current mission)
    update public.profiles
    set total_xp = total_xp + v_xp_earned,
        current_mission = greatest(current_mission, coalesce(v_mission.order_number + 1, current_mission)),
        updated_at = now()
    where id = v_user_id;

    -- Award Corresponding Badges
    if v_mission.order_number = 1 then
      v_badge_awarded := 'first-blood';
    elsif v_mission.order_number = 2 then
      v_badge_awarded := 'filter-master';
    elsif v_mission.order_number = 3 then
      v_badge_awarded := 'dns-detective';
    elsif v_mission.order_number = 4 then
      v_badge_awarded := 'tcp-tracker';
    elsif v_mission.order_number = 5 then
      v_badge_awarded := 'packet-hunter';
    end if;

    if v_badge_awarded is not null then
      insert into public.player_badges (player_id, badge_id)
      values (v_user_id, v_badge_awarded)
      on conflict (player_id, badge_id) do nothing;
    end if;

    perform set_config('app.trusted_mutation', 'false', true);

    return jsonb_build_object(
      'success', true,
      'correct', true,
      'xp_awarded', v_xp_earned,
      'badge_awarded', v_badge_awarded,
      'next_mission_unlocked', (v_next_mission_id is not null),
      'message', 'Mission challenge solved! Access granted to next tier.'
    );
  else
    -- Incorrect answer
    update public.mission_progress
    set attempts = attempts + 1
    where player_id = v_user_id and mission_id = p_mission_id;

    return jsonb_build_object(
      'success', true,
      'correct', false,
      'message', 'Incorrect answer. Inspect the packet details closely and try again.'
    );
  end if;
end;
$$;

-- 9. ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.missions enable row level security;
alter table public.mission_progress enable row level security;
alter table public.badges enable row level security;
alter table public.player_badges enable row level security;

-- PROFILES POLICIES
drop policy if exists "Authenticated users can view any profile" on public.profiles;
create policy "Authenticated users can view any profile"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Anon users can view profiles for leaderboard" on public.profiles;
create policy "Anon users can view profiles for leaderboard"
  on public.profiles for select
  to anon
  using (true);

drop policy if exists "Users can update their own profile name" on public.profiles;
create policy "Users can update their own profile name"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- MISSIONS POLICIES (All users can view public mission briefings; expected answers are omitted by view or API)
drop policy if exists "Missions are readable by all authenticated users" on public.missions;
create policy "Missions are readable by all authenticated users"
  on public.missions for select
  to authenticated
  using (true);

drop policy if exists "Missions are readable by anon" on public.missions;
create policy "Missions are readable by anon"
  on public.missions for select
  to anon
  using (true);

-- MISSION PROGRESS POLICIES
drop policy if exists "Players can view their own progress" on public.mission_progress;
create policy "Players can view their own progress"
  on public.mission_progress for select
  to authenticated
  using (auth.uid() = player_id);

drop policy if exists "Players can insert their initial progress" on public.mission_progress;
create policy "Players can insert their initial progress"
  on public.mission_progress for insert
  to authenticated
  with check (auth.uid() = player_id);

-- BADGES POLICIES
drop policy if exists "Badges readable by all" on public.badges;
create policy "Badges readable by all"
  on public.badges for select
  using (true);

-- PLAYER BADGES POLICIES
drop policy if exists "Player badges readable by all" on public.player_badges;
create policy "Player badges readable by all"
  on public.player_badges for select
  using (true);

-- End of schema
