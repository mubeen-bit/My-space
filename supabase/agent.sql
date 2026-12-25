-- Lets an AI assistant manage posts through /api/mcp (see docs/agent.md).
-- Run after schema.sql: put your project URL in private.project_url() below, paste everything
-- into the Supabase SQL editor and run. Safe to run again.
begin;

-- Not one of the schemas the API serves, and nobody but the owner gets access.
create schema if not exists private;

create table if not exists private.agent_tokens (
  hash bytea primary key, -- SHA-256 of the token; the token itself is never stored
  name text not null unique,
  created_at timestamptz not null default now()
);
alter table private.agent_tokens enable row level security;
revoke all on private.agent_tokens from public, anon, authenticated;

-- A plain hash is enough because the tokens are long and random, not passwords.
create or replace function private.require_agent(token text)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if token is null or not exists (
    select 1 from private.agent_tokens t
    where t.hash = sha256(convert_to(token, 'UTF8'))
  ) then
    raise exception 'Invalid agent token.' using errcode = '28000';
  end if;
end;
$$;
revoke all on function private.require_agent(text) from public, anon, authenticated;

-- EDIT THIS: the value of NEXT_PUBLIC_SUPABASE_URL. Until then, posts sent with an image are
-- refused; everything else works.
create or replace function private.project_url()
returns text
language sql
immutable
set search_path = ''
as $$
  select 'https://YOUR-PROJECT.supabase.co';
$$;
revoke all on function private.project_url() from public, anon, authenticated;

-- The rules of lib/schema.ts, for calls that do not come through the site: keep both the
-- same. Checks only the fields in sent, so an older value never blocks another change.
-- Lengths count characters, where lib/schema.ts counts an emoji as two or more.
create or replace function private.clean_post(p public.posts, sent jsonb)
returns public.posts
language plpgsql
stable
set search_path = ''
as $$
declare
  bucket text := rtrim(private.project_url(), '/') || '/storage/v1/object/public/images/';
  problem text;
begin
  if jsonb_typeof(sent) is distinct from 'object' then
    raise exception 'The post must be a JSON object.' using errcode = '22023';
  end if;
  problem := case
    when sent ? 'slug' and char_length(p.slug) > 200
      then 'slug must have at most 200 characters.'
    when sent ? 'title' and (p.title is null or p.title !~ '\S' or char_length(p.title) > 200)
      then 'title must be text of 1 to 200 characters.'
    when sent ? 'summary' and char_length(p.summary) > 500
      then 'summary must be text of at most 500 characters.'
    when sent ? 'label' and char_length(p.label) > 200
      then 'label must be text of at most 200 characters.'
    when sent ? 'body' and char_length(p.body) > 200000
      then 'body must be text of at most 200000 characters.'
    when sent ? 'tags' and (array_ndims(p.tags) > 1
      or cardinality(p.tags) > (select count(distinct t) from unnest(p.tags) t))
      then 'tags must be a list without repeats.'
    when sent ? 'tech' and (array_ndims(p.tech) > 1 or cardinality(p.tech) > 20
      or exists (select 1 from unnest(p.tech) t
        where t is null or t !~ '\S' or char_length(t) > 50))
      then 'tech must be a list of at most 20 texts of 1 to 50 characters.'
    when sent ? 'event_date'
      and p.event_date not between date '0001-01-01' and date '9999-12-31'
      then 'event_date must be a date like 2026-01-31.'
    when sent ? 'image' and p.image is not null and bucket like '%YOUR-PROJECT%'
      then 'Set the project URL in supabase/agent.sql and run it again to use images.'
    when sent ? 'image' and (left(p.image, length(bucket)) <> bucket
      or substr(p.image, length(bucket) + 1) !~ '^[A-Za-z0-9_-]+\.[A-Za-z0-9_]+$')
      then 'image must be null or the URL of an image uploaded to this site.'
  end;
  if problem is not null then
    raise exception '%', problem using errcode = '22023';
  end if;
  if sent ? 'title' then p.title := regexp_replace(p.title, '^\s+|\s+$', '', 'g'); end if;
  if sent ? 'body' and p.body !~ '\S' then p.body := ''; end if; -- blank means no page
  return p;
