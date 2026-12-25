-- =====================================================================
--  Detective — more than one case. Run AFTER detective.sql. Safe to run again.
--
--  Case "sporthal": Moord in sporthal De Kolk (the first case, data in detective.sql)
--  Case "kerstpiek": De Diamanten Kerstpiek — diefstal uit het Rijksmuseum (data below)
--
--  Each case has its own evidence, breakthroughs, suspects, tips and dossier solution.
--  Dossier answers are always {"k1":..,"k2":..,"k3":..}; dt_cases.solution holds the right ones.
-- =====================================================================

create table if not exists public.dt_cases (
  id          text primary key,
  title       text not null,
  suspects    text[] not null,
  solution    jsonb not null,           -- {"k1":"..","k2":"..","k3":".."}
  tips        jsonb not null default '[]', -- [{"frac":0.3,"unless":["key",..],"text":".."}]
  solved_body text not null,
  intro_feed  text not null
);
alter table public.dt_cases enable row level security;
alter table public.dt_evidence add column if not exists case_id text not null default 'sporthal';
alter table public.dt_triggers add column if not exists case_id text not null default 'sporthal';
alter table public.dt_games    add column if not exists case_id text not null default 'sporthal';

-- ---------- the cases ----------
insert into public.dt_cases (id, title, suspects, solution, tips, solved_body, intro_feed) values
('sporthal', 'Moord in sporthal De Kolk', array['ruben', 'lotte', 'peter', 'henk'],
 '{"k1":"huurder","k2":"contract","k3":"medeplichtig"}',
 $j$[{"frac":0.3,"unless":["lotte_pas","ruben_log"],"text":"Mensen liegen vaak over waar ze waren. Vergelijk de logboeken van de Analist met de verklaringen. Wie was er écht in de hal?"},
     {"frac":0.55,"unless":["henk_camera"],"text":"Precies tijdens de moord deden de camera's het niet. Toeval? Leg het systeemlog van de camera's eens voor aan de man die erover gaat."},
     {"frac":0.75,"unless":["henk_contract"],"text":"Volg het geld. De Ondervrager heeft de administratie van de zaal. Klopt die planning van de krachthonk wel?"}]$j$,
 'De onbekende huurder is aangehouden. De zaalbeheerder wordt verdacht van medeplichtigheid en fraude.',
 'De Analist en de Ondervrager hebben elk hun eigen dossier. Deel wat je weet, en confronteer de verdachten met wat niet klopt.'),
('kerstpiek', 'De Diamanten Kerstpiek', array['sven', 'isabel', 'kasper', 'claes'],
 '{"k1":"duo","k2":"replica","k3":"boom"}',
 $j$[{"frac":0.3,"unless":["sven_ronde","isabel_vitrine"],"text":"Een vitrine met 1.226 diamanten gaat niet zomaar open. Vraag je af wie die nacht wél langs het alarm kon. De Analist heeft de logboeken."},
     {"frac":0.55,"unless":["kasper_hoogwerker","claes_uv"],"text":"Wie maakt er nu een replica die bijna niemand van echt kan onderscheiden? Kijk goed naar de forensische foto's van de nep-piek, en wie er 's nachts in het Atrium was."},
     {"frac":0.75,"unless":["isabel_final"],"text":"De pasnummers in het toegangslog zeggen niets zonder het pasregister van de Ondervrager. Wie hoort bij pas R-03?"}]$j$,
 'Isabel Verhoef en Kasper Mulder zijn aangehouden. De echte Diamanten Kerstpiek is veilig uit de top van de kerstboom gehaald.',
 'Het onderzoek naar de verdwenen Diamanten Kerstpiek is begonnen. De Analist en de Ondervrager hebben elk hun eigen dossier: deel wat je weet.')
on conflict (id) do update set title = excluded.title, suspects = excluded.suspects, solution = excluded.solution, tips = excluded.tips,
  solved_body = excluded.solved_body, intro_feed = excluded.intro_feed;

