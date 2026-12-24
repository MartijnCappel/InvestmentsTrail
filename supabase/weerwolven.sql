-- =====================================================================
--  Weerwolven — database (lives in the "Lost Strategy" Supabase project, tables ww_)
--  Safe to run again.
--
--  * Roles are secret: ww_games, ww_players and ww_actions have RLS on and
--    no policies, so the browser can only reach them through the ww_*
--    functions, which check the player's or narrator's token and return
--    only what that person may see.
--  * ww_ticks is a tiny public table (code, version, phase) that the
--    screens listen to; when it changes they ask ww_state again.
-- =====================================================================

create table if not exists public.ww_games (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique,
  host_token     text not null,
  phase          text not null default 'lobby',  -- lobby night witch day vote verdict hunter end
  round          int  not null default 0,
  roles          jsonb not null default '{}',
  witch_save     boolean not null default true,
  witch_kill     boolean not null default true,
  night_victim   uuid,
  last_deaths    jsonb not null default '[]',
  tally          jsonb not null default '[]',
  hunter_pending uuid,
  hunter_return  text,
  winner         text,
  phase_at       timestamptz not null default now(),
  created_at     timestamptz not null default now()
);
create table if not exists public.ww_players (
  id        uuid primary key default gen_random_uuid(),
  game_id   uuid not null references public.ww_games(id) on delete cascade,
  name      text not null,
  token     text not null,
  role      text,
  alive     boolean not null default true,
  joined_at timestamptz not null default now()
);
create index if not exists ww_players_game on public.ww_players (game_id);
create table if not exists public.ww_actions (
  game_id uuid not null references public.ww_games(id) on delete cascade,
  round   int  not null,
  kind    text not null,           -- wolf seer witch vote dummy wdummy hunter
  actor   uuid not null references public.ww_players(id) on delete cascade,
  target  uuid,
  extra   text,
  at      timestamptz not null default now(),
  primary key (game_id, round, kind, actor)
);
create table if not exists public.ww_ticks (
  code       text primary key,
  version    bigint not null default 0,
  phase      text not null default 'lobby',
  updated_at timestamptz not null default now()
);

alter table public.ww_games   enable row level security;
alter table public.ww_players enable row level security;
alter table public.ww_actions enable row level security;
alter table public.ww_ticks   enable row level security;
drop policy if exists "ww ticks are readable" on public.ww_ticks;
create policy "ww ticks are readable" on public.ww_ticks for select to anon, authenticated using (true);
grant select on public.ww_ticks to anon, authenticated;
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ww_ticks') then
    alter publication supabase_realtime add table public.ww_ticks;
  end if;
end $$;

-- ---------- helpers ----------
create or replace function public._ww_norm(t text) returns text
language sql immutable set search_path = public as $$ select upper(regexp_replace(coalesce(t, ''), '[^A-Za-z0-9]', '', 'g')) $$;

create or replace function public._ww_token() returns text
language sql volatile set search_path = public as $$ select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') $$;

create or replace function public._ww_bump(p_game uuid) returns void
language sql security definer set search_path = public as $$
  update ww_ticks t set version = t.version + 1, phase = g.phase, updated_at = now()
  from ww_games g where g.id = p_game and t.code = g.code
$$;

create or replace function public._ww_set_phase(p_game uuid, p_phase text) returns void
language sql security definer set search_path = public as $$
  update ww_games set phase = p_phase, phase_at = now() where id = p_game
$$;

-- who wins? 'dorp' when no wolves are left, 'wolven' when wolves are at least half
create or replace function public._ww_winner(p_game uuid) returns text
language sql stable security definer set search_path = public as $$
  select case
    when count(*) filter (where alive and role = 'weerwolf') = 0 then 'dorp'
    when count(*) filter (where alive and role = 'weerwolf') >= count(*) filter (where alive and role <> 'weerwolf') then 'wolven'
  end from ww_players where game_id = p_game
$$;

