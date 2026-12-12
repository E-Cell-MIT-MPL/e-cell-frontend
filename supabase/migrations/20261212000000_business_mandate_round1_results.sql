begin;

create table if not exists public.business_mandate_round1_results (
  team_id uuid primary key references public.business_mandate_teams (id) on delete cascade,
  status text not null check (status in ('qualified', 'not_qualified')),
  published_at timestamptz
);

alter table public.business_mandate_round1_results
  add column if not exists published_at timestamptz;

comment on column public.business_mandate_round1_results.published_at is
  'Leave null while drafting. Set to the release date and time when ready to publish.';

alter table public.business_mandate_round1_results enable row level security;

revoke all on table public.business_mandate_round1_results from public, anon, authenticated;
grant select (team_id, status) on table public.business_mandate_round1_results to authenticated;

drop policy if exists "Team leads can read their published Round 1 result"
  on public.business_mandate_round1_results;
drop policy if exists "Restrict Round 1 results to their team after publication"
  on public.business_mandate_round1_results;

create policy "Team leads can read their published Round 1 result"
  on public.business_mandate_round1_results
  for select
  to authenticated
  using (true);

-- Restrictive policies also apply when an older permissive policy grants access.
create policy "Restrict Round 1 results to their team after publication"
  on public.business_mandate_round1_results
  as restrictive
  for all
  to anon, authenticated
  using (
    current_user = 'authenticated'
    and published_at <= now()
    and exists (
      select 1
      from public.business_mandate_teams as team
      where team.id = business_mandate_round1_results.team_id
        and team.lead_user_id = (select auth.uid())
    )
  )
  with check (false);

commit;
