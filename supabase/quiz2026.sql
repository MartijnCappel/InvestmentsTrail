-- =====================================================================
--  Quiz van 2026 — database (lives in the "Lost Strategy" Supabase project, tables qz_)
--  Safe to run again: questions are upserted by key.
--
--  * The correct answers live only in qz_questions (RLS on, no policies):
--    the browser gets a question's options while it is open and the
--    correct answer only after the reveal, through the qz_* functions.
--  * Points: a correct answer earns 500 + up to 500 for speed.
--  * Help: from question 2 on, whoever has the lowest score gets two
--    wrong options removed (2 choices left); with 5+ players the next
--    lowest score gets one removed (3 choices left), only when there are
--    at least 3 different scores (so the leaders never get help).
-- =====================================================================

create table if not exists public.qz_questions (
  id      serial primary key,
  qkey    text not null unique,
  topic   text not null,
  q       text not null,
  options text[] not null,      -- 4 options, shown in this order
  correct int  not null,        -- 0..3
  fact    text not null default ''
);
create table if not exists public.qz_games (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,
  host_token text not null,
  phase      text not null default 'lobby',   -- lobby question reveal end
  seconds    int  not null default 20,
  qorder     int[] not null default '{}',
  idx        int  not null default -1,
  q_started  timestamptz,
  q_ends     timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.qz_players (
  id        uuid primary key default gen_random_uuid(),
  game_id   uuid not null references public.qz_games(id) on delete cascade,
  name      text not null,
  token     text not null,
  score     int  not null default 0,
  last_gain int  not null default 0,
  prev_rank int,
  joined_at timestamptz not null default now()
);
create index if not exists qz_players_game on public.qz_players (game_id);
create table if not exists public.qz_answers (
  game_id uuid not null references public.qz_games(id) on delete cascade,
  idx     int  not null,
  player  uuid not null references public.qz_players(id) on delete cascade,
  choice  int  not null,
  correct boolean not null,
  points  int  not null,
  at      timestamptz not null default now(),
  primary key (game_id, idx, player)
);
create table if not exists public.qz_help (
  game_id uuid not null references public.qz_games(id) on delete cascade,
  idx     int  not null,
  player  uuid not null references public.qz_players(id) on delete cascade,
  hidden  int[] not null,
  primary key (game_id, idx, player)
);
create table if not exists public.qz_ticks (
  code       text primary key,
  version    bigint not null default 0,
  phase      text not null default 'lobby',
  updated_at timestamptz not null default now()
);

alter table public.qz_questions enable row level security;
alter table public.qz_games     enable row level security;
alter table public.qz_players   enable row level security;
alter table public.qz_answers   enable row level security;
alter table public.qz_help      enable row level security;
alter table public.qz_ticks     enable row level security;
drop policy if exists "qz ticks are readable" on public.qz_ticks;
create policy "qz ticks are readable" on public.qz_ticks for select to anon, authenticated using (true);
grant select on public.qz_ticks to anon, authenticated;
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'qz_ticks') then
    alter publication supabase_realtime add table public.qz_ticks;
  end if;
end $$;

-- ---------- helpers ----------
create or replace function public._qz_norm(t text) returns text
language sql immutable set search_path = public as $$ select upper(regexp_replace(coalesce(t, ''), '[^A-Za-z0-9]', '', 'g')) $$;

create or replace function public._qz_bump(p_game uuid) returns void
language sql security definer set search_path = public as $$
  update qz_ticks t set version = t.version + 1, phase = g.phase, updated_at = now()
  from qz_games g where g.id = p_game and t.code = g.code
$$;