-- after deaths: hunter first, then a winner, else the next phase
create or replace function public._ww_after_deaths(p_game uuid, p_next text) returns void
language plpgsql security definer set search_path = public as $$
declare h uuid; w text;
begin
  select (d->>'id')::uuid into h
    from ww_games g, jsonb_array_elements(g.last_deaths) d
   where g.id = p_game and d->>'role' = 'jager' and not exists (
     select 1 from ww_actions a where a.game_id = g.id and a.kind = 'hunter' and a.actor = (d->>'id')::uuid)
   limit 1;
  if h is not null then
    update ww_games set hunter_pending = h, hunter_return = p_next where id = p_game;
    perform _ww_set_phase(p_game, 'hunter');
    return;
  end if;
  w := _ww_winner(p_game);
  if w is not null then
    update ww_games set winner = w where id = p_game;
    perform _ww_set_phase(p_game, 'end');
    return;
  end if;
  perform _ww_set_phase(p_game, p_next);
end $$;

create or replace function public._ww_kill(p_game uuid, p_player uuid, p_cause text) returns void
language sql security definer set search_path = public as $$
  update ww_players set alive = false where id = p_player and game_id = p_game and alive;
  update ww_games g set last_deaths = g.last_deaths || jsonb_build_array(jsonb_build_object(
      'id', p.id, 'name', p.name, 'role', p.role, 'cause', p_cause))
    from ww_players p where g.id = p_game and p.id = p_player;
$$;

-- ---------- lobby ----------
create or replace function public.ww_new() returns jsonb
language plpgsql security definer set search_path = public as $$
declare a text := 'ABCDEFGHJKLMNPRSTUVWXYZ'; c text; t text := _ww_token();
begin
  delete from ww_games where created_at < now() - interval '3 days';
  delete from ww_ticks t2 where not exists (select 1 from ww_games g where g.code = t2.code);
  loop
    c := '';
    for i in 1..4 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from ww_games where code = c);
  end loop;
  insert into ww_games (code, host_token) values (c, t);
  insert into ww_ticks (code) values (c) on conflict (code) do update set version = ww_ticks.version + 1, phase = 'lobby';
  return jsonb_build_object('code', c, 'host_token', t);
end $$;