-- ---------- functions that now look at the case ----------
create or replace function public._dt_my_evidence(p_game uuid, p_role text) returns setof dt_evidence
language sql stable security definer set search_path = public as $$
  select e.* from dt_evidence e, dt_games g
   where g.id = p_game and e.case_id = g.case_id and position(p_role in e.owner) > 0
     and (e.unlocked_by is null or e.unlocked_by = any(g.unlocked))
$$;

-- pick the case while in the lobby
create or replace function public.dt_set_case(p_code text, p_host text, p_case text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games;
begin
  select * into g from dt_games where code = _dt_norm(p_code) and host_token = p_host for update;
  if not found then return '{"ok":false,"reason":"host"}'; end if;
  if g.phase <> 'lobby' then return '{"ok":false,"reason":"started"}'; end if;
  if not exists (select 1 from dt_cases where id = p_case) then return '{"ok":false,"reason":"case"}'; end if;
  update dt_games set case_id = p_case where id = g.id;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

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
    perform _dt_feed(g.id, 'info', 'Het onderzoek is begonnen', (select intro_feed from dt_cases where id = g.case_id));
  else
    return '{"ok":false,"reason":"phase"}';
  end if;
  perform _dt_bump(g.id);
  return '{"ok":true}';
end $$;

create or replace function public.dt_tick(p_code text, p_host text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; c dt_cases; elapsed numeric; total numeric; changed boolean := false; tip jsonb;
begin
  select * into g from dt_games where code = _dt_norm(p_code) and host_token = p_host for update;
  if not found then return '{"ok":false}'; end if;
  select * into c from dt_cases where id = g.case_id;
  if g.phase = 'investigate' then
    elapsed := extract(epoch from now() - g.started_at) / 60;
    total := extract(epoch from g.ends_at - g.started_at) / 60;
    tip := c.tips -> g.tips_given;
    if tip is not null and elapsed > total * (tip->>'frac')::numeric then
      -- a tip is skipped when the team already found one of its breakthroughs
      if not exists (select 1 from jsonb_array_elements_text(tip->'unless') u where u = any(g.unlocked)) then
        perform _dt_feed(g.id, 'tip', 'Tip van de commissaris', tip->>'text');
      end if;
      update dt_games set tips_given = tips_given + 1 where id = g.id; changed := true;
    end if;
    if now() >= g.ends_at then
      update dt_games set phase = 'dossier', ends_at = now() + interval '4 minutes', ready = '{}' where id = g.id;
      perform _dt_feed(g.id, 'alert', 'De tijd is om!', 'Het Openbaar Ministerie wil een conclusie. Open nu samen het dossier: jullie hebben nog 4 minuten.');
      changed := true;
    end if;
  elsif g.phase = 'dossier' and now() >= g.ends_at then
    update dt_games set phase = 'failed', result = coalesce(result, '{}'::jsonb) || '{"timeout":true}' where id = g.id;
    perform _dt_feed(g.id, 'alert', 'Zaak gesloten zonder oplossing', 'De tijd is op. Het dossier gaat onopgelost naar de kast… Bekijk wat er werkelijk gebeurde.');
    changed := true;
  end if;
  if changed then perform _dt_bump(g.id); end if;
  return '{"ok":true}';
end $$;

create or replace function public.dt_dossier_submit(p_code text, p_token text, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; c dt_cases; me dt_players; n int; k1 boolean; k2 boolean; k3 boolean; good int;
begin
  select * into g from dt_games where code = _dt_norm(p_code) for update;
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into c from dt_cases where id = g.case_id;
  select * into me from dt_players where game_id = g.id and token = p_token;
  if not found then return '{"ok":false,"reason":"player"}'; end if;
  if g.phase <> 'dossier' then return '{"ok":false,"reason":"phase"}'; end if;
  insert into dt_dossier (game_id, player, answers) values (g.id, me.id, p_answers)
  on conflict (game_id, player) do update set answers = excluded.answers, at = now();
  select count(*) into n from dt_dossier where game_id = g.id;
  if n >= 2 then
    -- a link only counts when both detectives made the right one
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
    'code', g.code, 'case', g.case_id, 'phase', g.phase, 'now', now(), 'ends_at', g.ends_at, 'started_at', g.started_at, 'minutes', g.minutes,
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

create or replace function public.dt_ask_begin(p_code text, p_token text, p_suspect text, p_body text, p_evidence text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g dt_games; me dt_players; e dt_evidence; tr dt_triggers; since timestamptz; hist jsonb;
begin
  select * into g from dt_games where code = _dt_norm(p_code) for update;
  if not found then return '{"ok":false,"reason":"code"}'; end if;
  select * into me from dt_players where game_id = g.id and token = p_token;
  if not found then return '{"ok":false,"reason":"player"}'; end if;
  if g.phase <> 'investigate' then return '{"ok":false,"reason":"phase"}'; end if;
  if not exists (select 1 from dt_cases c where c.id = g.case_id and p_suspect = any(c.suspects)) then return '{"ok":false,"reason":"suspect"}'; end if;
  if g.asks >= 200 then return '{"ok":false,"reason":"limit"}'; end if;
  since := (g.thinking->>p_suspect)::timestamptz;
  if since is not null and since > now() - interval '45 seconds' then return '{"ok":false,"reason":"busy"}'; end if;
  if p_evidence is not null then
    select * into e from _dt_my_evidence(g.id, me.role) where key = p_evidence;
    if not found then return '{"ok":false,"reason":"evidence"}'; end if;
  end if;
  if length(trim(coalesce(p_body, ''))) = 0 and p_evidence is null then return '{"ok":false,"reason":"empty"}'; end if;
  select * into tr from dt_triggers t
   where t.case_id = g.case_id and t.suspect = p_suspect and p_evidence = any(t.evidence) and not t.key = any(g.unlocked)
     and (t.requires is null or t.requires = any(g.unlocked)) limit 1;
  insert into dt_messages (game_id, suspect, author, evidence, body) values (g.id, p_suspect, me.role, p_evidence, left(trim(coalesce(p_body, '')), 500));
  update dt_games set thinking = thinking || jsonb_build_object(p_suspect, now()), asks = asks + 1 where id = g.id;
  select coalesce(jsonb_agg(x order by x.id), '[]') into hist from (
    select m.id, m.author, m.body, (select ev.title || ': ' || ev.summary from dt_evidence ev where ev.key = m.evidence) evidence
      from dt_messages m where m.game_id = g.id and m.suspect = p_suspect order by m.id desc limit 24) x;
  perform _dt_bump(g.id);
  return jsonb_build_object('ok', true, 'game', g.id, 'case', g.case_id, 'role', me.role, 'breakthrough', tr.key,
    'unlocked', (select coalesce(jsonb_agg(t.key), '[]') from dt_triggers t where t.case_id = g.case_id and t.suspect = p_suspect and t.key = any(g.unlocked)),
    'evidence', case when e.key is not null then jsonb_build_object('key', e.key, 'title', e.title, 'summary', e.summary) end,
    'history', hist);
end $$;

create or replace function public.dt_report_data(p_code text, p_host text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('game', g.id, 'case', g.case_id, 'phase', g.phase, 'unlocked', to_jsonb(g.unlocked), 'attempts', g.attempts, 'result', g.result, 'report', g.report,
    'minutes_used', round(extract(epoch from (now() - g.started_at)) / 60),
    'players', (select jsonb_agg(jsonb_build_object('name', name, 'role', role)) from dt_players where game_id = g.id))
  from dt_games g where g.code = _dt_norm(p_code) and g.host_token = p_host
$$;

revoke all on function public.dt_ask_begin(text, text, text, text, text), public.dt_report_data(text, text) from public, anon, authenticated;
grant execute on function public.dt_ask_begin(text, text, text, text, text), public.dt_report_data(text, text) to service_role;
grant execute on function public.dt_set_case(text, text, text), public.dt_start(text, text, int), public.dt_tick(text, text),
  public.dt_dossier_submit(text, text, jsonb), public.dt_state(text, text) to anon, authenticated;

-- =====================================================================
--  Case 2: De Diamanten Kerstpiek (fictief verhaal)
--  Nacht van dinsdag 22 op woensdag 23 december 2026, Rijksmuseum, kersttentoonstelling "Kerst aan de Gracht".
-- =====================================================================
insert into public.dt_evidence (key, case_id, owner, sort, kind, title, summary, body, media, unlocked_by) values
-- Analist
('k_ronde', 'kerstpiek', 'A', 1, 'log', 'Rondelog nachtbeveiliging',
 'Nachtbeveiliger Sven Bakker scande elk uur zijn pas bij de controlepunten, behalve tussen 01:58 en 02:52. Toen scande hij nergens.',
 $t$RONDESYSTEEM RIJKSMUSEUM · nacht 22/23-12-2026 · beveiliger S. Bakker
00:02 | Eregalerij | Atrium | Vleugel Oost | Depot-ingang   ✓
01:01 | Eregalerij | Atrium | Vleugel Oost | Depot-ingang   ✓
01:58 | Eregalerij                                         ✓
02:00 – 02:52 | GEEN SCANS
02:53 | Atrium | Eregalerij | Vleugel Oost | Depot-ingang   ✓
04:01 | Eregalerij | Atrium | Vleugel Oost | Depot-ingang   ✓$t$, null, null),
('k_vitrine', 'kerstpiek', 'A', 2, 'log', 'Systeemlog vitrine Eregalerij',
 'De beveiligde vitrine van de piek stond sinds 17:58 in "onderhoudsmodus", ingesteld met code 4417 van de afdeling restauratie. Om 02:16 ging de vitrine open zonder alarm.',
 $t$VITRINE EG-01 "DE DIAMANTEN KERSTPIEK" · gebeurtenissen 22/23-12
17:58:41 | ONDERHOUDSMODUS AAN | code 4417 (afdeling restauratie) | reden: "kalibratie klimaatsensor"
02:16:09 | DEUR GEOPEND        | geen alarm (onderhoudsmodus)
02:21:37 | DEUR GESLOTEN       |
10:52:00 | DEUR GEOPEND        | sleutel conservator (persmoment)
Let op: de onderhoudsmodus is niet uitgeschakeld.$t$, null, null),
('k_passen', 'kerstpiek', 'A', 3, 'log', 'Toegangslog personeelsingang',
 'Die nacht kwamen twee passen binnen via de personeelsingang: pas R-03 om 02:09 en leverancierspas L-07 om 02:19. Van wie die passen zijn, staat niet in dit log.',
 $t$TOEGANGSSYSTEEM PERSONEELSINGANG · nacht 22/23-12-2026
22:47 | UIT | pas B-11 (beveiliging, dagdienst)
23:00 | IN  | pas B-02 (beveiliging, nachtdienst)
02:09 | IN  | pas R-03
02:19 | IN  | pas L-07 (leverancier)
02:44 | UIT | pas L-07 (leverancier)
02:48 | UIT | pas R-03
07:30 | IN  | pas B-14 (beveiliging, dagdienst)
Passen worden aan personen gekoppeld in het pasregister (afdeling HR / facilitair).$t$, null, null),
('k_atrium', 'kerstpiek', 'A', 4, 'video', 'Camerabeelden Atrium 02:31',
 'Bewakingsbeelden van het Atrium: om 02:31 rijdt iemand met de hoogwerker naar de top van de grote kerstboom. De lichtjes in de top gaan even uit en weer aan.',
 $t$Camera A3 (Atrium) · 02:31:05 – 02:38:50: een persoon in donkere kleding rijdt de hoogwerker van de decorateur naar de top van de kerstboom van 12 meter. De lichtjes in de top gaan uit, en na zeven minuten weer aan. Gezicht niet herkenbaar. Op de rug van de jas staat een logo, te onscherp om te lezen.$t$, 'cctv2', null),
('k_uv', 'kerstpiek', 'A', 5, 'photo', 'Forensisch rapport: de nep-piek',
 'De piek in de vitrine is een replica. Onder UV-licht licht de "saffier" niet op: het is glas. In de binnenrand staat een klein meesterteken: "KM". Het ontwerp klopt tot op de tiende millimeter, alsof het van een 3D-scan is gemaakt.',
 $t$Forensisch rapport · object uit vitrine EG-01
· Materiaal: verguld zilver i.p.v. 22-karaats goud · "diamanten": zirkonia · "saffier": blauw glas (geen fluorescentie onder UV)
· Afmetingen: wijken minder dan 0,1 mm af van het origineel → vermoedelijk gemaakt op basis van een 3D-scan
· Binnenrand: ingeslagen meesterteken "KM" (Amsterdams model)
· Op de replica: sporen van dennennaalden en glitter$t$, 'piekuv', null),
-- Ondervrager
('k_sven_verklaring', 'kerstpiek', 'B', 1, 'doc', 'Verklaring nachtbeveiliger Sven Bakker',
 'Sven verklaart dat hij de hele nacht elk uur zijn rondes liep en "niets bijzonders" zag of hoorde.',
 $t$Verklaring S. Bakker (24), nachtbeveiliger, afgenomen 23-12 om 12:15:
"Ik heb gewoon mijn rondes gelopen, elk uur, zoals altijd. Alles was rustig. Ik heb niks gezien en niks gehoord. Die vitrine zat dicht toen ik langskwam."
Collega dagdienst: "Sven is aardig, maar hij zit nogal vaak op zijn telefoon. Hij streamt 's nachts games."$t$, null, null),
('k_pasregister', 'kerstpiek', 'B', 2, 'doc', 'Pasregister personeel en leveranciers',
 'Het pasregister koppelt passen aan personen. R-03 is van restaurator Isabel Verhoef. L-07 is van Mulder Feestdecoraties (Kasper Mulder), de decorateur van de kerstboom.',
 $t$PASREGISTER (uittreksel) · facilitair bedrijf Rijksmuseum
B-02 | S. Bakker          | beveiliging, nachtdienst
B-11 | R. Pinas           | beveiliging, dagdienst
B-14 | M. de Haan         | beveiliging, dagdienst
R-03 | dr. I. Verhoef     | restauratie (edelsmeedkunst) · 24/7-toegang
R-05 | T. Okafor          | restauratie (schilderijen)
L-07 | Mulder Feestdecoraties (K. Mulder) | leverancier kerstdecoratie · geldig 25-11 t/m 08-01
L-12 | Schoonmaakbedrijf Glans | leverancier$t$, null, null),
('k_isabel_collegas', 'kerstpiek', 'B', 3, 'doc', 'Gesprekken met collega''s over Isabel',
 'Collega''s vertellen dat restaurator Isabel Verhoef boos was omdat haar afdeling werd wegbezuinigd. Ze had de piek in november drie weken in haar atelier voor restauratie, en had het opvallend vaak over "een oude studievriend, goudsmid".',
 $t$Hoofd collecties: "Isabel heeft de piek in november drie weken in haar atelier gehad. Schoonmaken, en een complete 3D-scan voor de catalogus."
Collega restauratie: "Ze was woedend toen bleek dat de afdeling edelsmeedkunst volgend jaar wordt opgeheven. Ze zei: 'Die piek is meer waard dan mijn hele afdeling, en ik mag hem poetsen.'"
Kantinemedewerker: "Ze had het steeds over een oude studievriend van de vakschool, een goudsmid. Die doet nu iets met kerstversiering, zei ze."$t$, null, null),
('k_contract', 'kerstpiek', 'B', 4, 'doc', 'Contract en achtergrond Mulder Feestdecoraties',
 'Mulder Feestdecoraties zette op 1 december de kerstboom van 12 meter in het Atrium neer en komt hem op 6 januari weer afbreken, met een eigen hoogwerker. Eigenaar Kasper Mulder is opgeleid goudsmid; zijn bedrijf zit diep in de schulden.',
 $t$OPDRACHT KERSTDECORATIE 2026 · Mulder Feestdecoraties, Amsterdam (Jordaan)
· Opbouw kerstboom Atrium (12 m): 1 december · Afbouw: woensdag 6 januari, 07:00 (vóór openingstijd)
· Hoogwerker blijft in het museum staan; sleutel bij de beveiliging, reservesleutel bij de leverancier
· Eigenaar: Kasper Mulder (41) · opleiding: Vakschool Schoonhoven, goud- en zilversmid (zelfde jaar als dr. I. Verhoef)
· KvK/curator: bedrijf heeft € 186.000 schuld, beslag gelegd op bedrijfsbus (november 2026)$t$, null, null),
-- unlocked by breakthroughs
('k_n_sven', 'kerstpiek', 'B', 10, 'doc', 'Verklaring Sven: lichtjes in de boom',
 'Sven geeft toe dat hij van 02:00 tot 02:52 in de kantine zat te gamen. Rond half drie hoorde hij het gezoem van de hoogwerker en zag hij de lichtjes in de top van de kerstboom uitgaan.',
 $t$"Oké, ik zat in de kantine. Ik deed mee aan een online toernooi, ik kon niet weg. Rond half drie hoorde ik een zoemend geluid, zo'n hoogwerker. Door het raampje zag ik dat de lichtjes in de top van de grote boom uitgingen. Ik dacht: de decorateur repareert iets. Pas na een minuut of zeven gingen ze weer aan."$t$, null, 'sven_ronde'),
('k_n_isabel', 'kerstpiek', 'A', 10, 'doc', 'Verklaring Isabel: de onderhoudsmodus',
 'Isabel geeft toe dat zij om 17:58 de vitrine in onderhoudsmodus zette, "voor de kalibratie van de klimaatsensor", en zegt dat ze vergat hem terug te zetten. Ze ontkent dat ze die nacht in het museum was.',
 $t$"Ja, dat was mijn code. Ik moest de klimaatsensor kalibreren, voor de diamanten is de luchtvochtigheid cruciaal. Ik ben het daarna vergeten terug te zetten, dat had niet mogen gebeuren.
Maar ik was die nacht thuis. Ik lag om elf uur in bed."$t$, null, 'isabel_vitrine'),
('k_n_kasper', 'kerstpiek', 'B', 11, 'doc', 'Verklaring Kasper: het pakketje in de top',
 'Kasper geeft toe dat hij om half drie op de hoogwerker stond. Isabel had hem gevraagd "een pakketje" in de top van de boom te verstoppen, "een verrassing voor de afbouw op 6 januari". Hij zegt dat hij niet wist wat erin zat.',
 $t$"Goed, dat was ik op die hoogwerker. Isabel belde me: of ik 's nachts kon komen, ze zou me binnenlaten. Ik moest een pakketje, zo groot als een schoenendoos, in de top van de boom vastzetten, tussen de takken achter de ster. 'Een verrassing voor de afbouw', zei ze. Op 6 januari zou ik het er weer uithalen.
Ik weet niet wat erin zit. Echt niet."$t$, null, 'kasper_hoogwerker'),
('k_n_claes', 'kerstpiek', 'A', 11, 'doc', 'Analyse expert Claes: het meesterteken',
 'Diamantair Pieter-Jan Claes herkent het meesterteken "KM" van een Amsterdamse goudsmid: Kasper Mulder. Een replica die zo precies is, kan volgens hem alleen gemaakt zijn met de 3D-scan van het museum.',
 $t$"KM… dat teken ken ik van de vakbeurs in Antwerpen. Kasper Mulder, een Amsterdammer, briljant vakman, maar hij is ermee gestopt. Deze replica is gemaakt met de exacte maten van het origineel. Zo'n scan heeft alleen het museum, of iemand die de piek in handen heeft gehad. Ik had hem maar vijf minuten vast tijdens het persmoment: toen zag ik dat de saffier niet leefde."$t$, null, 'claes_uv'),
('k_n_final', 'kerstpiek', 'AB', 20, 'doc', 'Bekentenis Isabel: de wissel',
 'Isabel bekent. Ze liet Kasper een replica maken van haar 3D-scan, zette de vitrine in onderhoudsmodus en wisselde om 02:16 de echte piek voor de nep-piek. De echte piek verstopte Kasper in de top van de kerstboom. Op 6 januari zou hij hem er bij de afbraak uithalen.',
 $t$"Het was mijn piek. Ik heb hem drie weken in mijn handen gehad, ik ken elke diamant. En dan heffen ze mijn afdeling op.
Kasper maakte de replica, van mijn scan. Ik zette de vitrine op onderhoud, kwam om negen over twee binnen en heb ze om 02:16 gewisseld. De echte zat in een doos met dennengroen; Kasper heeft hem in de top van de boom gezet. Bij de afbouw op 6 januari zou hij gewoon mee naar buiten gaan, tussen de kerstversiering. Niemand controleert een doos met kerstballen."$t$, 'boom', 'isabel_final')
on conflict (key) do update set case_id = excluded.case_id, owner = excluded.owner, sort = excluded.sort, kind = excluded.kind, title = excluded.title,
  summary = excluded.summary, body = excluded.body, media = excluded.media, unlocked_by = excluded.unlocked_by;

insert into public.dt_triggers (key, case_id, suspect, evidence, requires, feed_title, feed_body) values
('sven_ronde', 'kerstpiek', 'sven', array['k_ronde'], null, 'Doorbraak bij Sven Bakker',
 'Sven liep geen rondes tussen 02:00 en 02:52: hij zat te gamen. Rond half drie zag hij de lichtjes in de top van de kerstboom uitgaan en hoorde hij een hoogwerker.'),
('isabel_vitrine', 'kerstpiek', 'isabel', array['k_vitrine'], null, 'Doorbraak bij Isabel Verhoef',
 'De onderhoudsmodus van de vitrine werd ingesteld met de code van restaurator Isabel Verhoef. Zij zegt dat ze vergat hem terug te zetten.'),
('kasper_hoogwerker', 'kerstpiek', 'kasper', array['k_atrium', 'k_n_sven', 'k_pasregister'], null, 'Doorbraak bij Kasper Mulder',
 'Kasper stond om half drie op de hoogwerker. Isabel liet hem binnen en vroeg hem een pakketje in de top van de kerstboom te verstoppen.'),
('claes_uv', 'kerstpiek', 'claes', array['k_uv'], null, 'Doorbraak bij Pieter-Jan Claes',
 'De expert herkent het meesterteken "KM": goudsmid Kasper Mulder. De replica is gemaakt met de exacte maten van het origineel.'),
('isabel_final', 'kerstpiek', 'isabel', array['k_pasregister', 'k_passen', 'k_n_kasper', 'k_n_claes'], 'isabel_vitrine', 'Grote doorbraak: Isabel bekent',
 'Isabel en Kasper wisselden de echte piek om met een replica. De echte Diamanten Kerstpiek zit in de top van de kerstboom in het Atrium.')
on conflict (key) do update set case_id = excluded.case_id, suspect = excluded.suspect, evidence = excluded.evidence, requires = excluded.requires,
  feed_title = excluded.feed_title, feed_body = excluded.feed_body;
