-- =====================================================================
--  Detective — extra detectives. Run after detective_cases.sql. Safe to run again.
--  More than two people can play: each role (A = Analist, B = Ondervrager) can have several players,
--  who share that role's evidence. Late joiners can still log in during the game and pick a role.
--  The dossier opens, and a conclusion counts, once at least one player of each role has pressed or submitted.
-- =====================================================================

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
  if g.phase in ('solved', 'failed') then return '{"ok":false,"reason":"started"}'; end if;
  if (select count(*) from dt_players where game_id = g.id) >= 8 then return '{"ok":false,"reason":"full"}'; end if;
  insert into dt_players (game_id, name, token) values (g.id, nm, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')) returning * into p;
  if g.phase <> 'lobby' then
    perform _dt_feed(g.id, 'info', 'Extra rechercheur', p.name || ' doet mee met het onderzoek.');
  end if;
  perform _dt_bump(g.id);
  return jsonb_build_object('ok', true, 'token', p.token, 'name', p.name);
end $$;

-- pick your role; in the lobby you may change it, later only a player without a role (a late joiner) picks one
create or replace function public.dt_role(p_code text, p_token text, p_role text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; me dt_players;
begin
  select * into g from dt_games where code = _dt_norm(p_code);
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into me from dt_players where game_id = g.id and token = p_token;
  if not found then return '{"ok":false,"reason":"player"}'; end if;
  if p_role not in ('A', 'B') then return '{"ok":false,"reason":"role"}'; end if;
  if g.phase <> 'lobby' and (me.role is not null or g.phase in ('solved', 'failed')) then return '{"ok":false,"reason":"started"}'; end if;
  update dt_players set role = p_role where id = me.id;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

create or replace function public.dt_dossier_open(p_code text, p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; me dt_players; nr text[];
begin
  select * into g from dt_games where code = _dt_norm(p_code) for update;
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into me from dt_players where game_id = g.id and token = p_token;
  if not found or me.role is null then return '{"ok":false,"reason":"player"}'; end if;
  if g.phase <> 'investigate' then return '{"ok":false,"reason":"phase"}'; end if;
  if me.id = any(g.ready) then
    update dt_games set ready = array_remove(ready, me.id) where id = g.id returning * into g;
  else
    update dt_games set ready = array_append(ready, me.id) where id = g.id returning * into g;
    select array_agg(distinct role) into nr from dt_players where id = any(g.ready) and role is not null;
    if nr @> array['A', 'B'] then
      update dt_games set phase = 'dossier', ends_at = least(ends_at, now() + interval '6 minutes') where id = g.id;
      perform _dt_feed(g.id, 'alert', 'Het dossier is geopend', 'De rechercheurs leggen nu tegelijk hun conclusie vast. Drie koppelingen moeten kloppen.');
    end if;
  end if;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

create or replace function public.dt_dossier_submit(p_code text, p_token text, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; c dt_cases; me dt_players; nr text[]; k1 boolean; k2 boolean; k3 boolean; good int;
begin
  select * into g from dt_games where code = _dt_norm(p_code) for update;
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into c from dt_cases where id = g.case_id;
  select * into me from dt_players where game_id = g.id and token = p_token;
  if not found or me.role is null then return '{"ok":false,"reason":"player"}'; end if;
  if g.phase <> 'dossier' then return '{"ok":false,"reason":"phase"}'; end if;
  insert into dt_dossier (game_id, player, answers) values (g.id, me.id, p_answers)
  on conflict (game_id, player) do update set answers = excluded.answers, at = now();
  select array_agg(distinct p.role) into nr from dt_dossier d join dt_players p on p.id = d.player where d.game_id = g.id;
  if nr @> array['A', 'B'] then
    select bool_and(answers->>'k1' = c.solution->>'k1'), bool_and(answers->>'k2' = c.solution->>'k2'), bool_and(answers->>'k3' = c.solution->>'k3')
      into k1, k2, k3 from dt_dossier where game_id = g.id;
    good := k1::int + k2::int + k3::int;
    update dt_games set attempts = attempts + 1,
      result = jsonb_build_object('good', good, 'k1', k1, 'k2', k2, 'k3', k3, 'attempt', g.attempts + 1,
                                  'agree', (select count(distinct answers) = 1 from dt_dossier where game_id = g.id)) where id = g.id;
    if good = 3 then
      update dt_games set phase = 'solved' where id = g.id;
      perform _dt_feed(g.id, 'breakthrough', 'ZAAK OPGELOST', c.solved_body);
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
