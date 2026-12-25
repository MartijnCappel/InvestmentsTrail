-- =====================================================================
--  Detective — "Moord in sporthal De Kolk" (tables dt_, in the "Lost Strategy" Supabase project)
--  Safe to run again: evidence and breakthroughs are upserted by key.
--
--  * Two detectives on phones: the Analist (digital/physical evidence) and the
--    Ondervrager (social/context evidence). Each phone only gets its own evidence.
--  * Suspects are played by Claude in the Edge Function "detective". The server,
--    not the AI, decides breakthroughs: a suspect only gives in when the right
--    evidence is put in front of them (dt_triggers).
--  * dt_ask_begin / dt_ask_finish / dt_report_* can only be called with the
--    service role (from the Edge Function); the browser uses the other dt_* functions.
-- =====================================================================

create table if not exists public.dt_evidence (
  key        text primary key,
  owner      text not null,            -- A (Analist), B (Ondervrager), AB (both)
  sort       int  not null default 0,
  kind       text not null,            -- log chat mail doc video photo
  title      text not null,
  summary    text not null,            -- one line, also what the suspect "sees" when it is put in front of them
  body       text not null default '',
  media      text,                     -- picture/video drawn by the page
  unlocked_by text                     -- null = from the start, else a breakthrough key
);
create table if not exists public.dt_triggers (
  key       text primary key,          -- breakthrough key
  suspect   text not null,
  evidence  text[] not null,           -- any of these, put in front of the suspect, causes it
  requires  text,                      -- another breakthrough that must come first
  feed_title text not null,
  feed_body  text not null
);
create table if not exists public.dt_games (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  host_token  text not null,
  phase       text not null default 'lobby',   -- lobby briefing investigate dossier solved failed
  minutes     int  not null default 45,
  started_at  timestamptz,                    -- start of the investigation
  ends_at     timestamptz,
  unlocked    text[] not null default '{}',
  tips_given  int  not null default 0,
  showing     text,                           -- evidence key on the big screen
  showing_by  text,
  thinking    jsonb not null default '{}',    -- suspect -> time an answer was asked for
  asks        int  not null default 0,
  ready       uuid[] not null default '{}',   -- players who pressed "open dossier"
  attempts    int  not null default 0,
  result      jsonb,
  report      text,
  created_at  timestamptz not null default now()
);
create table if not exists public.dt_players (
  id        uuid primary key default gen_random_uuid(),
  game_id   uuid not null references public.dt_games(id) on delete cascade,
  name      text not null,
  token     text not null,
  role      text,                             -- A or B
  joined_at timestamptz not null default now()
);
create index if not exists dt_players_game on public.dt_players (game_id);
create table if not exists public.dt_messages (
  id        bigserial primary key,
  game_id   uuid not null references public.dt_games(id) on delete cascade,
  suspect   text not null,
  author    text not null,                    -- A B suspect
  evidence  text,
  body      text not null,
  breakthrough text,
  at        timestamptz not null default now()
);
create index if not exists dt_messages_game on public.dt_messages (game_id, id);
create table if not exists public.dt_feed (
  id      bigserial primary key,
  game_id uuid not null references public.dt_games(id) on delete cascade,
  kind    text not null,                      -- info breakthrough evidence tip alert
  title   text not null,
  body    text not null default '',
  media   text,
  at      timestamptz not null default now()
);
create index if not exists dt_feed_game on public.dt_feed (game_id, id);
create table if not exists public.dt_dossier (
  game_id uuid not null references public.dt_games(id) on delete cascade,
  player  uuid not null references public.dt_players(id) on delete cascade,
  answers jsonb not null,
  at      timestamptz not null default now(),
  primary key (game_id, player)
);
create table if not exists public.dt_ticks (
  code text primary key, version bigint not null default 0, phase text not null default 'lobby', updated_at timestamptz not null default now()
);

alter table public.dt_evidence enable row level security;
alter table public.dt_triggers enable row level security;
alter table public.dt_games    enable row level security;
alter table public.dt_players  enable row level security;
alter table public.dt_messages enable row level security;
alter table public.dt_feed     enable row level security;
alter table public.dt_dossier  enable row level security;
alter table public.dt_ticks    enable row level security;
drop policy if exists "dt ticks are readable" on public.dt_ticks;
create policy "dt ticks are readable" on public.dt_ticks for select to anon, authenticated using (true);
grant select on public.dt_ticks to anon, authenticated;
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'dt_ticks') then
    alter publication supabase_realtime add table public.dt_ticks;
  end if;
end $$;

-- ---------- helpers ----------
create or replace function public._dt_norm(t text) returns text
language sql immutable set search_path = public as $$ select upper(regexp_replace(coalesce(t, ''), '[^A-Za-z0-9]', '', 'g')) $$;

create or replace function public._dt_bump(p_game uuid) returns void
language sql security definer set search_path = public as $$
  update dt_ticks t set version = t.version + 1, phase = g.phase, updated_at = now()
  from dt_games g where g.id = p_game and t.code = g.code