-- open question number g.idx: timer + help for the lowest scores
create or replace function public._qz_open(p_game uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g qz_games; qq qz_questions; n int; distinct_scores int; r record; wrong int[];
begin
  select * into g from qz_games where id = p_game;
  select * into qq from qz_questions where id = g.qorder[g.idx + 1];
  update qz_games set phase = 'question', q_started = now(), q_ends = now() + make_interval(secs => g.seconds) where id = p_game;
  select count(*), count(distinct score) into n, distinct_scores from qz_players where game_id = p_game;
  if g.idx > 0 and distinct_scores > 1 then
    for r in
      select id, dense_rank() over (order by score) lr from qz_players where game_id = p_game
    loop
      if r.lr = 1 or (r.lr = 2 and n >= 5 and distinct_scores >= 3) then
        select array_agg(i order by random()) into wrong from generate_series(0, 3) i where i <> qq.correct;
        insert into qz_help (game_id, idx, player, hidden)
        values (p_game, g.idx, r.id, wrong[1:(case when r.lr = 1 then 2 else 1 end)])
        on conflict (game_id, idx, player) do update set hidden = excluded.hidden;
      end if;
    end loop;
  end if;
end $$;

-- ---------- public functions ----------
create or replace function public.qz_topics() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('topic', topic, 'count', c) order by topic), '[]')
  from (select topic, count(*) c from qz_questions group by topic) t
$$;

create or replace function public.qz_new() returns jsonb
language plpgsql security definer set search_path = public as $$
declare a text := 'ABCDEFGHJKLMNPRSTUVWXYZ'; c text; t text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  delete from qz_games where created_at < now() - interval '3 days';
  delete from qz_ticks t2 where not exists (select 1 from qz_games g where g.code = t2.code);
  loop
    c := '';
    for i in 1..4 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from qz_games where code = c);
  end loop;
  insert into qz_games (code, host_token) values (c, t);
  insert into qz_ticks (code) values (c) on conflict (code) do update set version = qz_ticks.version + 1, phase = 'lobby';
  return jsonb_build_object('code', c, 'host_token', t);
end $$;

