begin;

create table if not exists public.business_mandate_problem_statements (
  code text primary key check (char_length(trim(code)) > 0),
  number text not null,
  track text not null,
  metric text not null,
  title text not null,
  brief text not null,
  deliverable text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.business_mandate_problem_statements enable row level security;

revoke all on table public.business_mandate_problem_statements from public, anon, authenticated;
grant select on table public.business_mandate_problem_statements to anon, authenticated;

drop policy if exists "Anyone can read active Business Mandate problem statements"
  on public.business_mandate_problem_statements;

create policy "Anyone can read active Business Mandate problem statements"
  on public.business_mandate_problem_statements
  for select
  to anon, authenticated
  using (is_active = true);

insert into public.business_mandate_problem_statements (
  code,
  number,
  track,
  metric,
  title,
  brief,
  deliverable,
  sort_order,
  is_active
)
values
  (
    'ps-01',
    '01',
    'D2C & Quick Commerce',
    'Focus: Contribution margin',
    'Fix dark-store economics in Tier-2 towns',
    'A 15-minute delivery platform sees strong order volume in metros, but new university-town dark stores lose money on small basket sizes, high rider idle time, and perishable spoilage.',
    'Design a localized SKU mix, dispatch batching rule, and pricing model that turns store-level contribution margin positive within two quarters.',
    1,
    true
  ),
  (
    'ps-02',
    '02',
    'Consumer FinTech',
    'Focus: 12-month ARPU',
    'Convert zero-fee student accounts to revenue',
    'A digital banking app acquires thousands of college users with UPI rewards, yet 78% go dormant after graduation before adopting higher-margin credit, savings, or wealth products.',
    'Propose an activation funnel, starter credit-underwriting hook, and campus partner loop that lifts graduate retention without adding friction.',
    2,
    true
  ),
  (
    'ps-03',
    '03',
    'Clean Mobility & B2B',
    'Focus: Utilization & payback',
    'Scale EV charging across commercial parks',
    'An EV infrastructure startup wants to install fast chargers in multi-tenant office hubs, but landlords resist upfront grid upgrades, uneven daytime load, and rigid lease splits.',
    'Structure a capital-light B2B revenue-share model, time-of-day load pricing, and rollout playbook for the first 25 commercial sites.',
    3,
    true
  )
on conflict (code) do nothing;

create table if not exists public.business_mandate_submissions (
  team_id uuid primary key references public.business_mandate_teams (id) on delete cascade,
  problem_statement_code text not null check (char_length(trim(problem_statement_code)) > 0),
  problem_statement_title text not null check (char_length(trim(problem_statement_title)) > 0),
  deck_path text not null check (deck_path ~ '^[0-9a-f-]{36}/pitch-deck[.]pdf$'),
  video_path text check (video_path is null or video_path ~ '^[0-9a-f-]{36}/pitch-video[.](mp4|webm|mov)$'),
  video_mime text,
  video_size_bytes bigint check (video_size_bytes is null or (video_size_bytes > 0 and video_size_bytes <= 52428800)),
  submitted_at timestamptz not null default now()
);

alter table public.business_mandate_submissions enable row level security;

revoke all on table public.business_mandate_submissions from public, anon, authenticated;
grant select, insert on table public.business_mandate_submissions to authenticated;

drop policy if exists "Team leads can read their own Round 1 submission"
  on public.business_mandate_submissions;
drop policy if exists "Team leads can insert their own Round 1 submission"
  on public.business_mandate_submissions;
drop policy if exists "Business Mandate organizers can read all Round 1 submissions"
  on public.business_mandate_submissions;

create policy "Team leads can read their own Round 1 submission"
  on public.business_mandate_submissions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.business_mandate_teams as team
      where team.id = business_mandate_submissions.team_id
        and team.lead_user_id = (select auth.uid())
    )
  );

create policy "Team leads can insert their own Round 1 submission"
  on public.business_mandate_submissions
  for insert
  to authenticated
  with check (
    deck_path = team_id::text || '/pitch-deck.pdf'
    and (
      video_path is null
      or video_path like team_id::text || '/pitch-video.%'
    )
    and exists (
      select 1
      from public.business_mandate_teams as team
      where team.id = business_mandate_submissions.team_id
        and team.lead_user_id = (select auth.uid())
    )
  );

