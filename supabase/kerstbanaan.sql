-- =====================================================================
--  Operatie Kerstbanaan — database (lives in the "Lost Strategy" Supabase project; already set up)
--  Paste into Supabase → SQL Editor → Run. Safe to run again.
--
--  * kb_games holds one row per game session (a 4-letter code). It holds
--    only progress — no answers — so the browser may read it, which is
--    what drives the live updates on the laptop and the four phones.
--  * Answers are checked inside kb_try(); they never reach the browser.
-- =====================================================================

create table if not exists public.kb_games (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  phase       int  not null default 0,          -- 0 lobby · 1–5 phases · 6 escaped
  flags       jsonb not null default '{}',      -- sub-steps done (intercom, police, radar)
  joined      jsonb not null default '{}',      -- team -> time they joined
  hints       jsonb not null default '{}',      -- phase -> hints used (0–3)
  mistakes    int  not null default 0,
  last_event  jsonb,                            -- {kind, text, at} for sounds/messages on all screens
  started_at  timestamptz,
  finished_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.kb_games enable row level security;
drop policy if exists "kb games are readable" on public.kb_games;
create policy "kb games are readable" on public.kb_games for select to anon, authenticated using (true);
grant select on public.kb_games to anon, authenticated;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'kb_games') then
    alter publication supabase_realtime add table public.kb_games;
  end if;
end $$;

create or replace function public._kb_norm(t text) returns text
language sql immutable as $$ select upper(regexp_replace(coalesce(t, ''), '[^A-Za-z0-9]', '', 'g')) $$;

-- new game session: returns its code
create or replace function public.kb_new() returns text
language plpgsql security definer set search_path = public as $$
declare a text := 'ABCDEFGHJKLMNPRSTUVWXYZ'; c text;
begin
  delete from kb_games where created_at < now() - interval '7 days';
  loop
    c := '';
    for i in 1..4 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from kb_games where code = c);
  end loop;
  insert into kb_games (code) values (c);
  return c;
end $$;

create or replace function public.kb_join(p_code text, p_team text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if p_team not in ('barabara', 'rotsvast', 'nekstad', 'kalkwijk') then return '{"ok":false,"reason":"team"}'; end if;
  update kb_games set joined = joined || jsonb_build_object(p_team, now()), updated_at = now()
   where code = _kb_norm(p_code);
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  return '{"ok":true}';
end $$;

create or replace function public.kb_start(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  update kb_games set phase = 1, started_at = coalesce(started_at, now()), updated_at = now(),
    last_event = jsonb_build_object('kind', 'start', 'at', now())
   where code = _kb_norm(p_code) and phase = 0;
  return jsonb_build_object('ok', found);
end $$;

create or replace function public.kb_hint(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g kb_games; n int;
begin
  select * into g from kb_games where code = _kb_norm(p_code);
  if not found or g.phase not between 1 and 5 then return '{"ok":false}'; end if;
  n := least(3, coalesce((g.hints->>g.phase::text)::int, 0) + 1);
  update kb_games set hints = hints || jsonb_build_object(g.phase::text, n), updated_at = now() where id = g.id;
  return jsonb_build_object('ok', true, 'level', n);
end $$;

-- restart the same session from the lobby (keeps the teams that joined)
create or replace function public.kb_reset(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  update kb_games set phase = 0, flags = '{}', hints = '{}', mistakes = 0, last_event = null,
    started_at = null, finished_at = null, updated_at = now()
   where code = _kb_norm(p_code);
  return jsonb_build_object('ok', found);
end $$;

-- try an answer. p_step names the puzzle; the answer is checked here only.
create or replace function public.kb_try(p_code text, p_step text, p_answer text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g kb_games; a text := _kb_norm(p_answer); ok boolean := false; need int; nextphase int; ev text;
begin
  select * into g from kb_games where code = _kb_norm(p_code) for update;
  if not found then return '{"ok":false,"reason":"code"}'; end if;

  -- which phase each step belongs to, the answer, and what happens when it's right
  need := case p_step
    when 'lock1' then 1
    when 'p2_intercom' then 2 when 'p2_bevel' then 2 when 'lock2' then 2
    when 'p3_gate' then 3
    when 'p4_radar' then 4 when 'lock4' then 4
    when 'lock5' then 5 else null end;
  if need is null then return '{"ok":false,"reason":"step"}'; end if;
  if g.phase <> need then return jsonb_build_object('ok', false, 'reason', 'phase', 'phase', g.phase); end if;

  ok := case p_step
    when 'lock1'       then a = '471'
    when 'p2_intercom' then a = '6KOERIER'
    when 'p2_bevel'    then a = 'W1225' and (g.flags ? 'intercom')
    when 'lock2'       then a = 'NL7309' and (g.flags ? 'police')
    when 'p3_gate'     then a = 'KB8821197'
    when 'p4_radar'    then a = 'KC77'
    when 'lock4'       then a = 'KC773153B'
    when 'lock5'       then a = '27681064'
  end;

  if not ok then
    update kb_games set mistakes = mistakes + 1, updated_at = now() where id = g.id;
    return '{"ok":false,"reason":"wrong"}';
  end if;

  nextphase := case p_step when 'lock1' then 2 when 'lock2' then 3 when 'p3_gate' then 4 when 'lock4' then 5 when 'lock5' then 6 else g.phase end;
  ev := case p_step
    when 'lock1' then 'lock1' when 'lock2' then 'lock2' when 'p3_gate' then 'lock3'
    when 'lock4' then 'lock4' when 'lock5' then 'escaped'
    when 'p2_intercom' then 'intercom' when 'p2_bevel' then 'police' when 'p4_radar' then 'radar' end;

  update kb_games set
    phase = nextphase,
    flags = case p_step when 'p2_intercom' then flags || '{"intercom":true}'
                        when 'p2_bevel'    then flags || '{"police":true}'
                        when 'p4_radar'    then flags || '{"radar":true}'
                        else flags end,
    finished_at = case when nextphase = 6 then now() else finished_at end,
    last_event = jsonb_build_object('kind', ev, 'at', now()),
    updated_at = now()
  where id = g.id;
  return jsonb_build_object('ok', true, 'event', ev, 'phase', nextphase);
end $$;

revoke all on function public.kb_new(), public.kb_join(text, text), public.kb_start(text), public.kb_hint(text),
  public.kb_reset(text), public.kb_try(text, text, text) from public;
grant execute on function public.kb_new(), public.kb_join(text, text), public.kb_start(text), public.kb_hint(text),
  public.kb_reset(text), public.kb_try(text, text, text) to anon, authenticated;
