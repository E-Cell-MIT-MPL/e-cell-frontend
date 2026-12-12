begin;

drop trigger if exists on_auth_user_profile_sync on auth.users;

drop table if exists public.team_members;
drop table if exists public.teams;
drop table if exists public.problem_statements;
drop table if exists public.profiles;

drop schema if exists business_mandate_private cascade;

update storage.buckets
set file_size_limit = 20971520
where id = 'business-mandate-decks';

commit;