$$;

create or replace function public._dt_feed(p_game uuid, p_kind text, p_title text, p_body text, p_media text default null) returns void
language sql security definer set search_path = public as $$
  insert into dt_feed (game_id, kind, title, body, media) values (p_game, p_kind, p_title, p_body, p_media)
$$;

-- the evidence a role may see right now
create or replace function public._dt_my_evidence(p_game uuid, p_role text) returns setof dt_evidence
language sql stable security definer set search_path = public as $$
  select e.* from dt_evidence e, dt_games g
   where g.id = p_game and position(p_role in e.owner) > 0
     and (e.unlocked_by is null or e.unlocked_by = any(g.unlocked))
$$;

-- ---------- lobby ----------
create or replace function public.dt_new() returns jsonb
language plpgsql security definer set search_path = public as $$
declare a text := 'ABCDEFGHJKLMNPRSTUVWXYZ'; c text; t text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  delete from dt_games where created_at < now() - interval '3 days';
  delete from dt_ticks t2 where not exists (select 1 from dt_games g where g.code = t2.code);
  loop
    c := '';
    for i in 1..4 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from dt_games where code = c);
  end loop;
  insert into dt_games (code, host_token) values (c, t);
  insert into dt_ticks (code) values (c) on conflict (code) do update set version = dt_ticks.version + 1, phase = 'lobby';
  return jsonb_build_object('code', c, 'host_token', t);
end $$;

