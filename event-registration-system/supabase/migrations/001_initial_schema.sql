-- ============================================================================
-- EventGrid — Supabase PostgreSQL Initial Migration
-- Covers: tables, foreign keys, unique constraints, indexes, RLS policies,
-- atomic registration RPC (with FOR UPDATE locking), and waitlist promotion.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles (stores role for strict server-side RBAC)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text not null unique,
  role text not null default 'participant' check (role in ('participant', 'organiser')),
  created_at timestamptz not null default now()
);

-- Automatically provision a participant profile on Supabase Auth signup.
-- Notice role is hardcoded to 'participant'; promote organisers manually via SQL.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    'participant'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Events Table
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) >= 3),
  description text not null,
  category text not null default 'Conference',
  event_date timestamptz not null,
  venue text not null,
  capacity integer not null check (capacity > 0 and capacity <= 5000),
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_events_date on public.events (event_date asc);
create index if not exists idx_events_category on public.events (category);

-- 3. Registrations Table
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text not null,
  phone text not null,
  status text not null check (status in ('confirmed', 'waitlisted', 'cancelled')),
  waitlist_position integer check (waitlist_position is null or waitlist_position > 0),
  created_at timestamptz not null default now()
);

-- Prevent duplicate active registrations for the same event and email (case-insensitive)
create unique index if not exists idx_unique_active_registration
  on public.registrations (event_id, lower(email))
  where status <> 'cancelled';

create index if not exists idx_registrations_event_status
  on public.registrations (event_id, status, waitlist_position, created_at);

create index if not exists idx_registrations_user
  on public.registrations (user_id);

-- Helper: check if the current authenticated user is an organiser
create or replace function public.is_organiser()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'organiser'
  );
$$;

-- 4. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.registrations enable row level security;

-- Profiles policies: users read only their own profile; organisers can view all.
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_organiser());

create policy "Users can update own name only"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- Events policies: public read; organiser-only mutations.
create policy "Public can read events"
  on public.events for select
  using (true);

create policy "Organisers can insert events"
  on public.events for insert
  with check (public.is_organiser());

create policy "Organisers can update events"
  on public.events for update
  using (public.is_organiser())
  with check (public.is_organiser());

create policy "Organisers can delete events"
  on public.events for delete
  using (public.is_organiser());

-- Registrations policies: participants read own rows; organisers read all.
-- Direct INSERT is intentionally omitted so seat allocation MUST flow through register_for_event().
create policy "Participants read own registrations"
  on public.registrations for select
  using (auth.uid() = user_id or public.is_organiser());