create or replace function public.qz_join(p_code text, p_name text, p_token text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g qz_games; p qz_players; nm text := left(trim(coalesce(p_name, '')), 20); n int := 1; base text;
begin
  select * into g from qz_games where code = _qz_norm(p_code);
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  if p_token is not null then
    select * into p from qz_players where game_id = g.id and token = p_token;
    if found then return jsonb_build_object('ok', true, 'id', p.id, 'token', p.token, 'name', p.name); end if;
  end if;
  if g.phase = 'end' then return '{"ok":false,"reason":"ended"}'; end if;
  if nm = '' then return '{"ok":false,"reason":"name"}'; end if;
  if (select count(*) from qz_players where game_id = g.id) >= 60 then return '{"ok":false,"reason":"full"}'; end if;
  base := nm;
  while exists (select 1 from qz_players where game_id = g.id and lower(name) = lower(nm)) loop
    n := n + 1; nm := base || ' ' || n;
  end loop;
  -- latecomers join with the lowest current score, so they get help straight away
  insert into qz_players (game_id, name, token, score)
  values (g.id, nm, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
          case when g.phase = 'lobby' then 0 else coalesce((select min(score) from qz_players where game_id = g.id), 0) end)
  returning * into p;
  perform _qz_bump(g.id);
  return jsonb_build_object('ok', true, 'id', p.id, 'token', p.token, 'name', p.name);
end $$;

create or replace function public.qz_kick(p_code text, p_host text, p_player uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g qz_games;
begin
  select * into g from qz_games where code = _qz_norm(p_code) and host_token = p_host;
  if not found then return '{"ok":false}'; end if;
  delete from qz_players where id = p_player and game_id = g.id;
  perform _qz_bump(g.id);
  return '{"ok":true}';
end $$;

-- p_settings: {"count":15, "seconds":20, "topics":["Sport","Muziek",...]}
create or replace function public.qz_start(p_code text, p_host text, p_settings jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g qz_games; cnt int; secs int; ids int[]; topics text[];
begin
  select * into g from qz_games where code = _qz_norm(p_code) and host_token = p_host for update;
  if not found then return '{"ok":false,"reason":"host"}'; end if;
  if g.phase <> 'lobby' then return '{"ok":false,"reason":"started"}'; end if;
  if not exists (select 1 from qz_players where game_id = g.id) then return '{"ok":false,"reason":"few"}'; end if;
  cnt := least(100, greatest(1, coalesce((p_settings->>'count')::int, 15)));
  secs := least(60, greatest(10, coalesce((p_settings->>'seconds')::int, 20)));
  select array_agg(x) into topics from jsonb_array_elements_text(coalesce(p_settings->'topics', '[]')) x;
  -- a random pick that takes turns between topics
  select array_agg(id order by rn, r2) into ids from (
    select id, row_number() over (partition by topic order by random()) rn, random() r2
    from qz_questions where topics is null or topic = any(topics)
  ) s where rn <= cnt;
  ids := ids[1:cnt];
  if ids is null then return '{"ok":false,"reason":"topics"}'; end if;
  update qz_games set qorder = ids, seconds = secs, idx = 0 where id = g.id;
  perform _qz_open(g.id);
  perform _qz_bump(g.id);
  return jsonb_build_object('ok', true, 'count', array_length(ids, 1));
end $$;

create or replace function public.qz_answer(p_code text, p_token text, p_choice int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g qz_games; me qz_players; qq qz_questions; h int[]; ok boolean; pts int;
begin
  select * into g from qz_games where code = _qz_norm(p_code);
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into me from qz_players where game_id = g.id and token = p_token;
  if not found then return '{"ok":false,"reason":"player"}'; end if;
  if g.phase <> 'question' then return '{"ok":false,"reason":"closed"}'; end if;
  if now() > g.q_ends + interval '1 second' then return '{"ok":false,"reason":"late"}'; end if;
  if p_choice is null or p_choice < 0 or p_choice > 3 then return '{"ok":false,"reason":"choice"}'; end if;
  select hidden into h from qz_help where game_id = g.id and idx = g.idx and player = me.id;
  if h is not null and p_choice = any(h) then return '{"ok":false,"reason":"choice"}'; end if;
  select * into qq from qz_questions where id = g.qorder[g.idx + 1];
  ok := p_choice = qq.correct;
  pts := case when ok then 500 + round(500 * greatest(0, least(1,
           extract(epoch from (g.q_ends - now())) / greatest(1, extract(epoch from (g.q_ends - g.q_started))))))::int else 0 end;
  insert into qz_answers (game_id, idx, player, choice, correct, points) values (g.id, g.idx, me.id, p_choice, ok, pts)
  on conflict do nothing;
  if not found then return '{"ok":false,"reason":"already"}'; end if;
  perform _qz_bump(g.id);
  return '{"ok":true}';
end $$;

-- close the question: when the time is up or everybody answered
create or replace function public.qz_reveal(p_code text, p_host text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g qz_games; n int; a int;
begin
  select * into g from qz_games where code = _qz_norm(p_code) and host_token = p_host for update;
  if not found then return '{"ok":false,"reason":"host"}'; end if;
  if g.phase <> 'question' then return '{"ok":false,"reason":"phase"}'; end if;
  select count(*) into n from qz_players where game_id = g.id;
  select count(*) into a from qz_answers where game_id = g.id and idx = g.idx;
  if now() < g.q_ends and a < n then return '{"ok":false,"reason":"early"}'; end if;
  -- remember the standing before this question, then add the points
  update qz_players p set prev_rank = r.rk
    from (select id, rank() over (order by score desc) rk from qz_players where game_id = g.id) r where p.id = r.id;
  update qz_players p set last_gain = coalesce(x.points, 0), score = p.score + coalesce(x.points, 0)
    from qz_players p2 left join qz_answers x on x.player = p2.id and x.game_id = g.id and x.idx = g.idx
   where p.id = p2.id and p.game_id = g.id;
  update qz_games set phase = 'reveal' where id = g.id;
  perform _qz_bump(g.id);
  return '{"ok":true}';
end $$;

create or replace function public.qz_next(p_code text, p_host text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g qz_games;
begin
  select * into g from qz_games where code = _qz_norm(p_code) and host_token = p_host for update;
  if not found then return '{"ok":false,"reason":"host"}'; end if;
  if g.phase <> 'reveal' then return '{"ok":false,"reason":"phase"}'; end if;
  if g.idx + 1 >= coalesce(array_length(g.qorder, 1), 0) then
    update qz_games set phase = 'end' where id = g.id;
  else
    update qz_games set idx = idx + 1 where id = g.id;
    perform _qz_open(g.id);
  end if;
  perform _qz_bump(g.id);
  return '{"ok":true}';
end $$;

create or replace function public.qz_restart(p_code text, p_host text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g qz_games;
begin
  select * into g from qz_games where code = _qz_norm(p_code) and host_token = p_host;
  if not found then return '{"ok":false}'; end if;
  delete from qz_answers where game_id = g.id;
  delete from qz_help where game_id = g.id;
  update qz_players set score = 0, last_gain = 0, prev_rank = null where game_id = g.id;
  update qz_games set phase = 'lobby', idx = -1, qorder = '{}', q_started = null, q_ends = null where id = g.id;
  perform _qz_bump(g.id);
  return '{"ok":true}';
end $$;

create or replace function public.qz_state(p_code text, p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare g qz_games; me qz_players; host boolean; qq qz_questions; open boolean; shown boolean; res jsonb;
begin
  select * into g from qz_games where code = _qz_norm(p_code);
  if not found then return null; end if;
  host := g.host_token = p_token;
  if not host then
    select * into me from qz_players where game_id = g.id and token = p_token;
    if not found then return null; end if;
  end if;
  open := g.phase = 'question'; shown := g.phase = 'reveal';
  if open or shown then select * into qq from qz_questions where id = g.qorder[g.idx + 1]; end if;

  res := jsonb_build_object(
    'code', g.code, 'phase', g.phase, 'idx', g.idx, 'total', coalesce(array_length(g.qorder, 1), 0),
    'seconds', g.seconds, 'now', now(), 'q_ends', g.q_ends, 'host', host,
    'answered', (select count(*) from qz_answers where game_id = g.id and idx = g.idx),
    'question', case when open or shown then jsonb_build_object('topic', qq.topic, 'q', qq.q, 'options', to_jsonb(qq.options)) end,
    'correct', case when shown then qq.correct end,
    'fact', case when shown then qq.fact end,
    'dist', case when shown then (select jsonb_agg(coalesce((select count(*) from qz_answers a where a.game_id = g.id and a.idx = g.idx and a.choice = i), 0) order by i) from generate_series(0, 3) i) end,
    'helped', case when host and open then (select count(*) from qz_help where game_id = g.id and idx = g.idx) end,
    'players', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'score', p.score, 'gain', p.last_gain,
                 'rank', p.rk, 'prev', p.prev_rank) order by p.score desc, p.name)
               from (select *, rank() over (order by score desc) rk from qz_players where game_id = g.id) p), '[]')
  );
  if not host then
    res := res || jsonb_build_object('me', jsonb_build_object('id', me.id, 'name', me.name, 'score', me.score, 'gain', me.last_gain),
      'hidden', coalesce((select to_jsonb(hidden) from qz_help where game_id = g.id and idx = g.idx and player = me.id), '[]'),
      'mine', (select jsonb_build_object('choice', choice, 'correct', case when shown then correct end, 'points', case when shown then points end)
                 from qz_answers where game_id = g.id and idx = g.idx and player = me.id));
  end if;
  return res;
end $$;

revoke all on function public._qz_norm(text), public._qz_bump(uuid), public._qz_open(uuid) from public, anon, authenticated;
grant execute on function public.qz_topics(), public.qz_new(), public.qz_join(text, text, text), public.qz_kick(text, text, uuid),
  public.qz_start(text, text, jsonb), public.qz_answer(text, text, int), public.qz_reveal(text, text),
  public.qz_next(text, text), public.qz_restart(text, text), public.qz_state(text, text) to anon, authenticated;

-- ---------- the questions (2026) ----------
insert into public.qz_questions (qkey, topic, q, options, correct, fact) values
-- Sport
('sport-wk', 'Sport', 'Welk land werd in juli 2026 wereldkampioen voetbal?', array['Argentinië','Spanje','Frankrijk','Engeland'], 1,
 'Spanje won de finale in New Jersey met 1-0 na verlenging van Argentinië. Ferran Torres scoorde in de tweede helft van de verlenging.'),
('sport-oranje', 'Sport', 'Door welk land werd Oranje op het WK 2026 na strafschoppen uitgeschakeld?', array['Japan','Mexico','Marokko','Kroatië'], 2,
 'Oranje won zijn groep, maar strandde in de zestiende finale tegen Marokko. Op de elf WK''s daarvoor haalde Nederland altijd minstens de achtste finales.'),
('sport-koeman', 'Sport', 'Ronald Koeman stopte na het WK als bondscoach. Wat appte hij volgens zijn zoon die nacht in de familiegroep?', array['Tijd voor golf','Tijd voor mama','Tijd voor de camper','Tijd voor Barcelona'], 1,
 '''Tijd voor mama'', schreef hij. Koeman wil meer tijd met zijn vrouw, kinderen en kleinkinderen.'),
('sport-rust', 'Sport', 'De rust van de WK-finale was veel langer dan normaal. Hoe lang ongeveer?', array['15 minuten','20 minuten','Ruim 27 minuten','45 minuten'], 2,
 'In de finale tussen Spanje en Argentinië duurde de rust dik 27 minuten.'),
('sport-yamal', 'Sport', 'Van welke WK-speler bestaat een beroemde babyfoto uit 2007, in de armen van Lionel Messi?', array['Pau Cubarsí','Lamine Yamal','Nico Williams','Gavi'], 1,
 'Messi noemde de foto''s met baby Lamine Yamal ''ongelooflijk''. Negentien jaar later stonden ze tegenover elkaar in de WK-finale.'),
('sport-goud', 'Sport', 'Hoeveel gouden medailles won Nederland op de Winterspelen van Milaan-Cortina?', array['6','8','10','12'], 2,
 'Tien keer goud: een record. Nederland eindigde als derde in het medailleklassement.'),
('sport-leerdam', 'Sport', 'Wie won de allereerste Nederlandse gouden medaille op de Winterspelen van 2026?', array['Femke Kok','Jutta Leerdam','Joy Beune','Xandra Velzeboer'], 1,
 'Jutta Leerdam won goud op de 1000 meter en werd in het TeamNL-huis als een heldin onthaald.'),
('sport-f1', 'Sport', 'Wie werd in 2026 wereldkampioen Formule 1?', array['Max Verstappen','Lando Norris','Kimi Antonelli','George Russell'], 2,
 'De Italiaan Kimi Antonelli (Mercedes) werd kampioen. Verstappen won de slotrace in Abu Dhabi en werd tweede in het WK.'),
('sport-tour', 'Sport', 'Tadej Pogačar won de Tour de France 2026. De hoeveelste Tourzege was dat voor hem?', array['Zijn 3e','Zijn 4e','Zijn 5e','Zijn 6e'], 2,
 'Pogačar won zijn vijfde Tour. Mathieu van der Poel won de slotrit in Parijs na een aanval op Montmartre.'),
-- Nieuws
('nieuws-premier', 'Nieuws', 'Wie werd op 23 februari 2026 beëdigd als minister-president?', array['Dilan Yeşilgöz','Rob Jetten','Henri Bontenbal','Frans Timmermans'], 1,
 'Rob Jetten (D66) werd met 38 jaar de jongste premier ooit van Nederland.'),
('nieuws-coalitie', 'Nieuws', 'Welke drie partijen vormen samen het kabinet-Jetten?', array['D66, VVD en CDA','D66, GL-PvdA en CDA','D66, VVD en JA21','D66, CDA en BBB'], 0,
 'Het is een minderheidskabinet: D66, VVD en CDA hebben samen 66 van de 150 zetels in de Tweede Kamer.'),
('nieuws-formatie', 'Nieuws', 'Hoeveel dagen duurde de kabinetsformatie na de verkiezingen van oktober 2025?', array['54 dagen','89 dagen','117 dagen','223 dagen'], 2,
 'Van de verkiezingen op 29 oktober 2025 tot de beëdiging op 23 februari 2026: 117 dagen.'),
('nieuws-gr-datum', 'Nieuws', 'Op welke dag waren in 2026 de gemeenteraadsverkiezingen?', array['3 maart','18 maart','17 april','27 mei'], 1,
 'Op woensdag 18 maart 2026 koos heel Nederland een nieuwe gemeenteraad.'),
('nieuws-denhaag', 'Nieuws', 'Welke partij werd bij de gemeenteraadsverkiezingen veruit de grootste in Den Haag?', array['GroenLinks-PvdA','VVD','Hart voor Den Haag','PVV'], 2,
 'Hart voor Den Haag van Richard de Mos ging van 9 naar 16 zetels.'),
('nieuws-raadszetels', 'Nieuws', 'Welke landelijke partij ging bij de gemeenteraadsverkiezingen van 55 naar 299 raadszetels?', array['PVV','FVD','JA21','D66'], 1,
 'Forum voor Democratie was procentueel de grootste groeier. De PVV ging van 59 naar 101 raadsleden.'),
-- Muziek
('muziek-songfestival', 'Muziek', 'Welk land won het Eurovisie Songfestival 2026 in Wenen?', array['Bulgarije','Oostenrijk','Zweden','Israël'], 0,
 'Zangeres DARA bezorgde Bulgarije de allereerste songfestivalzege ooit, terwijl het land niet bij de favorieten hoorde.'),
('muziek-bangaranga', 'Muziek', 'Hoe heette het winnende songfestivalliedje van 2026?', array['Wasted Love','Michelle','Bangaranga','Tattoo'], 2,
 '''Bangaranga'' van DARA. ''Wasted Love'' won in 2025 en ''Tattoo'' in 2023.'),
('muziek-dean', 'Muziek', 'Olivia Dean stond met ''Man I Need'' heel lang in de Single Top 100 voordat ze op 1 kwam. Hoe lang?', array['4 weken','12 weken','26 weken','52 weken'], 2,
 'Na 26 weken pakte ze de koppositie. Het record blijft van Wham!: Last Christmas ging na 136 weken naar 1.'),
('muziek-fender', 'Muziek', 'Met welk nummer verbraken Sam Fender en Olivia Dean een 73 jaar oud Brits record van 19 weken op nummer 1?', array['Man I Need','Rein Me In','Seventeen Going Under','Dive'], 1,
 '''Rein Me In'' stond pas na acht maanden op 1, dankzij TikTok en streaming.'),
('muziek-smit', 'Muziek', 'Lil Kleine scoorde in 2026 zijn 16e nummer 1-hit. Wie heeft het record met 22 nummer 1-hits?', array['Boef','Marco Borsato','Snelle','Jan Smit'], 3,
 'Jan Smit heeft het record sinds 2015. Lil Kleine staat met 16 nummer 1-hits gelijk met Boef.'),
('muziek-top4000', 'Muziek', 'Welk nummer staat in de Radio 10 Top 4000 van 2026 (weer) op 1?', array['Hotel California','Piano Man','Radar Love','Bohemian Rhapsody'], 3,
 'Queen blijft bovenaan. Radar Love van Golden Earring steeg dit jaar naar plek 4.'),
('muziek-nh100', 'Muziek', 'Welk nummer van Yves Berendse staat voor het tweede jaar op rij op 1 in de Top 100 van Noord-Holland?', array['Terug In De Tijd','Zoutelande','Mag Ik Dan Bij Jou','Het Is Een Nacht'], 0,
 '''Terug In De Tijd'' won opnieuw. De lijst is elk jaar op Hemelvaartsdag te horen op NH Radio.'),
-- Zandvoort
('zandvoort-winnaar', 'Zandvoort', 'Wie won op 23 augustus 2026 de allerlaatste Dutch Grand Prix in Zandvoort?', array['Max Verstappen','Lando Norris','Kimi Antonelli','George Russell'], 1,
 'Lando Norris won voor Antonelli en Russell. Het was zijn tweede zege op Zandvoort, na 2024.'),
('zandvoort-max', 'Zandvoort', 'Hoe verliep die laatste Grand Prix in Zandvoort voor Max Verstappen?', array['Hij werd tweede','Hij won','Hij crashte in de eerste ronde','Hij startte vanaf pole'], 2,
 'Op een vochtige baan crashte Verstappen al in ronde 1. De race werd daarna rood gevlagd.'),
('zandvoort-sprint', 'Zandvoort', 'Wie won op zaterdag de sprintrace van de laatste Dutch Grand Prix?', array['George Russell','Charles Leclerc','Lando Norris','Max Verstappen'], 0,
 'George Russell won de sprint voor Leclerc en Norris. Verstappen werd zesde.'),
('zandvoort-edities', 'Zandvoort', 'Hoeveel keer is de Formule 1 sinds de terugkeer in 2021 in Zandvoort geweest?', array['4 keer','5 keer','6 keer','8 keer'], 2,
 'Zes edities, van 2021 tot en met 2026. Daarvoor was de laatste Dutch GP in 1985, gewonnen door Niki Lauda.'),
('zandvoort-contract', 'Zandvoort', 'Met welk nieuws verraste Max Verstappen op de donderdag voor de laatste GP in Zandvoort?', array['Hij stopt na 2026','Hij gaat naar Mercedes','Hij verlengde bij Red Bull tot 2030','Hij gaat rallyrijden'], 2,
 'Onverwacht verlengde hij zijn contract bij Red Bull Racing tot 2030.'),
('zandvoort-bocht', 'Zandvoort', 'Hoe heet de laatste bocht van het circuit van Zandvoort?', array['Tarzanbocht','Hugenholtzbocht','Arie Luyendykbocht','Scheivlak'], 2,
 'In de eerste ronde van de laatste GP was het juist daar extra nat: in de Arie Luyendykbocht, de kombocht voor het rechte stuk.'),
('zandvoort-formulee', 'Zandvoort', 'Welke raceklasse komt volgens het circuit terug naar Zandvoort nu de Formule 1 weg is?', array['IndyCar','Formule E','MotoGP','NASCAR'], 1,
 'De elektrische Formule E komt terug. ''Absoluut geen vervanger van de Formule 1'', zegt het circuit er zelf bij.'),
-- Suriname
('suriname-president', 'Suriname', 'Wie is de president van Suriname en hield in september 2026 de jaarrede?', array['Chan Santokhi','Jennifer Geerlings-Simons','Ronnie Brunswijk','Gregory Rusland'], 1,
 'Jennifer Geerlings-Simons is sinds juli 2025 de eerste vrouwelijke president van Suriname. Gregory Rusland is haar vicepresident.'),
('suriname-playoff', 'Suriname', 'Tegen welk land verloor Suriname in maart 2026 de play-off om een eerste WK-ticket?', array['Irak','Jamaica','Bolivia','Nieuw-Caledonië'], 2,
 'In Monterrey werd het 2-1 voor Bolivia. Daarmee was de droom van een eerste WK voor Natio voorbij.'),
('suriname-goal', 'Suriname', 'Wie scoorde het doelpunt van Suriname in die play-off tegen Bolivia?', array['Sheraldo Becker','Tjaronn Chery','Liam van Gelderen','Gyrano Kerk'], 2,
 'Verdediger Liam van Gelderen was er als eerste bij na een rebound. Bolivia maakte daarna nog twee goals.'),
('suriname-coach', 'Suriname', 'Wie was bondscoach van Suriname tijdens de WK-play-off?', array['Stanley Menzo','Dick Advocaat','Henk ten Cate','Ronald Koeman'], 2,
 'Henk ten Cate. Stanley Menzo leidde Natio eerder in de kwalificatie, Dick Advocaat was bondscoach van Curaçao.'),
('suriname-olie', 'Suriname', 'Hoe heet het grote offshore-olieproject van TotalEnergies voor de kust van Suriname?', array['GranMorgu','Kwatta Deep','Blauwgrond','Coronie One'], 0,
 'GranMorgu betekent ''grote ochtend'' in het Sranantongo. In 2026 was de helft van de bouw klaar.'),
('suriname-eersteolie', 'Suriname', 'Wanneer moet de eerste olie uit GranMorgu komen?', array['Eind 2026','2027','2028','2032'], 2,
 'De planning is 2028, met zo''n 220.000 vaten per dag. Het project ligt op schema.'),
-- Hoofddorp
('hoofddorp-gemeente', 'Hoofddorp', 'Hoofddorp is de hoofdplaats van welke gemeente?', array['Haarlem','Haarlemmermeer','Zandvoort','Aalsmeer'], 1,
 'Haarlemmermeer. Op 18 maart 2026 koos de gemeente een nieuwe raad.'),
('hoofddorp-nldoet', 'Hoofddorp', 'Bij welk woonzorgcentrum in Hoofddorp klusten de koning en koningin tijdens NLdoet 2026?', array['Klippeholm','Bornholm','Vesterhavet','De Nieuwe Silo'], 1,
 'Ze fristen de binnentuinen van Bornholm op. Klippeholm en Vesterhavet zijn basisscholen in Hoofddorp waar het koningspaar eerder de Koningsspelen opende.'),
('hoofddorp-buienradar', 'Hoofddorp', 'Het was net droog toen het koningspaar in Hoofddorp aankwam. Wat had de koning volgens Máxima van tevoren bekeken?', array['De vertrektijden van Schiphol','De buienradar','De files op de A4','De voetbaluitslagen'], 1,
 '''Mijn man heeft op de buienradar gekeken en het komt allemaal goed'', zei Máxima bij de koffie. En inderdaad: het bleef droog.'),
('hoofddorp-wilg', 'Hoofddorp', 'Máxima ging tijdens NLdoet zo op in een klus dat ze helemaal in het struikgewas stond. Wat deed ze?', array['Een wilgje knotten','Een vogelhuisje ophangen','Appels plukken','Een bankje verven'], 0,
 'Ze mocht een wilgje knotten. De koning groef oude wortels uit en vulde bloembakken.'),
('hoofddorp-keer', 'Hoofddorp', 'Voor de hoeveelste keer organiseerde het Oranje Fonds NLdoet in 2026?', array['De 5e keer','De 12e keer','De 22e keer','De 40e keer'], 2,
 'NLdoet werd in 2026 voor de 22e keer gehouden, op 13 en 14 maart.'),
('hoofddorp-parkeren', 'Hoofddorp', 'Wat besloot de gemeente in juni 2026 voor de straten rond het winkelcentrum van Hoofddorp?', array['Gratis parkeren','Betaald parkeren invoeren','Een autovrije zondag','Een nieuwe tramlijn'], 1,
 'De parkeerschijfzones verdwijnen en betaald parkeren wordt uitgebreid naar het gebied rond het winkelcentrum.')
on conflict (qkey) do update set topic = excluded.topic, q = excluded.q, options = excluded.options, correct = excluded.correct, fact = excluded.fact;