create or replace function public.dt_join(p_code text, p_name text, p_token text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; p dt_players; nm text := left(trim(coalesce(p_name, '')), 20);
begin
  select * into g from dt_games where code = _dt_norm(p_code);
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  if p_token is not null then
    select * into p from dt_players where game_id = g.id and token = p_token;
    if found then return jsonb_build_object('ok', true, 'token', p.token, 'name', p.name); end if;
  end if;
  if nm = '' then return '{"ok":false,"reason":"name"}'; end if;
  if (select count(*) from dt_players where game_id = g.id) >= 2 then return '{"ok":false,"reason":"full"}'; end if;
  insert into dt_players (game_id, name, token) values (g.id, nm, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')) returning * into p;
  perform _dt_bump(g.id);
  return jsonb_build_object('ok', true, 'token', p.token, 'name', p.name);
end $$;

-- pick (or change) your role: A = Analist, B = Ondervrager
create or replace function public.dt_role(p_code text, p_token text, p_role text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; me dt_players;
begin
  select * into g from dt_games where code = _dt_norm(p_code);
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into me from dt_players where game_id = g.id and token = p_token;
  if not found then return '{"ok":false,"reason":"player"}'; end if;
  if g.phase <> 'lobby' then return '{"ok":false,"reason":"started"}'; end if;
  if p_role not in ('A', 'B') then return '{"ok":false,"reason":"role"}'; end if;
  if exists (select 1 from dt_players where game_id = g.id and role = p_role and id <> me.id) then return '{"ok":false,"reason":"taken"}'; end if;
  update dt_players set role = p_role where id = me.id;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

create or replace function public.dt_kick(p_code text, p_host text, p_player uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games;
begin
  select * into g from dt_games where code = _dt_norm(p_code) and host_token = p_host;
  if not found or g.phase <> 'lobby' then return '{"ok":false}'; end if;
  delete from dt_players where id = p_player and game_id = g.id;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

-- lobby -> briefing (needs both roles), briefing -> investigate
create or replace function public.dt_start(p_code text, p_host text, p_minutes int default 45) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games;
begin
  select * into g from dt_games where code = _dt_norm(p_code) and host_token = p_host for update;
  if not found then return '{"ok":false,"reason":"host"}'; end if;
  if g.phase = 'lobby' then
    if (select count(distinct role) from dt_players where game_id = g.id and role is not null) < 2 then return '{"ok":false,"reason":"roles"}'; end if;
    update dt_games set phase = 'briefing', minutes = least(90, greatest(20, coalesce(p_minutes, 45))) where id = g.id;
  elsif g.phase = 'briefing' then
    update dt_games set phase = 'investigate', started_at = now(), ends_at = now() + make_interval(mins => g.minutes - 3) where id = g.id;
    perform _dt_feed(g.id, 'info', 'Het onderzoek is begonnen',
      'De Analist en de Ondervrager hebben elk hun eigen dossier. Deel wat je weet, en confronteer de verdachten met wat niet klopt.');
  else
    return '{"ok":false,"reason":"phase"}';
  end if;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

create or replace function public.dt_restart(p_code text, p_host text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games;
begin
  select * into g from dt_games where code = _dt_norm(p_code) and host_token = p_host;
  if not found then return '{"ok":false}'; end if;
  delete from dt_messages where game_id = g.id;
  delete from dt_feed where game_id = g.id;
  delete from dt_dossier where game_id = g.id;
  update dt_games set phase = 'lobby', started_at = null, ends_at = null, unlocked = '{}', tips_given = 0, showing = null, showing_by = null,
    thinking = '{}', asks = 0, ready = '{}', attempts = 0, result = null, report = null where id = g.id;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

-- show one of your evidence items on the big screen
create or replace function public.dt_show(p_code text, p_token text, p_evidence text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; me dt_players; e dt_evidence;
begin
  select * into g from dt_games where code = _dt_norm(p_code);
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into me from dt_players where game_id = g.id and token = p_token;
  if not found then return '{"ok":false,"reason":"player"}'; end if;
  if g.phase not in ('investigate', 'dossier') then return '{"ok":false,"reason":"phase"}'; end if;
  select * into e from _dt_my_evidence(g.id, me.role) where key = p_evidence;
  if not found then return '{"ok":false,"reason":"evidence"}'; end if;
  update dt_games set showing = e.key, showing_by = me.role where id = g.id;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

-- timed events, called by the big screen every few seconds: tips and the end of time
create or replace function public.dt_tick(p_code text, p_host text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; elapsed numeric; total numeric; changed boolean := false;
begin
  select * into g from dt_games where code = _dt_norm(p_code) and host_token = p_host for update;
  if not found then return '{"ok":false}'; end if;
  if g.phase = 'investigate' then
    elapsed := extract(epoch from now() - g.started_at) / 60;
    total := extract(epoch from g.ends_at - g.started_at) / 60;
    if g.tips_given < 1 and elapsed > total * 0.3 and not ('lotte_pas' = any(g.unlocked) or 'ruben_log' = any(g.unlocked)) then
      perform _dt_feed(g.id, 'tip', 'Tip van de commissaris', 'Mensen liegen vaak over waar ze waren. Vergelijk de logboeken van de Analist met de verklaringen. Wie was er écht in de hal?');
      update dt_games set tips_given = 1 where id = g.id; changed := true;
    elsif g.tips_given < 2 and elapsed > total * 0.55 and not 'henk_camera' = any(g.unlocked) then
      perform _dt_feed(g.id, 'tip', 'Tip van de commissaris', 'Precies tijdens de moord deden de camera''s het niet. Toeval? Leg het systeemlog van de camera''s eens voor aan de man die erover gaat.');
      update dt_games set tips_given = 2 where id = g.id; changed := true;
    elsif g.tips_given < 3 and elapsed > total * 0.75 and not 'henk_contract' = any(g.unlocked) then
      perform _dt_feed(g.id, 'tip', 'Tip van de commissaris', 'Volg het geld. De Ondervrager heeft de administratie van de zaal. Klopt die planning van de krachthonk wel?');
      update dt_games set tips_given = 3 where id = g.id; changed := true;
    end if;
    if now() >= g.ends_at then
      update dt_games set phase = 'dossier', ends_at = now() + interval '4 minutes', ready = '{}' where id = g.id;
      perform _dt_feed(g.id, 'alert', 'De tijd is om!', 'Het Openbaar Ministerie wil een conclusie. Open nu samen het dossier: jullie hebben nog 4 minuten.');
      changed := true;
    end if;
  elsif g.phase = 'dossier' and now() >= g.ends_at then
    update dt_games set phase = 'failed', result = coalesce(result, '{}'::jsonb) || '{"timeout":true}' where id = g.id;
    perform _dt_feed(g.id, 'alert', 'Zaak gesloten zonder oplossing', 'De tijd is op. Het dossier gaat onopgelost naar de kast… Bekijk hieronder wat er werkelijk gebeurde.');
    changed := true;
  end if;
  if changed then perform _dt_bump(g.id); end if;
  return '{"ok":true}';
end $$;

-- both detectives press "open dossier"; when both did, the dossier opens on both phones
create or replace function public.dt_dossier_open(p_code text, p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; me dt_players;
begin
  select * into g from dt_games where code = _dt_norm(p_code) for update;
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into me from dt_players where game_id = g.id and token = p_token;
  if not found then return '{"ok":false,"reason":"player"}'; end if;
  if g.phase <> 'investigate' then return '{"ok":false,"reason":"phase"}'; end if;
  if me.id = any(g.ready) then
    update dt_games set ready = array_remove(ready, me.id) where id = g.id;   -- press again to cancel
  else
    update dt_games set ready = array_append(ready, me.id) where id = g.id;
    if cardinality(g.ready) + 1 >= 2 then
      update dt_games set phase = 'dossier', ends_at = least(ends_at, now() + interval '6 minutes') where id = g.id;
      perform _dt_feed(g.id, 'alert', 'Het dossier is geopend', 'Beide rechercheurs leggen nu tegelijk hun conclusie vast. Drie koppelingen moeten kloppen.');
    end if;
  end if;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

-- p_answers: {"dader":"...","bewijs":"...","beheerder":"..."}
create or replace function public.dt_dossier_submit(p_code text, p_token text, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; me dt_players; n int; k1 boolean; k2 boolean; k3 boolean; good int;
begin
  select * into g from dt_games where code = _dt_norm(p_code) for update;
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into me from dt_players where game_id = g.id and token = p_token;
  if not found then return '{"ok":false,"reason":"player"}'; end if;
  if g.phase <> 'dossier' then return '{"ok":false,"reason":"phase"}'; end if;
  insert into dt_dossier (game_id, player, answers) values (g.id, me.id, p_answers)
  on conflict (game_id, player) do update set answers = excluded.answers, at = now();
  select count(*) into n from dt_dossier where game_id = g.id;
  if n >= 2 then
    -- a link only counts when both detectives made the right one
    select bool_and(answers->>'dader' = 'huurder'), bool_and(answers->>'bewijs' = 'contract'), bool_and(answers->>'beheerder' = 'medeplichtig')
      into k1, k2, k3 from dt_dossier where game_id = g.id;
    good := k1::int + k2::int + k3::int;
    update dt_games set attempts = attempts + 1,
      result = jsonb_build_object('good', good, 'k1', k1, 'k2', k2, 'k3', k3, 'attempt', g.attempts + 1,
                                  'agree', (select count(distinct answers) = 1 from dt_dossier where game_id = g.id)) where id = g.id;
    if good = 3 then
      update dt_games set phase = 'solved' where id = g.id;
      perform _dt_feed(g.id, 'breakthrough', 'ZAAK OPGELOST', 'De onbekende huurder is aangehouden. De zaalbeheerder wordt verdacht van medeplichtigheid en fraude.');
    elsif g.attempts + 1 >= 3 then
      update dt_games set phase = 'failed' where id = g.id;
      perform _dt_feed(g.id, 'alert', 'Zaak vastgelopen', 'Drie keer een onjuiste conclusie. Het OM sluit het dossier… Bekijk wat er werkelijk gebeurde.');
    else
      delete from dt_dossier where game_id = g.id;
      perform _dt_feed(g.id, 'alert', good || ' van de 3 koppelingen kloppen',
        'Nog niet goed. Overleg met elkaar en probeer het opnieuw. Jullie hebben nog ' || (2 - g.attempts) || ' poging' || case when 2 - g.attempts = 1 then '' else 'en' end || '.');
    end if;
  end if;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

-- ---------- what one screen may see ----------
create or replace function public.dt_state(p_code text, p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare g dt_games; me dt_players; host boolean; sh dt_evidence;
begin
  select * into g from dt_games where code = _dt_norm(p_code);
  if not found then return null; end if;
  host := g.host_token = p_token;
  if not host then
    select * into me from dt_players where game_id = g.id and token = p_token;
    if not found then return null; end if;
  end if;
  if g.showing is not null then select * into sh from dt_evidence where key = g.showing; end if;
  return jsonb_build_object(
    'code', g.code, 'phase', g.phase, 'now', now(), 'ends_at', g.ends_at, 'started_at', g.started_at, 'minutes', g.minutes,
    'host', host, 'unlocked', to_jsonb(g.unlocked), 'attempts', g.attempts, 'result', g.result, 'report', g.report,
    'thinking', g.thinking,
    'ready', (select coalesce(jsonb_agg(p.role), '[]') from dt_players p where p.id = any(g.ready)),
    'submitted', (select coalesce(jsonb_agg(p.role), '[]') from dt_dossier d join dt_players p on p.id = d.player where d.game_id = g.id),
    'players', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'role', role) order by joined_at) from dt_players where game_id = g.id), '[]'),
    'me', case when host then null else jsonb_build_object('id', me.id, 'name', me.name, 'role', me.role) end,
    'feed', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'title', title, 'body', body, 'media', media, 'at', at) order by id)
                      from dt_feed where game_id = g.id), '[]'),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'suspect', m.suspect, 'author', m.author, 'body', m.body, 'breakthrough', m.breakthrough,
                      'evidence', (select title from dt_evidence where key = m.evidence), 'at', m.at) order by m.id)
                      from dt_messages m where m.game_id = g.id), '[]'),
    'showing', case when g.showing is not null then jsonb_build_object('key', sh.key, 'kind', sh.kind, 'title', sh.title, 'summary', sh.summary,
                      'body', sh.body, 'media', sh.media, 'by', g.showing_by) end,
    'evidence', case when host then null else coalesce((select jsonb_agg(jsonb_build_object('key', e.key, 'kind', e.kind, 'title', e.title, 'summary', e.summary,
                      'body', e.body, 'media', e.media, 'new', e.unlocked_by is not null) order by e.unlocked_by nulls first, e.sort)
                      from _dt_my_evidence(g.id, me.role) e), '[]') end,
    'my_answers', case when host then null else (select answers from dt_dossier where game_id = g.id and player = me.id) end
  );