-- 5. Atomic Seat Allocation RPC (FOR UPDATE row lock prevents overbooking)
create or replace function public.register_for_event(
  p_event_id uuid,
  p_full_name text,
  p_email text,
  p_phone text,
  p_user_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events%rowtype;
  v_confirmed_count integer;
  v_next_waitlist integer;
  v_status text;
  v_position integer := null;
  v_registration public.registrations%rowtype;
  v_clean_email text := lower(trim(p_email));
  v_effective_user uuid := coalesce(auth.uid(), p_user_id);
begin
  -- Lock the target event row exclusively for the duration of this transaction.
  select * into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'EVENT_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- Check for duplicate active registration for the same event & email.
  if exists (
    select 1
    from public.registrations
    where event_id = p_event_id
      and lower(email) = v_clean_email
      and status <> 'cancelled'
  ) then
    raise exception 'DUPLICATE_REGISTRATION' using errcode = '23505';
  end if;

  -- Count confirmed seats strictly inside the row lock.
  select count(*) into v_confirmed_count
  from public.registrations
  where event_id = p_event_id
    and status = 'confirmed';

  if v_confirmed_count < v_event.capacity then
    v_status := 'confirmed';
    v_position := null;
  else
    select coalesce(max(waitlist_position), 0) + 1 into v_next_waitlist
    from public.registrations
    where event_id = p_event_id
      and status = 'waitlisted';
    v_status := 'waitlisted';
    v_position := v_next_waitlist;
  end if;

  insert into public.registrations (
    event_id,
    user_id,
    full_name,
    email,
    phone,
    status,
    waitlist_position
  ) values (
    p_event_id,
    v_effective_user,
    trim(p_full_name),
    v_clean_email,
    trim(p_phone),
    v_status,
    v_position
  )
  returning * into v_registration;

  return jsonb_build_object(
    'registration', to_jsonb(v_registration),
    'confirmed_count', case when v_status = 'confirmed' then v_confirmed_count + 1 else v_confirmed_count end,
    'capacity', v_event.capacity
  );
end;
$$;

-- 6. Atomic Cancellation + Waitlist Promotion RPC
create or replace function public.cancel_registration_and_promote(
  p_registration_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reg public.registrations%rowtype;
  v_promoted public.registrations%rowtype;
  v_event public.events%rowtype;
begin
  select * into v_reg
  from public.registrations
  where id = p_registration_id;

  if not found then
    raise exception 'REGISTRATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- Only the owner or an organiser can cancel
  if not (public.is_organiser() or (auth.uid() is not null and v_reg.user_id = auth.uid())) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  -- Lock parent event row to keep promotion strictly atomic.
  select * into v_event
  from public.events
  where id = v_reg.event_id
  for update;

  if v_reg.status = 'cancelled' then
    return jsonb_build_object('cancelled', to_jsonb(v_reg), 'promoted', null);
  end if;

  update public.registrations
  set status = 'cancelled', waitlist_position = null
  where id = p_registration_id
  returning * into v_reg;

  -- If a confirmed seat was freed, promote the earliest waiting participant.
  if v_reg.status = 'cancelled' then
    if exists (
      select 1 from public.registrations
      where event_id = v_event.id and status = 'waitlisted'
    ) and (
      select count(*) from public.registrations
      where event_id = v_event.id and status = 'confirmed'
    ) < v_event.capacity then
      select * into v_promoted
      from public.registrations
      where event_id = v_event.id and status = 'waitlisted'
      order by waitlist_position asc nulls last, created_at asc
      limit 1;

      update public.registrations
      set status = 'confirmed', waitlist_position = null
      where id = v_promoted.id
      returning * into v_promoted;

      -- Re-index remaining waitlisted positions cleanly
      with ranked as (
        select id, row_number() over (order by waitlist_position asc nulls last, created_at asc) as pos
        from public.registrations
        where event_id = v_event.id and status = 'waitlisted'
      )
      update public.registrations r
      set waitlist_position = ranked.pos
      from ranked
      where r.id = ranked.id;
    end if;
  end if;

  return jsonb_build_object(
    'cancelled', to_jsonb(v_reg),
    'promoted', case when v_promoted.id is not null then to_jsonb(v_promoted) else null end
  );
end;
$$;

-- Restrict RPC execution explicitly
revoke all on function public.register_for_event(uuid, text, text, text, uuid) from public;
grant execute on function public.register_for_event(uuid, text, text, text, uuid) to authenticated, anon, service_role;

revoke all on function public.cancel_registration_and_promote(uuid) from public;
grant execute on function public.cancel_registration_and_promote(uuid) to authenticated, service_role;

-- 7. Sample Seed Events (safe idempotent seed)
insert into public.events (title, description, category, event_date, venue, capacity, featured)
select * from (values
  (
    'Agentic AI Systems Workshop',
    'Hands-on engineering lab covering multi-step tool-calling agents, structured evaluation harnesses, and safe deployment patterns for full-stack teams.',
    'AI & ML',
    '2027-02-14T10:00:00+05:30'::timestamptz,
    'Alliance Innovation Auditorium, Bengaluru',
    2,
    true
  ),
  (
    'Next.js & PostgreSQL Architecture Summit',
    'Deep-dive conference on React Server Components, Row Level Security, connection pooling, and zero-downtime database migrations.',
    'Full Stack',
    '2027-02-22T09:30:00+05:30'::timestamptz,
    'Koramangala Tech Forum, Bengaluru',
    40,
    true
  ),
  (
    'Spatial Computing & AR/VR Design Studio',
    'Interactive studio exploring Unity XR workflows, 3D usability heuristics, and real-time spatial prototyping with live headset demos.',
    'AR/VR',
    '2027-03-04T14:00:00+05:30'::timestamptz,
    'XR Lab Block B, Bengaluru',
    18,
    true
  ),
  (
    'Bengaluru Product Analytics Meetup',
    'Evening fireside chat and lightning talks focused on event telemetry, cohort modeling, and real-time operational dashboards.',
    'Data',
    '2027-03-18T17:30:00+05:30'::timestamptz,
    'Indiranagar Collective Hall, Bengaluru',
    25,
    false
  ),
  (
    'Cloud Security & Auth Hardening Clinic',
    'Practical workshop covering OAuth 2.0, PKCE, HttpOnly sessions, CSRF defenses, and Supabase RLS policy verification.',
    'Security',
    '2027-03-29T11:00:00+05:30'::timestamptz,
    'HSR Developer Hub, Bengaluru',
    12,
    false
  )
) as seed(title, description, category, event_date, venue, capacity, featured)
where not exists (select 1 from public.events);
