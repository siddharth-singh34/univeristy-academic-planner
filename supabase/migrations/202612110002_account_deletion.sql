begin;

create table planner_private.account_deletions (
  owner_id uuid primary key,
  deleted_at timestamptz not null default clock_timestamp()
);
revoke all on planner_private.account_deletions from public, anon, authenticated, planner_writer;
alter table planner_private.account_deletions enable row level security;

create function planner_private.record_account_deletion()
returns trigger language plpgsql security definer set search_path = '' as $deletion$
begin
  if exists (select 1 from public.academic_records where owner_id = old.id) then
    insert into planner_private.account_deletions (owner_id) values (old.id)
      on conflict (owner_id) do update set deleted_at = excluded.deleted_at;
  end if;
  return old;
end
$deletion$;
revoke all on function planner_private.record_account_deletion() from public, anon, authenticated;

create trigger planner_account_deletion before delete on auth.users
  for each row execute function planner_private.record_account_deletion();

create function public.planner_recent_session()
returns boolean language sql stable security definer set search_path = '' as $session$
  select exists (
    select 1 from auth.sessions as session
    where session.user_id = (select auth.uid())
      and session.id::text = (select auth.jwt()->>'session_id')
      and session.created_at >= statement_timestamp() - interval '10 minutes'
  )
$session$;
revoke all on function public.planner_recent_session() from public, anon;
grant execute on function public.planner_recent_session() to authenticated;

commit;