create or replace function public.ww_join(p_code text, p_name text, p_token text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g ww_games; p ww_players; nm text := left(trim(coalesce(p_name, '')), 24); n int := 1; base text;
begin
  select * into g from ww_games where code = _ww_norm(p_code);
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  if p_token is not null then
    select * into p from ww_players where game_id = g.id and token = p_token;
    if found then return jsonb_build_object('ok', true, 'id', p.id, 'token', p.token, 'name', p.name); end if;
  end if;
  if g.phase <> 'lobby' then return '{"ok":false,"reason":"started"}'; end if;
  if nm = '' then return '{"ok":false,"reason":"name"}'; end if;
  if (select count(*) from ww_players where game_id = g.id) >= 24 then return '{"ok":false,"reason":"full"}'; end if;
  base := nm;
  while exists (select 1 from ww_players where game_id = g.id and lower(name) = lower(nm)) loop
    n := n + 1; nm := base || ' ' || n;
  end loop;
  insert into ww_players (game_id, name, token) values (g.id, nm, _ww_token()) returning * into p;
  perform _ww_bump(g.id);
  return jsonb_build_object('ok', true, 'id', p.id, 'token', p.token, 'name', p.name);
end $$;

create or replace function public.ww_kick(p_code text, p_host text, p_player uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g ww_games;
begin
  select * into g from ww_games where code = _ww_norm(p_code) and host_token = p_host;
  if not found or g.phase <> 'lobby' then return '{"ok":false}'; end if;
  delete from ww_players where id = p_player and game_id = g.id;
  perform _ww_bump(g.id);
  return '{"ok":true}';
end $$;

-- p_roles: {"weerwolf":2,"ziener":1,"heks":1,"jager":1}; the rest are burgers
create or replace function public.ww_start(p_code text, p_host text, p_roles jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g ww_games; n int; wolves int; specials int; pool text[] := '{}'; r text; k int;
begin
  select * into g from ww_games where code = _ww_norm(p_code) and host_token = p_host for update;
  if not found then return '{"ok":false,"reason":"host"}'; end if;
  if g.phase <> 'lobby' then return '{"ok":false,"reason":"started"}'; end if;
  select count(*) into n from ww_players where game_id = g.id;
  wolves := greatest(0, coalesce((p_roles->>'weerwolf')::int, 0));
  specials := least(1, greatest(0, coalesce((p_roles->>'ziener')::int, 0)))
            + least(1, greatest(0, coalesce((p_roles->>'heks')::int, 0)))
            + least(1, greatest(0, coalesce((p_roles->>'jager')::int, 0)));
  if n < 4 then return '{"ok":false,"reason":"few"}'; end if;
  if wolves < 1 or wolves * 2 >= n then return '{"ok":false,"reason":"wolves"}'; end if;
  if wolves + specials > n then return '{"ok":false,"reason":"roles"}'; end if;
  for k in 1..wolves loop pool := array_append(pool, 'weerwolf'); end loop;
  foreach r in array array['ziener', 'heks', 'jager'] loop
    if coalesce((p_roles->>r)::int, 0) > 0 then pool := array_append(pool, r); end if;
  end loop;
  while coalesce(array_length(pool, 1), 0) < n loop pool := array_append(pool, 'burger'); end loop;
  with shuffled as (select id, row_number() over (order by random()) rn from ww_players where game_id = g.id)
  update ww_players p set role = pool[s.rn], alive = true from shuffled s where p.id = s.id;
  delete from ww_actions where game_id = g.id;
  update ww_games set roles = p_roles, round = 1, witch_save = true, witch_kill = true, night_victim = null,
    last_deaths = '[]', tally = '[]', hunter_pending = null, hunter_return = null, winner = null where id = g.id;
  perform _ww_set_phase(g.id, 'night');
  perform _ww_bump(g.id);
  return '{"ok":true}';
end $$;

-- back to the lobby with the same players
create or replace function public.ww_restart(p_code text, p_host text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g ww_games;
begin
  select * into g from ww_games where code = _ww_norm(p_code) and host_token = p_host;
  if not found then return '{"ok":false}'; end if;
  delete from ww_actions where game_id = g.id;
  update ww_players set role = null, alive = true where game_id = g.id;
  update ww_games set round = 0, night_victim = null, last_deaths = '[]', tally = '[]', hunter_pending = null, hunter_return = null, winner = null where id = g.id;
  perform _ww_set_phase(g.id, 'lobby');
  perform _ww_bump(g.id);
  return '{"ok":true}';
end $$;

-- ---------- a player's move ----------
create or replace function public.ww_act(p_code text, p_token text, p_kind text, p_target uuid default null, p_extra text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g ww_games; me ww_players; t ww_players; ok boolean := false;
begin
  select * into g from ww_games where code = _ww_norm(p_code) for update;
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into me from ww_players where game_id = g.id and token = p_token;
  if not found then return '{"ok":false,"reason":"player"}'; end if;
  if p_target is not null then
    select * into t from ww_players where id = p_target and game_id = g.id;
    if not found or not t.alive then return '{"ok":false,"reason":"target"}'; end if;
  end if;

  if p_kind = 'hunter' then
    ok := g.phase = 'hunter' and g.hunter_pending = me.id and p_target is not null and p_target <> me.id;
  else
    if not me.alive then return '{"ok":false,"reason":"dead"}'; end if;
    ok := case p_kind
      when 'wolf'  then g.phase = 'night' and me.role = 'weerwolf' and p_target is not null and t.role <> 'weerwolf'
      when 'seer'  then g.phase = 'night' and me.role = 'ziener' and p_target is not null and p_target <> me.id
                        and not exists (select 1 from ww_actions a where a.game_id = g.id and a.round = g.round and a.kind = 'seer' and a.actor = me.id)
      when 'dummy' then g.phase = 'night'
      when 'wdummy' then g.phase = 'witch' and me.role <> 'heks'
      when 'witch' then g.phase = 'witch' and me.role = 'heks' and (
                          (p_extra = 'save' and g.witch_save and g.night_victim is not null)
                       or (p_extra = 'kill' and g.witch_kill and p_target is not null and p_target <> me.id)
                       or (p_extra = 'skip'))
      when 'vote'  then g.phase = 'vote' and p_target is not null
      else false end;
  end if;
  if not ok then return '{"ok":false,"reason":"not_allowed"}'; end if;

  insert into ww_actions (game_id, round, kind, actor, target, extra)
  values (g.id, g.round, p_kind, me.id, p_target, p_extra)
  on conflict (game_id, round, kind, actor) do update set target = excluded.target, extra = excluded.extra, at = now();
  perform _ww_bump(g.id);
  if p_kind = 'seer' then return jsonb_build_object('ok', true, 'name', t.name, 'role', t.role); end if;
  return '{"ok":true}';
end $$;

-- ---------- the narrator moves the game on ----------
create or replace function public.ww_advance(p_code text, p_host text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g ww_games; victim uuid; top int; second int; target uuid; w ww_actions;
begin
  select * into g from ww_games where code = _ww_norm(p_code) and host_token = p_host for update;
  if not found then return '{"ok":false,"reason":"host"}'; end if;

  if g.phase = 'night' then
    -- the wolves' choice: most votes from living wolves, a tie decided by chance
    select a.target into victim from ww_actions a join ww_players p on p.id = a.actor
     where a.game_id = g.id and a.round = g.round and a.kind = 'wolf' and p.alive and p.role = 'weerwolf'
       and exists (select 1 from ww_players v where v.id = a.target and v.alive)
     group by a.target order by count(*) desc, random() limit 1;
    update ww_games set night_victim = victim, last_deaths = '[]' where id = g.id;
    if exists (select 1 from ww_players where game_id = g.id and role = 'heks' and alive) then
      perform _ww_set_phase(g.id, 'witch');
    else
      if victim is not null then perform _ww_kill(g.id, victim, 'wolf'); end if;
      perform _ww_after_deaths(g.id, 'day');
    end if;

  elsif g.phase = 'witch' then
    select a.* into w from ww_actions a join ww_players p on p.id = a.actor
     where a.game_id = g.id and a.round = g.round and a.kind = 'witch' and p.role = 'heks' limit 1;
    if g.night_victim is not null and not (w.extra is not distinct from 'save') then perform _ww_kill(g.id, g.night_victim, 'wolf'); end if;
    if w.extra = 'save' then update ww_games set witch_save = false where id = g.id; end if;
    if w.extra = 'kill' and w.target is not null then
      perform _ww_kill(g.id, w.target, 'witch');
      update ww_games set witch_kill = false where id = g.id;
    end if;
    perform _ww_after_deaths(g.id, 'day');

  elsif g.phase = 'day' then
    update ww_games set tally = '[]' where id = g.id;
    perform _ww_set_phase(g.id, 'vote');

  elsif g.phase = 'vote' then
    update ww_games set last_deaths = '[]', tally = coalesce((
      select jsonb_agg(jsonb_build_object('id', x.target, 'name', p.name, 'votes', x.c) order by x.c desc, p.name)
        from (select a.target, count(*) c from ww_actions a join ww_players v on v.id = a.actor
               where a.game_id = g.id and a.round = g.round and a.kind = 'vote' and v.alive group by a.target) x
        join ww_players p on p.id = x.target), '[]') where id = g.id;
    select g2.tally into g.tally from ww_games g2 where g2.id = g.id;
    top := coalesce((g.tally->0->>'votes')::int, 0);
    second := coalesce((g.tally->1->>'votes')::int, 0);
    if top > 0 and top > second then perform _ww_kill(g.id, (g.tally->0->>'id')::uuid, 'vote'); end if;
    perform _ww_after_deaths(g.id, 'verdict');

  elsif g.phase = 'verdict' then
    update ww_games set round = round + 1, night_victim = null, last_deaths = '[]' where id = g.id;
    perform _ww_set_phase(g.id, 'night');

  elsif g.phase = 'hunter' then
    select a.target into target from ww_actions a
     where a.game_id = g.id and a.kind = 'hunter' and a.actor = g.hunter_pending order by a.at desc limit 1;
    if target is null then
      -- the hunter didn't shoot: record that, so we don't ask again
      insert into ww_actions (game_id, round, kind, actor) values (g.id, g.round, 'hunter', g.hunter_pending) on conflict do nothing;
    else
      perform _ww_kill(g.id, target, 'hunter');
    end if;
    update ww_games set hunter_pending = null where id = g.id;
    perform _ww_after_deaths(g.id, coalesce(g.hunter_return, 'day'));
  else
    return '{"ok":false,"reason":"phase"}';
  end if;

  perform _ww_bump(g.id);
  return jsonb_build_object('ok', true, 'phase', (select phase from ww_games where id = g.id));
end $$;

-- ---------- what one person may see ----------
create or replace function public.ww_state(p_code text, p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare g ww_games; me ww_players; host boolean; mine jsonb; seer jsonb; wolves jsonb; witch jsonb; progress jsonb;
begin
  select * into g from ww_games where code = _ww_norm(p_code);
  if not found then return null; end if;
  host := g.host_token = p_token;
  if not host then
    select * into me from ww_players where game_id = g.id and token = p_token;
    if not found then return null; end if;
  end if;

  if not host then
    select jsonb_object_agg(a.kind, jsonb_build_object('target', a.target, 'extra', a.extra)) into mine
      from ww_actions a where a.game_id = g.id and a.round = g.round and a.actor = me.id;
    if me.role = 'ziener' then
      select jsonb_build_object('name', p.name, 'role', p.role) into seer
        from ww_actions a join ww_players p on p.id = a.target
       where a.game_id = g.id and a.round = g.round and a.kind = 'seer' and a.actor = me.id;
    end if;
    if me.role = 'weerwolf' and g.phase = 'night' then
      select jsonb_agg(jsonb_build_object('name', p.name, 'target', a.target, 'alive', p.alive) order by p.name) into wolves
        from ww_players p left join ww_actions a on a.actor = p.id and a.game_id = g.id and a.round = g.round and a.kind = 'wolf'
       where p.game_id = g.id and p.role = 'weerwolf';
    end if;
    if me.role = 'heks' and g.phase = 'witch' then
      witch := jsonb_build_object('victim', (select jsonb_build_object('id', id, 'name', name) from ww_players where id = g.night_victim),
                                  'save', g.witch_save, 'kill', g.witch_kill);
    end if;
  end if;

  if host then
    progress := jsonb_build_object(
      'wolves_alive', (select count(*) from ww_players where game_id = g.id and alive and role = 'weerwolf'),
      'wolves_done', (select count(*) from ww_actions a join ww_players p on p.id = a.actor where a.game_id = g.id and a.round = g.round and a.kind = 'wolf' and p.alive),
      'seer_alive', exists (select 1 from ww_players where game_id = g.id and alive and role = 'ziener'),
      'seer_done', exists (select 1 from ww_actions where game_id = g.id and round = g.round and kind = 'seer'),
      'witch_done', exists (select 1 from ww_actions where game_id = g.id and round = g.round and kind = 'witch'),
      'alive', (select count(*) from ww_players where game_id = g.id and alive),
      'votes', (select count(*) from ww_actions a join ww_players p on p.id = a.actor where a.game_id = g.id and a.round = g.round and a.kind = 'vote' and p.alive),
      'hunter_done', exists (select 1 from ww_actions where game_id = g.id and kind = 'hunter' and actor = g.hunter_pending));
  end if;

  return jsonb_build_object(
    'code', g.code, 'phase', g.phase, 'round', g.round, 'winner', g.winner, 'phase_at', g.phase_at,
    'roles', g.roles, 'host', host,
    'last_deaths', g.last_deaths,
    'tally', case when g.phase in ('verdict', 'hunter', 'end') then g.tally else '[]'::jsonb end,
    'hunter', (select jsonb_build_object('id', id, 'name', name) from ww_players where id = g.hunter_pending),
    'me', case when host then null else jsonb_build_object('id', me.id, 'name', me.name, 'role', me.role, 'alive', me.alive) end,
    'mine', coalesce(mine, '{}'), 'seer', seer, 'wolves', wolves, 'witch', witch, 'progress', progress,
    'players', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'alive', p.alive,
        'role', case when host or g.phase = 'end' or not p.alive or p.id = me.id
                       or (me.role = 'weerwolf' and p.role = 'weerwolf') or (me.id is not null and not me.alive)
                     then p.role end) order by p.joined_at)
      from ww_players p where p.game_id = g.id), '[]')
  );
end $$;

revoke all on function public._ww_norm(text), public._ww_token(), public._ww_bump(uuid), public._ww_set_phase(uuid, text),
  public._ww_winner(uuid), public._ww_after_deaths(uuid, text), public._ww_kill(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.ww_new(), public.ww_join(text, text, text), public.ww_kick(text, text, uuid),
  public.ww_start(text, text, jsonb), public.ww_restart(text, text), public.ww_act(text, text, text, uuid, text),
  public.ww_advance(text, text), public.ww_state(text, text) to anon, authenticated;