create policy "Business Mandate organizers can read all Round 1 submissions"
  on public.business_mandate_submissions
  for select
  to authenticated
  using ((select public.is_business_mandate_admin()));

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'business-mandate-videos',
  'business-mandate-videos',
  false,
  52428800,
  array['video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Team leads can upload pending pitch decks on retry"
  on storage.objects;
drop policy if exists "Team leads can upload their own pitch video"
  on storage.objects;
drop policy if exists "Team leads can update pending pitch video on retry"
  on storage.objects;
drop policy if exists "Team leads can read their own pitch video"
  on storage.objects;
drop policy if exists "Business Mandate organizers can read pitch videos"
  on storage.objects;

-- Allow retrying deck upload only before the team's submission record is finalized.
create policy "Team leads can upload pending pitch decks on retry"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'business-mandate-decks'
    and name ~ '^[0-9a-f-]{36}/pitch-deck[.]pdf$'
    and exists (
      select 1
      from public.business_mandate_teams as team
      where team.id::text = (storage.foldername(name))[1]
        and team.lead_user_id = (select auth.uid())
    )
    and not exists (
      select 1
      from public.business_mandate_submissions as sub
      where sub.team_id::text = (storage.foldername(name))[1]
    )
  )
  with check (
    bucket_id = 'business-mandate-decks'
    and name ~ '^[0-9a-f-]{36}/pitch-deck[.]pdf$'
  );

create policy "Team leads can upload their own pitch video"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'business-mandate-videos'
    and name ~ '^[0-9a-f-]{36}/pitch-video[.](mp4|webm|mov)$'
    and exists (
      select 1
      from public.business_mandate_teams as team
      where team.id::text = (storage.foldername(name))[1]
        and team.lead_user_id = (select auth.uid())
    )
    and not exists (
      select 1
      from public.business_mandate_submissions as sub
      where sub.team_id::text = (storage.foldername(name))[1]
    )
  );

create policy "Team leads can update pending pitch video on retry"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'business-mandate-videos'
    and name ~ '^[0-9a-f-]{36}/pitch-video[.](mp4|webm|mov)$'
    and exists (
      select 1
      from public.business_mandate_teams as team
      where team.id::text = (storage.foldername(name))[1]
        and team.lead_user_id = (select auth.uid())
    )
    and not exists (
      select 1
      from public.business_mandate_submissions as sub
      where sub.team_id::text = (storage.foldername(name))[1]
    )
  )
  with check (
    bucket_id = 'business-mandate-videos'
    and name ~ '^[0-9a-f-]{36}/pitch-video[.](mp4|webm|mov)$'
  );

create policy "Team leads can read their own pitch video"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'business-mandate-videos'
    and name ~ '^[0-9a-f-]{36}/pitch-video[.](mp4|webm|mov)$'
    and exists (
      select 1
      from public.business_mandate_teams as team
      where team.id::text = (storage.foldername(name))[1]
        and team.lead_user_id = (select auth.uid())
    )
  );

create policy "Business Mandate organizers can read pitch videos"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'business-mandate-videos'
    and name ~ '^[0-9a-f-]{36}/pitch-video[.](mp4|webm|mov)$'
    and (select public.is_business_mandate_admin())
  );

create or replace function public.business_mandate_review_teams()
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
      select
        team.id as team_id,
        team.team_name,
        team.college,
        (
          sub.deck_path is not null
          or deck.id is not null
        ) as has_deck,
        (
          sub.video_path is not null
          or video_obj.name is not null
        ) as has_video,
        coalesce(sub.video_path, video_obj.name) as video_path,
        sub.problem_statement_code,
        sub.problem_statement_title,
        coalesce(sub.submitted_at, deck.created_at) as submitted_at,
        result.status,
        result.published_at
      from public.business_mandate_teams as team
      left join public.business_mandate_submissions as sub
        on sub.team_id = team.id
      left join storage.objects as deck
        on deck.bucket_id = 'business-mandate-decks'
       and deck.name = team.id::text || '/pitch-deck.pdf'
      left join lateral (
        select obj.name
        from storage.objects as obj
        where obj.bucket_id = 'business-mandate-videos'
          and obj.name like team.id::text || '/pitch-video.%'
        order by obj.created_at desc
        limit 1
      ) as video_obj on true
      left join public.business_mandate_round1_results as result
        on result.team_id = team.id
    ) as review
  ), '[]'::jsonb);
end;
$$;

commit;
