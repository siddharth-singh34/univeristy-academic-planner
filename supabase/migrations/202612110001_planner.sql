begin;

create schema planner_private;
revoke all on schema planner_private from public;
create role planner_writer noinherit nologin nobypassrls;
grant usage on schema public, planner_private to planner_writer;

-- Hosted Supabase does not allow postgres to grant access to the Auth schema.
create function planner_private.request_owner()
returns uuid language sql stable security definer set search_path = '' as $owner$
  select auth.uid()
$owner$;
revoke all on function planner_private.request_owner() from public;
grant execute on function planner_private.request_owner() to planner_writer;

create table public.academic_records (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  version integer not null default 0 check (version >= 0),
  curriculum_release text not null default 'hku-beng-compsc-2025-26/2026-10'
    check (curriculum_release = 'hku-beng-compsc-2025-26/2026-10'),
  active_term text not null check (active_term ~ '^[0-9]{4}-[0-9]{2}-(s1|s2|summer)$')
);

create table public.record_courses (
  owner_id uuid references public.academic_records(owner_id) on delete cascade,
  course_code text check (course_code ~ '^[A-Z][A-Z0-9-]{0,23}$'),
  primary key (owner_id, course_code)
);

create table public.course_attempts (
  owner_id uuid,
  id uuid,
  course_code text not null,
  position integer not null check (position > 0),
  term_id text not null check (term_id ~ '^[0-9]{4}-[0-9]{2}-(s1|s2|summer)$'),
  credits numeric(6,3) not null check (credits between 0 and 240),
  details jsonb not null check (
    jsonb_typeof(details->'result') is not distinct from 'object' and
    coalesce(details->'result'->>'kind', '') in ('in-progress', 'letter-grade', 'pass-fail', 'transfer-credit', 'advanced-standing') and
    jsonb_typeof(details->'title') is not distinct from 'string' and
    length(details->>'title') <= 120 and
    jsonb_typeof(details->'instructor') is not distinct from 'string' and
    length(details->>'instructor') <= 120 and
    jsonb_typeof(details->'archived') is not distinct from 'boolean'
  ),
  primary key (owner_id, id),
  foreign key (owner_id, course_code) references public.record_courses(owner_id, course_code) on delete cascade
);

create table public.plans (
  owner_id uuid references public.academic_records(owner_id) on delete cascade,
  id uuid,
  position integer not null check (position > 0),
  name text not null check (length(btrim(name)) between 1 and 120),
  primary key (owner_id, id)
);

create table public.plan_items (
  owner_id uuid,
  plan_id uuid,
  position integer check (position > 0),
  course_code text not null check (course_code ~ '^[A-Z][A-Z0-9-]{0,23}$'),
  term_id text not null check (term_id ~ '^[0-9]{4}-[0-9]{2}-(s1|s2|summer)$'),
  details jsonb not null check (jsonb_typeof(details) = 'object'),
  primary key (owner_id, plan_id, position),
  unique (owner_id, plan_id, course_code, term_id),
  foreign key (owner_id, plan_id) references public.plans(owner_id, id) on delete cascade
);

create table public.calendar_events (
  owner_id uuid references public.academic_records(owner_id) on delete cascade,
  id uuid,
  position integer not null check (position > 0),
  event_date date not null,
  details jsonb not null check (coalesce(details->>'kind', '') in ('class', 'exam') and
    length(coalesce(details->>'title', '')) between 1 and 120),
  primary key (owner_id, id)
);

create table public.tasks (
  owner_id uuid references public.academic_records(owner_id) on delete cascade,
  id uuid,
  position integer not null check (position > 0),
  due_date date not null,
  details jsonb not null check (coalesce(details->>'kind', '') = 'assignment' and
    length(coalesce(details->>'title', '')) between 1 and 120),
  primary key (owner_id, id)
);

create table planner_private.mutation_receipts (
  owner_id uuid references public.academic_records(owner_id) on delete cascade,
  request_id uuid,
  fingerprint bytea not null,
  version integer not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (owner_id, request_id)
);

do $permissions$
declare
  relation regclass;
begin
  foreach relation in array array['public.academic_records', 'public.record_courses', 'public.course_attempts',
    'public.plans', 'public.plan_items', 'public.calendar_events', 'public.tasks']::regclass[]
  loop
    execute format('alter table %s enable row level security', relation);
    execute format('revoke all on %s from public, anon, authenticated', relation);
    execute format('grant select on %s to authenticated', relation);
    execute format('grant select, insert, update, delete on %s to planner_writer', relation);
    execute format('create policy owner_read on %s for select to authenticated using (owner_id = (select auth.uid()))', relation);
    execute format('create policy owner_write on %s for all to planner_writer using (owner_id = (select planner_private.request_owner())) with check (owner_id = (select planner_private.request_owner()))', relation);
  end loop;
end $permissions$;

alter table planner_private.mutation_receipts enable row level security;
grant select, insert, delete on planner_private.mutation_receipts to planner_writer;
create policy owner_receipts on planner_private.mutation_receipts to planner_writer
  using (owner_id = (select planner_private.request_owner())) with check (owner_id = (select planner_private.request_owner()));