end $$;

-- ---------- service role only (the Edge Function) ----------
-- validate a question and work out whether it causes a breakthrough
create or replace function public.dt_ask_begin(p_code text, p_token text, p_suspect text, p_body text, p_evidence text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; me dt_players; e dt_evidence; tr dt_triggers; since timestamptz; hist jsonb;
begin
  select * into g from dt_games where code = _dt_norm(p_code) for update;
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into me from dt_players where game_id = g.id and token = p_token;
  if not found then return '{"ok":false,"reason":"player"}'; end if;
  if g.phase <> 'investigate' then return '{"ok":false,"reason":"phase"}'; end if;
  if p_suspect not in ('ruben', 'lotte', 'peter', 'henk') then return '{"ok":false,"reason":"suspect"}'; end if;
  if g.asks >= 200 then return '{"ok":false,"reason":"limit"}'; end if;
  since := (g.thinking->>p_suspect)::timestamptz;
  if since is not null and since > now() - interval '45 seconds' then return '{"ok":false,"reason":"busy"}'; end if;
  if p_evidence is not null then
    select * into e from _dt_my_evidence(g.id, me.role) where key = p_evidence;
    if not found then return '{"ok":false,"reason":"evidence"}'; end if;
  end if;
  if length(trim(coalesce(p_body, ''))) = 0 and p_evidence is null then return '{"ok":false,"reason":"empty"}'; end if;
  select * into tr from dt_triggers t
   where t.suspect = p_suspect and p_evidence = any(t.evidence) and not t.key = any(g.unlocked)
     and (t.requires is null or t.requires = any(g.unlocked)) limit 1;
  insert into dt_messages (game_id, suspect, author, evidence, body) values (g.id, p_suspect, me.role, p_evidence, left(trim(coalesce(p_body, '')), 500));
  update dt_games set thinking = thinking || jsonb_build_object(p_suspect, now()), asks = asks + 1 where id = g.id;
  select coalesce(jsonb_agg(x order by x.id), '[]') into hist from (
    select m.id, m.author, m.body, (select ev.title || ': ' || ev.summary from dt_evidence ev where ev.key = m.evidence) evidence
      from dt_messages m where m.game_id = g.id and m.suspect = p_suspect order by m.id desc limit 24) x;
  perform _dt_bump(g.id);
  return jsonb_build_object('ok', true, 'game', g.id, 'role', me.role, 'breakthrough', tr.key,
    'unlocked', (select coalesce(jsonb_agg(t.key), '[]') from dt_triggers t where t.suspect = p_suspect and t.key = any(g.unlocked)),
    'evidence', case when e.key is not null then jsonb_build_object('key', e.key, 'title', e.title, 'summary', e.summary) end,
    'history', hist);
end $$;

create or replace function public.dt_ask_finish(p_game uuid, p_suspect text, p_reply text, p_breakthrough text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tr dt_triggers;
begin
  insert into dt_messages (game_id, suspect, author, body, breakthrough) values (p_game, p_suspect, 'suspect', left(coalesce(p_reply, '…'), 1500), p_breakthrough);
  update dt_games set thinking = thinking - p_suspect where id = p_game;
  if p_breakthrough is not null then
    select * into tr from dt_triggers where key = p_breakthrough;
    if found and not exists (select 1 from dt_games where id = p_game and p_breakthrough = any(unlocked)) then
      update dt_games set unlocked = array_append(unlocked, p_breakthrough) where id = p_game;
      perform _dt_feed(p_game, 'breakthrough', tr.feed_title, tr.feed_body);
      if exists (select 1 from dt_evidence where unlocked_by = p_breakthrough) then
        perform _dt_feed(p_game, 'evidence', 'Nieuw bewijs in het dossier',
          (select string_agg(case owner when 'A' then 'Analist' when 'B' then 'Ondervrager' else 'Beide rechercheurs' end || ': ' || title, ' · ')
             from dt_evidence where unlocked_by = p_breakthrough));
      end if;
    end if;
  end if;
  perform _dt_bump(p_game);
  return '{"ok":true}';
end $$;

create or replace function public.dt_report_data(p_code text, p_host text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('game', g.id, 'phase', g.phase, 'unlocked', to_jsonb(g.unlocked), 'attempts', g.attempts, 'result', g.result, 'report', g.report,
    'minutes_used', round(extract(epoch from (now() - g.started_at)) / 60),
    'players', (select jsonb_agg(jsonb_build_object('name', name, 'role', role)) from dt_players where game_id = g.id))
  from dt_games g where g.code = _dt_norm(p_code) and g.host_token = p_host
$$;

create or replace function public.dt_report_save(p_game uuid, p_report text) returns void
language sql security definer set search_path = public as $$
  update dt_games set report = p_report where id = p_game and report is null;
  select _dt_bump(p_game);
$$;

revoke all on function public._dt_norm(text), public._dt_bump(uuid), public._dt_feed(uuid, text, text, text, text), public._dt_my_evidence(uuid, text),
  public.dt_ask_begin(text, text, text, text, text), public.dt_ask_finish(uuid, text, text, text),
  public.dt_report_data(text, text), public.dt_report_save(uuid, text) from public, anon, authenticated;
grant execute on function public.dt_ask_begin(text, text, text, text, text), public.dt_ask_finish(uuid, text, text, text),
  public.dt_report_data(text, text), public.dt_report_save(uuid, text) to service_role;
grant execute on function public.dt_new(), public.dt_join(text, text, text), public.dt_role(text, text, text), public.dt_kick(text, text, uuid),
  public.dt_start(text, text, int), public.dt_restart(text, text), public.dt_show(text, text, text), public.dt_tick(text, text),
  public.dt_dossier_open(text, text), public.dt_dossier_submit(text, text, jsonb), public.dt_state(text, text) to anon, authenticated;

-- =====================================================================
--  The case: woensdag 3 december 2026, sporthal De Kolk, HV De Meeuwen (fictief)
-- =====================================================================
insert into public.dt_evidence (key, owner, sort, kind, title, summary, body, media, unlocked_by) values
-- Analist (digitaal / fysiek)
('a_portaal', 'A', 1, 'log', 'Systeemlogboek trainersportaal',
 'Het account van assistent-trainer Ruben Hoekstra wijzigde op dinsdagavond tussen 21:47 en 22:09 de trainingsschema''s, vanaf zijn thuisnetwerk.',
 $t$TRAINERSPORTAAL HV DE MEEUWEN · auditlog · di 02-12-2026
21:47:12 | r.hoekstra | LOGIN       | IP 84.29.x.x (thuisnetwerk Hoekstra)
21:49:40 | r.hoekstra | WIJZIG      | Schema Dames 1 wk 50: drills "M. de Wit" verwijderd (6x)
21:55:03 | r.hoekstra | WIJZIG      | Schema Dames 1 wk 51: nieuwe opzet "Hoekstra-methode"
22:02:18 | r.hoekstra | WIJZIG      | Veld 'hoofdtrainer' wk 51: "M. de Wit" -> "(vacant)"
22:09:51 | r.hoekstra | LOGOUT      |
Opmerking systeem: geen enkele login van r.hoekstra vanaf het netwerk van sporthal De Kolk die avond.$t$, null, null),
('a_pas', 'A', 2, 'log', 'Toegangslog spelerspassen',
 'Speelster Lotte Jansen kwam om 20:58 met haar pas binnen via de zij-ingang en ging om 21:12 weer naar buiten.',
 $t$TOEGANGSSYSTEEM SPORTHAL DE KOLK · di 02-12-2026
18:44:51 | IN  | hoofdingang | M. de Wit (trainer)
19:02:10 | IN  | hoofdingang | groep Dames 1 (14 passen)
20:31:44 | UIT | hoofdingang | groep Dames 1 (13 passen)
20:35:02 | UIT | hoofdingang | R. Hoekstra (assistent)
20:58:37 | IN  | zij-ingang  | L. Jansen (speelster)
21:12:05 | UIT | zij-ingang  | L. Jansen (speelster)
22:41:19 | IN  | dienstingang| H. Brouwer (zaalbeheer)
22:58:40 | UIT | dienstingang| H. Brouwer (zaalbeheer)
Let op: van M. de Wit is geen UIT-registratie.$t$, null, null),
('a_camera_uitgang', 'A', 3, 'video', 'Camerabeelden uitgang 20:41',
 'Bewakingsbeelden bij de uitgang: ouder Peter Visser maakt om 20:41 heftig ruzie met Monique. Om 20:52 rijdt zijn auto weg van de parkeerplaats.',
 $t$Camera 2 (uitgang) · 20:41:07 – 20:49:30: Peter Visser en Monique de Wit in een verhit gesprek, druk gebarend.
Camera 4 (parkeerplaats) · 20:52:14: de grijze Volvo van Visser verlaat het terrein.
Monique loopt om 20:49 terug de hal in.$t$, 'cctv', null),
('a_camera_log', 'A', 4, 'log', 'Systeemlog camerastoring',
 'Alle camera''s gingen om 21:02 uit en om 22:46 weer aan, handmatig met het beheerdersaccount h.brouwer. Dat gebeurde al acht dinsdagen op rij.',
 $t$BEVEILIGINGSSYSTEEM · gebeurtenissen
di 14-10  21:01:55 | ALLE CAMERA'S UIT | handmatig | account h.brouwer
di 14-10  22:45:12 | ALLE CAMERA'S AAN | handmatig | account h.brouwer
... (zelfde patroon op 21-10, 28-10, 04-11, 11-11, 18-11, 25-11) ...
di 02-12  21:02:03 | ALLE CAMERA'S UIT | handmatig | account h.brouwer
di 02-12  22:46:31 | ALLE CAMERA'S AAN | handmatig | account h.brouwer
Geen storingsmelding bij de leverancier geregistreerd.$t$, null, null),
('a_inkoop', 'A', 5, 'doc', 'Inkoopregister materiaal + moordwapen',
 'Het inkoopregister van de club is sluitend: de club heeft nooit dumbbells zwaarder dan 10 kg gekocht. Het moordwapen is een dumbbell van 16 kg met een sticker "IRON CORE".',
 $t$Inkoopregister krachthonk 2019–2026 (gecontroleerd, sluitend):
· 12 kettlebells 4–12 kg · 10 paar dumbbells 2–10 kg · 2 halterstangen + schijven · 6 matten
Forensisch rapport moordwapen: dumbbell 16 kg, zwart, sticker "IRON CORE", geen clubnummer.
Conclusie: het wapen hoort niet bij het materiaal van de club.$t$, 'dumbbell', null),
-- Ondervrager (contextueel / sociaal)
('b_getuigen', 'B', 1, 'doc', 'Getuigenissen over Ruben Hoekstra',
 'Teamleden zeggen dat Ruben al jaren hoofdtrainer wil worden. De kantinemedewerker zag hem om 20:35 vertrekken, terwijl Ruben zegt dat hij tot 22:00 in de kantine zat.',
 $t$Speelster (anoniem): "Ruben wil al jaren hoofdtrainer worden. Hij zei laatst: 'Haar tijd is voorbij.'"
Bestuurslid: "Ruben stuurde ons twee keer een plan om de training 'te moderniseren'. Zonder Monique."
Kantinemedewerker: "Ruben is rond half negen vertrokken, hij had haast."
Verklaring Ruben aan de politie: "Ik zat tot een uur of tien in de kantine, de evaluatie bij te werken."$t$, null, null),
('b_chat', 'B', 2, 'chat', 'Chatberichten Lotte Jansen',
 'Lotte klaagt al weken over haar speeltijd. Om 20:51 appte ze: "Vanavond ga ik het haar zeggen. Ik ben er klaar mee."',
 $t$Lotte (28-11, 22:14): ik zit WEER de hele wedstrijd op de bank
Sanne (28-11, 22:15): praat met haar?
Lotte (28-11, 22:16): heb ik al 3x gedaan. ze luistert niet
Lotte (02-12, 20:51): vanavond ga ik het haar zeggen. ik ben er klaar mee
Lotte (02-12, 21:14): sanne bel me AUB. er was iemand bij haar in de krachthonk. ik ben weggerend
Sanne (02-12, 21:30): ?? wat bedoel je
Lotte (02-12, 21:31): laat maar. vergeet het$t$, null, null),
('b_mail', 'B', 3, 'mail', 'E-mailklacht van Peter Visser',
 'Ouder Peter Visser diende een boze klacht in over de trainingsintensiteit: "Dit gaat consequenties hebben."',
 $t$Van: Peter Visser
Aan: bestuur HV De Meeuwen
Datum: 30-11-2026 23:02
Onderwerp: Klacht over trainster M. de Wit

Mijn dochter Noor heeft door de belachelijke trainingsintensiteit een overbelaste knie. Dit is de derde blessure dit seizoen. Ik heb mevrouw De Wit hier twee keer op aangesproken, zonder resultaat. Als er niets verandert, gaat dit consequenties hebben. Ik kom dinsdag na de training langs om het persoonlijk te bespreken.$t$, null, null),
('b_admin', 'B', 4, 'doc', 'Administratie zaalbeheer',
 'In de planning staat de krachthonk elke dinsdag 21:00–22:30 op "onderhoud", maar de energiemeter toont licht en ventilatie aan, en in het kasboek staat elke dinsdag €250 contant onder "diversen". Woensdagochtend om 07:12 werd een boeking gewist.',
 $t$Zaalplanning De Kolk · krachthonk · dinsdag 21:00–22:30: "ONDERHOUD" (sinds 14 oktober, 8 weken)
Energiemeter krachthonk: elke dinsdag 21:03–22:40 licht + ventilatie AAN (normaal verbruik bij gebruik)
Kasboek zaalbeheer: elke dinsdag "diversen – contant" € 250,- · geen factuur · geen huurder vermeld
Onderhoudsbedrijf: "Wij hebben dit najaar nooit onderhoud aan de krachthonk gedaan."
Systeemmelding planning: woensdag 03-12 07:12 – boeking "IC/di-avond" verwijderd door h.brouwer$t$, null, null),
-- unlocked by breakthroughs
('n_ruben', 'B', 10, 'doc', 'Verklaring Ruben: de zwarte bus',
 'Ruben geeft toe dat hij loog over de kantine. Hij zag op dinsdagavonden vaker een zwarte bus met "IC" bij de achteringang en licht in de krachthonk.',
 $t$"Ik zat niet in de kantine, ik was thuis. Ik paste haar schema's aan; daar schaamde ik me voor.
Maar ik heb wel iets gezien, de weken ervoor: op dinsdagavond stond er een zwarte bus bij de achteringang, met 'IC' op de achterdeur. En er brandde licht in de krachthonk, terwijl die volgens de planning dicht was voor onderhoud."$t$, null, 'ruben_log'),
('n_lotte', 'A', 10, 'doc', 'Verklaring Lotte: ruzie in de krachthonk',
 'Lotte hoorde rond 21:05 ruzie in de krachthonk: Monique en een onbekende mannenstem die zei: "Ik heb gewoon betaald."',
 $t$"Ik ging terug om met haar te praten. Uit de krachthonk kwam geschreeuw. Monique riep: 'Wie heeft jou hier binnengelaten? Dit gaat naar het bestuur!'
Een man zei: 'Bemoei je er niet mee. Ik heb gewoon betaald.' Die stem kende ik niet. Het was niet Ruben en niet Henk.
Ik werd bang en ben via de zij-ingang weggegaan."$t$, null, 'lotte_pas'),
('n_peter', 'B', 11, 'doc', 'Verklaring Peter: Monique''s laatste woorden',
 'Peter vertelt dat Monique na hun ruzie zei: "Iemand gebruikt de krachthonk buiten de planning. Ik ga het nu uitzoeken."',
 $t$"Ja, we hadden ruzie. Ik ben om tien voor negen weggereden, dat ziet u op de beelden.
Het laatste wat ze zei, was vreemd: 'Sorry Peter, ik heb mijn hoofd er niet bij. Iemand gebruikt de krachthonk buiten de planning en Henk doet alsof hij van niets weet. Ik ga het nu uitzoeken.'"$t$, null, 'peter_camera'),
('n_henk', 'A', 11, 'doc', 'Bekentenis Henk: camera''s bewust uit',
 'Henk geeft toe dat hij de camera''s op dinsdagavond bewust uitzette. Hij zegt dat het "voor een externe gebruiker" was en wil niet zeggen voor wie.',
 $t$"Goed, goed. Er was geen storing. Ik zette ze zelf uit, elke dinsdag om negen uur.
Er kwam iemand trainen die liever niet gefilmd werd. Een externe gebruiker. Meer zeg ik er niet over.
Met wat Monique is overkomen heb ik niets te maken. Ik was er pas om twintig voor elf."$t$, null, 'henk_camera'),
('n_contract', 'AB', 20, 'doc', 'Het frauduleuze huurcontract',
 'Henk verhuurde de krachthonk zwart aan "Iron Core Bootcamp – R. Dekker" voor €250 contant per week. De naam en het telefoonnummer zijn vals. Na de moord wiste Henk de boeking en het materiaal van de huurder.',
 $t$HUUROVEREENKOMST (onofficieel, niet bij de club bekend)
Huurder: "R. Dekker" – Iron Core Bootcamp · tel. 06-1234 5678 (bestaat niet)
Ruimte: krachthonk sporthal De Kolk · dinsdag 21:00–22:30 · € 250,- contant per keer
Getekend: H. Brouwer (zaalbeheer)

Henk: "Hij belde me om kwart over negen, in paniek. Hij zei dat er iets vreselijks was gebeurd. Ik ben gegaan, heb zijn spullen weggehaald en de boeking gewist. Als dit uitkwam, was ik mijn baan kwijt. Wie hij echt is, weet ik niet. Hij betaalde altijd contant."$t$, 'contract', 'henk_contract')
on conflict (key) do update set owner = excluded.owner, sort = excluded.sort, kind = excluded.kind, title = excluded.title, summary = excluded.summary,
  body = excluded.body, media = excluded.media, unlocked_by = excluded.unlocked_by;

insert into public.dt_triggers (key, suspect, evidence, requires, feed_title, feed_body) values
('ruben_log', 'ruben', array['a_portaal'], null, 'Doorbraak bij Ruben Hoekstra',
 'Ruben loog over zijn alibi: hij was thuis en herschreef Monique''s schema''s. Hij zag op dinsdagen een zwarte bus met "IC" bij de achteringang.'),
('lotte_pas', 'lotte', array['a_pas'], null, 'Doorbraak bij Lotte Jansen',
 'Lotte was om 21:00 terug in de hal. Ze hoorde Monique ruziemaken met een onbekende man in de krachthonk: "Ik heb gewoon betaald."'),
('peter_camera', 'peter', array['a_camera_uitgang'], null, 'Doorbraak bij Peter Visser',
 'Peter reed om 20:52 weg. Monique vertelde hem dat iemand de krachthonk buiten de planning gebruikte.'),
('henk_camera', 'henk', array['a_camera_log', 'a_inkoop'], null, 'Doorbraak bij Henk Brouwer',
 'Er was geen camerastoring: Henk zette elke dinsdag zelf de camera''s uit, voor een "externe gebruiker".'),
('henk_contract', 'henk', array['b_admin', 'n_ruben', 'n_peter'], 'henk_camera', 'Grote doorbraak: de illegale huur',
 'Henk verhuurde de krachthonk zwart aan een onbekende huurder. Die belde hem na de moord in paniek; Henk ruimde zijn spullen op en wiste de boeking.')
on conflict (key) do update set suspect = excluded.suspect, evidence = excluded.evidence, requires = excluded.requires,
  feed_title = excluded.feed_title, feed_body = excluded.feed_body;