end;
$$;
revoke all on function private.clean_post(public.posts, jsonb) from public, anon, authenticated;

-- Each function below runs as its owner, so it can see drafts and write. That is safe only
-- because the first thing it does is check the token. There is no delete.

create or replace function public.agent_check(token text)
returns void
language sql
stable
security definer
set search_path = ''
as $$
  select private.require_agent(token);
$$;

create or replace function public.agent_list_posts(token text)
returns setof public.posts
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_agent(token);
  return query
    select * from public.posts p order by p.event_date desc, p.created_at desc, p.id;
end;
$$;

create or replace function public.agent_get_post(token text, post_id uuid)
returns setof public.posts
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_agent(token);
  return query select * from public.posts p where p.id = post_id;
end;
$$;

-- Always a draft: a status in new_post is ignored.
create or replace function public.agent_create_post(token text, new_post jsonb)
returns setof public.posts
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_agent(token);
  return query
    insert into public.posts
      (slug, title, tags, summary, label, body, tech, image, event_date, status)
    select r.slug, r.title, coalesce(r.tags, '{}'), coalesce(r.summary, ''),
      coalesce(r.label, ''), coalesce(r.body, ''), coalesce(r.tech, '{}'), r.image,
      coalesce(r.event_date, current_date), 'draft'
    from private.clean_post(jsonb_populate_record(null::public.posts, new_post), new_post) r
    returning *;
end;
$$;

-- Fields missing from changes stay as they are. The id, slug and status never change here.
create or replace function public.agent_update_post(token text, post_id uuid, changes jsonb)
returns setof public.posts
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_agent(token);
  return query
    update public.posts p
    set (title, tags, summary, label, body, tech, image, event_date) = (
      select r.title, r.tags, r.summary, r.label, r.body, r.tech, r.image, r.event_date
      from private.clean_post(jsonb_populate_record(p, changes), changes) r
    )
    where p.id = post_id
    returning p.*;
end;
$$;

create or replace function public.agent_set_published(token text, post_id uuid, published boolean)
returns setof public.posts
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_agent(token);
  if published is null then
    raise exception 'published must be true or false.' using errcode = '22023';
  end if;
  return query
    update public.posts p
    set status = case when published then 'published' else 'draft' end
    where p.id = post_id
    returning p.*;
end;
$$;

-- The site calls these with the publishable key, which is the anon role.
revoke all on function
  public.agent_check(text),
  public.agent_list_posts(text),
  public.agent_get_post(text, uuid),
  public.agent_create_post(text, jsonb),
  public.agent_update_post(text, uuid, jsonb),
  public.agent_set_published(text, uuid, boolean)
from public, anon, authenticated;
grant execute on function
  public.agent_check(text),
  public.agent_list_posts(text),
  public.agent_get_post(text, uuid),
  public.agent_create_post(text, jsonb),
  public.agent_update_post(text, uuid, jsonb),
  public.agent_set_published(text, uuid, boolean)
to anon;

commit;

-- Run the statements below one at a time, without the comment marks.
--
-- New token: shown once in the result, only its hash is saved. Use one name per app.
--
--   with new as materialized (
--     select 'agent_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') as token
--   ), saved as (
--     insert into private.agent_tokens (name, hash)
--     select 'claude-code', sha256(convert_to(token, 'UTF8')) from new
--   )
--   select token from new;
--
-- Which tokens exist:
--
--   select name, created_at from private.agent_tokens;
--
-- Revoke one, effective at once:
--
--   delete from private.agent_tokens where name = 'NAME-TO-REVOKE' returning name;