create function public.load_planner()
returns jsonb language sql stable security invoker set search_path = '' as $load$
  select jsonb_build_object(
    'version', record.version,
    'data', jsonb_build_object(
      'activeTerm', record.active_term,
      'courses', coalesce((
        select jsonb_agg(attempt.details || jsonb_build_object('id', attempt.id, 'courseCode', attempt.course_code,
          'termId', attempt.term_id, 'credits', attempt.credits) order by attempt.position)
        from public.course_attempts attempt where attempt.owner_id = record.owner_id
      ), '[]'::jsonb),
      'plans', coalesce((
        select jsonb_agg(jsonb_build_object('id', plan.id, 'name', plan.name, 'courses', coalesce((
          select jsonb_agg(item.details || jsonb_build_object('courseCode', item.course_code, 'termId', item.term_id) order by item.position)
          from public.plan_items item where item.owner_id = plan.owner_id and item.plan_id = plan.id
        ), '[]'::jsonb)) order by plan.position)
        from public.plans plan where plan.owner_id = record.owner_id
      ), '[]'::jsonb),
      'events', coalesce((
        select jsonb_agg(event.details || jsonb_build_object('id', event.id, 'date', event.date) order by event.position)
        from (
          select id, position, event_date as date, details from public.calendar_events where owner_id = record.owner_id
          union all
          select id, position, due_date as date, details from public.tasks where owner_id = record.owner_id
        ) event
      ), '[]'::jsonb)
    )
  )
  from public.academic_records record where record.owner_id = (select auth.uid())
$load$;

create function public.save_planner(expected_version integer, mutation_id uuid, payload jsonb)
returns integer language plpgsql security definer set search_path = '' as $save$
declare
  owner uuid := planner_private.request_owner();
  current_version integer;
  signature bytea;
  receipt planner_private.mutation_receipts%rowtype;
begin
  if owner is null then raise exception using errcode = '42501', message = 'Sign-in required'; end if;
  if expected_version is null or expected_version < 0 or mutation_id is null or
    payload is null or octet_length(payload::text) > 262144 or
    jsonb_typeof(payload->'courses') is distinct from 'array' or
    jsonb_typeof(payload->'plans') is distinct from 'array' or
    jsonb_typeof(payload->'events') is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Invalid planner payload';
  end if;
  if jsonb_array_length(payload->'courses') > 300 or jsonb_array_length(payload->'plans') not between 1 and 20 or
    jsonb_array_length(payload->'events') > 500 or exists (
      select 1 from jsonb_array_elements(payload->'events') event
      where coalesce(event->>'kind', '') not in ('class', 'exam', 'assignment')
    ) or exists (
      select 1 from jsonb_array_elements(payload->'plans') plan
      where case when jsonb_typeof(plan->'courses') is distinct from 'array' then true
        else jsonb_array_length(plan->'courses') > 150 end
    ) then raise exception using errcode = '22023', message = 'Planner limits exceeded'; end if;

  insert into public.academic_records (owner_id, active_term) values (owner, payload->>'activeTerm')
    on conflict (owner_id) do nothing;
  select version into current_version from public.academic_records where owner_id = owner for update;
  signature := sha256(convert_to(jsonb_build_array(expected_version, payload)::text, 'UTF8'));
  select * into receipt from planner_private.mutation_receipts where owner_id = owner and request_id = mutation_id;
  if found then
    if receipt.fingerprint <> signature then raise exception using errcode = '22023', message = 'Request ID already used'; end if;
    return receipt.version;
  end if;
  if current_version <> expected_version then
    raise exception using errcode = '40001', message = 'Planner version conflict';
  end if;

  delete from public.record_courses where owner_id = owner;
  delete from public.plans where owner_id = owner;
  delete from public.calendar_events where owner_id = owner;
  delete from public.tasks where owner_id = owner;

  insert into public.record_courses (owner_id, course_code)
    select distinct owner, value->>'courseCode' from jsonb_array_elements(payload->'courses');
  insert into public.course_attempts (owner_id, id, course_code, position, term_id, credits, details)
    select owner, (value->>'id')::uuid, value->>'courseCode', ordinality, value->>'termId', (value->>'credits')::numeric,
      value - array['id','courseCode','termId','credits'] from jsonb_array_elements(payload->'courses') with ordinality;
  insert into public.plans (owner_id, id, position, name)
    select owner, (value->>'id')::uuid, ordinality, value->>'name'
      from jsonb_array_elements(payload->'plans') with ordinality;
  insert into public.plan_items (owner_id, plan_id, position, course_code, term_id, details)
    select owner, (plan->>'id')::uuid, item.ordinality, item.value->>'courseCode', item.value->>'termId',
      item.value - array['courseCode','termId']
      from jsonb_array_elements(payload->'plans') plan
      cross join lateral jsonb_array_elements(plan->'courses') with ordinality item;
  insert into public.calendar_events (owner_id, id, position, event_date, details)
    select owner, (value->>'id')::uuid, ordinality, (value->>'date')::date, value - array['id','date']
      from jsonb_array_elements(payload->'events') with ordinality where value->>'kind' <> 'assignment';
  insert into public.tasks (owner_id, id, position, due_date, details)
    select owner, (value->>'id')::uuid, ordinality, (value->>'date')::date, value - array['id','date']
      from jsonb_array_elements(payload->'events') with ordinality where value->>'kind' = 'assignment';

  update public.academic_records set active_term = payload->>'activeTerm', version = current_version + 1 where owner_id = owner;
  delete from planner_private.mutation_receipts where owner_id = owner and created_at < clock_timestamp() - interval '2 days';
  insert into planner_private.mutation_receipts (owner_id, request_id, fingerprint, version)
    values (owner, mutation_id, signature, current_version + 1);
  return current_version + 1;
end
$save$;
revoke all on function public.save_planner(integer, uuid, jsonb) from public, anon;
revoke all on function public.load_planner() from public, anon;
grant execute on function public.save_planner(integer, uuid, jsonb), public.load_planner() to authenticated;

-- A managed migration role needs temporary membership and schema CREATE to transfer ownership.
grant planner_writer to current_user with set true, inherit false;
grant create on schema public to planner_writer;
alter function public.save_planner(integer, uuid, jsonb) owner to planner_writer;
revoke create on schema public from planner_writer;
revoke planner_writer from current_user;

commit;
