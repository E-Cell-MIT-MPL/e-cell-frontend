begin;

create table public.business_mandate_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.business_mandate_admins enable row level security;
revoke all on table public.business_mandate_admins from public, anon, authenticated;

create function public.is_business_mandate_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.business_mandate_admins as admin
    where admin.user_id = (select auth.uid())
  );
$$;

create policy "Business Mandate organizers can read pitch decks"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'business-mandate-decks'
    and name ~ '^[0-9a-f-]{36}/pitch-deck[.]pdf$'
    and (select public.is_business_mandate_admin())
  );

create function public.business_mandate_review_teams()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_business_mandate_admin() then
    raise exception 'Organizer access required' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(to_jsonb(review) order by review.team_name, review.team_id)
    from (
      select team.id as team_id, team.team_name, team.college,
             exists (
               select 1 from storage.objects as deck
               where deck.bucket_id = 'business-mandate-decks'
                 and deck.name = team.id::text || '/pitch-deck.pdf'
             ) as has_deck,
             result.status, result.published_at
      from public.business_mandate_teams as team
      left join public.business_mandate_round1_results as result on result.team_id = team.id
    ) as review
  ), '[]'::jsonb);
end;
$$;

create function public.business_mandate_save_decision(p_team_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_business_mandate_admin() then
    raise exception 'Organizer access required' using errcode = '42501';
  end if;
  if p_team_id is null or p_status is null or p_status not in ('qualified', 'not_qualified') then
    raise exception 'Invalid team or decision' using errcode = '22023';
  end if;

  -- Serialize draft writes with publication and concurrent organizer edits.
  lock table public.business_mandate_round1_results in share row exclusive mode;

  if exists (
    select 1 from public.business_mandate_round1_results
    where team_id = p_team_id and published_at is not null
  ) then
    raise exception 'Published or scheduled results cannot be changed here' using errcode = 'P0001';
  end if;

  update public.business_mandate_round1_results
  set status = p_status
  where team_id = p_team_id;
  if not found then
    insert into public.business_mandate_round1_results (team_id, status)
    select id, p_status from public.business_mandate_teams where id = p_team_id;
    if not found then
      raise exception 'Team does not exist' using errcode = '22023';
    end if;
  end if;
end;
$$;

create function public.business_mandate_publish_results()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  result_count integer;
begin
  if not public.is_business_mandate_admin() then
    raise exception 'Organizer access required' using errcode = '42501';
  end if;

  -- Stabilize the roster and draft decisions for the duration of publication.
  lock table public.business_mandate_teams in share mode;
  lock table public.business_mandate_round1_results in share row exclusive mode;

  if exists (
    select 1 from public.business_mandate_teams as team
    where not exists (
      select 1 from public.business_mandate_round1_results as result
      where result.team_id = team.id
        and result.status in ('qualified', 'not_qualified')
    )
  ) then
    raise exception 'Every registered team needs a decision' using errcode = 'P0001';
  end if;

  update public.business_mandate_round1_results
  set published_at = statement_timestamp()
  where published_at is null;

  get diagnostics result_count = row_count;
  return result_count;
end;
$$;

revoke all on function public.is_business_mandate_admin() from public, anon, authenticated;
revoke all on function public.business_mandate_review_teams() from public, anon, authenticated;
revoke all on function public.business_mandate_save_decision(uuid, text) from public, anon, authenticated;
revoke all on function public.business_mandate_publish_results() from public, anon, authenticated;

grant execute on function public.is_business_mandate_admin() to authenticated;
grant execute on function public.business_mandate_review_teams() to authenticated;
grant execute on function public.business_mandate_save_decision(uuid, text) to authenticated;
grant execute on function public.business_mandate_publish_results() to authenticated;

commit;
