-- =====================================================================
--  !!! SPOILERS — NIET LEZEN ALS JE DEZE ZAAK NOG WILT SPELEN !!!
--  Detective — case 4: "Het Verdwenen Sprookje" (funny with a touch of spooky). Run after detective_cases.sql.
--  Safe to run again. Fictional story in the Sprookjesbos of the Efteling, dinsdag 29 december 2026, before opening time.
-- =====================================================================
insert into public.dt_cases (id, title, suspects, solution, tips, solved_body, intro_feed) values
('sprookjes', 'Het Verdwenen Sprookje', array['gerrit', 'bennie', 'fenna', 'ingrid'],
 '{"k1":"fenna","k2":"viraal","k3":"peperkoek"}',
 $j$[{"frac":0.3,"unless":["bennie_nacht","gerrit_pen"],"text":"Een briefje in paarse vulpeninkt, een bos dat 's nachts dicht is… Toch was er iemand. Kijk in het pasjeslog van de Analist wie er 's nachts binnen was, en wie nooit meer naar buiten ging."},
     {"frac":0.55,"unless":["ingrid_mail","fenna_account"],"text":"Wie heeft er baat bij dat een sprookje verdwijnt? Soms gaat het niet om de sprookjes zelf, maar om wat mensen erover gaan zeggen. Kijk eens wat er om twaalf uur online gaat gebeuren."},
     {"frac":0.75,"unless":["fenna_final"],"text":"Een rode cape uit de kostuumafdeling en een lampje op een stokje. Wie leende die cape om 02:40? Het pasnummer staat bij de Analist, de namen bij de Ondervrager."}]$j$,
 'De dader is ontmaskerd, en Doornroosje, het mandje en het spinnewiel zijn ongedeerd teruggevonden. Het park gaat om 10:00 gewoon open. De verteller krijgt een groots afscheid.',
 'Het onderzoek in het Sprookjesbos is begonnen. Om 10:00 gaat het park open, om 12:00 "verdwijnt het hele sprookje". De Analist en de Ondervrager hebben elk hun eigen dossier: deel wat je weet.')
on conflict (id) do update set title = excluded.title, suspects = excluded.suspects, solution = excluded.solution, tips = excluded.tips,
  solved_body = excluded.solved_body, intro_feed = excluded.intro_feed;

insert into public.dt_evidence (key, case_id, owner, sort, kind, title, summary, body, media, unlocked_by) values
-- Analist
('s_passen', 'sprookjes', 'A', 1, 'log', 'Pasjeslog personeelspoorten (nacht)',
 'Vannacht waren er twee pasjes actief in het Sprookjesbos: pas B-07 ging om 23:50 de werkplaats in en kwam er nooit meer uit. Pas S-114 kwam om 02:38 binnen, opende om 02:40 de kostuumafdeling en ging om 04:15 weer naar buiten.',
 $t$TOEGANGSSYSTEEM SPROOKJESBOS · nacht ma 28 / di 29-12-2026
23:50 | IN  | werkplaats hovenier       | pas B-07
02:38 | IN  | personeelspoort Noord     | pas S-114
02:40 | IN  | kostuumafdeling           | pas S-114
02:47 | IN  | dienstpad Sprookjesbos    | pas S-114
04:15 | UIT | personeelspoort Noord     | pas S-114
06:30 | IN  | personeelspoort Noord     | pas M-02
Pas B-07: na 23:50 geen UIT-registratie.
Pasnummers worden aan medewerkers gekoppeld in het personeelsrooster.$t$, null, null),
('s_camera', 'sprookjes', 'A', 2, 'video', 'Nachtcamera Sprookjesbos 03:02',
 'Infraroodbeelden van het Sprookjesbos: om 03:02 duwt een figuur in een rode cape met capuchon een bed op wieltjes over het pad. Voor het gezicht hangt een lampje aan een stokje. Het gezicht is niet te zien.',
 $t$Camera SB-4 (pad bij het Doornroosjeskasteel, infrarood) · 03:02:10 – 03:05:40: een figuur in een rode cape met capuchon duwt een bed op wieltjes (met iemand erop die niet beweegt) over het pad, richting het oosten van het bos. Aan een stokje hangt een rond lampje voor het gezicht. Op de terugweg, om 03:21, draagt de figuur een mandje en een spinnewiel.$t$, 'cctv4', null),
('s_briefje', 'sprookjes', 'A', 3, 'photo', 'Forensisch rapport: het briefje bij de Wensput',
 'Het briefje "Om twaalf uur verdwijnt het hele sprookje" is geschreven met paarse vulpeninkt, dezelfde inkt als die van de verteller. Maar het handschrift is overgetrokken, en op de achterkant zit de afdruk van een glitter-telefoonhoesje.',
 $t$Forensisch rapport · briefje gevonden bij de Wensput, 06:40
· Tekst: "Om twaalf uur verdwijnt het hele sprookje."
· Inkt: paarse vulpeninkt (merk en kleur gelijk aan de vulpen van verteller G. Smulders)
· Handschrift: trillerige, overgetrokken lijnen; de letters lijken gekopieerd van een voorbeeld
· Achterkant: afdruk van een telefoonhoesje met glitter en een klein hartje
· Spelfout: "verdwijd" doorgestreept en verbeterd$t$, 'briefje', null),
('s_planner', 'sprookjes', 'A', 4, 'log', 'Planner sociale media (park-wifi)',
 'Via het park-wifi heeft het anonieme account @sprookjesbos.insider om 12:00 een bericht ingepland: "Het sprookje is verdwenen… 🌹 #WaarIsDoornroosje". Ingepland vanaf een apparaat met de naam "iPhone van F."',
 $t$PARK-WIFI · uitgaand verkeer naar een planner voor sociale media (uittreksel)
ma 28-12 21:14 | account @sprookjesbos.insider (anoniem, 12 volgers) | apparaat "iPhone van F."
Ingepland bericht · di 29-12 12:00:
"Het sprookje is verdwenen… 🌹 Wie vindt Doornroosje? Volg de hints! #WaarIsDoornroosje #sprookjesbos #mysterie"
Ingepland bericht · di 29-12 15:00:
"GEVONDEN!! 😱 Kijk mee hoe het sprookje terugkeert… (live)"$t$, null, null),
('s_kostuum', 'sprookjes', 'A', 5, 'log', 'Uitleenregister kostuumafdeling',
 'Om 02:40 is er een Roodkapje-cape (maat S) uitgeleend met pas S-114. Als reden staat er: "fotoshoot". De cape is niet teruggebracht.',
 $t$KOSTUUMAFDELING · uitleenregister (zelfbediening met pas)
21-12 | 14:10 | Kabouter-muts (3x)         | pas B-07 | reden: "onderhoud figuren"
29-12 | 02:40 | Roodkapje-cape, maat S     | pas S-114 | reden: "fotoshoot"
Status Roodkapje-cape: NIET teruggebracht$t$, null, null),
-- Ondervrager
('s_gerrit', 'sprookjes', 'B', 1, 'doc', 'Verklaring van de verteller, Gerrit Smulders',
 'Verteller Gerrit Smulders gaat over drie dagen met pensioen, na 41 jaar. Hij zegt eerlijk dat hij "helemaal niet weg wil" en dat het bos "zonder verhalen gewoon bomen zijn".',
 $t$Verklaring G. Smulders (67), verteller Sprookjesbos sinds 1985, afgenomen 07:15:
"Er was eens een man die 41 jaar lang elke ochtend het bos in liep. Over drie dagen moet hij weg. Nee, ik wil helemaal niet weg, waarom zou ik liegen?
Zonder verhalen zijn het gewoon bomen. Maar dit? Doornroosje stelen? Dat doe je een sprookje niet aan."$t$, null, null),
('s_rooster', 'sprookjes', 'B', 2, 'doc', 'Personeelsrooster en pasnummers',
 'Het rooster koppelt pasnummers aan medewerkers: B-07 is hovenier Bennie de Bruin, S-114 is stagiaire marketing Fenna Kuipers (contract tot en met 31 december), V-01 is verteller Gerrit Smulders, M-02 is manager Ingrid Haverkamp.',
 $t$PERSONEELSROOSTER SPROOKJESBOS · week 53
B-07  | Bennie de Bruin   | hovenier & kabouterschilder | dienst 05:30–14:00
S-114 | Fenna Kuipers     | stagiaire marketing (contract t/m 31-12) | dienst 09:00–17:00
V-01  | Gerrit Smulders   | verteller (laatste werkdag 31-12) | dienst 09:30–17:00
M-02  | Ingrid Haverkamp  | manager Sprookjesbos | dienst 06:30–18:00
Opmerking: niemand van dit team heeft vannacht dienst.$t$, null, null),
('s_roddels', 'sprookjes', 'B', 3, 'doc', 'Kantinepraat van de collega''s',
 'Collega''s vertellen dat de paarse vulpen van Gerrit sinds maandag zoek is, dat Fenna maandag een "afscheidsfilmpje" met Gerrit maakte, dat Bennie ruzie heeft met zijn vrouw, en dat Ingrid het bos wil "vernieuwen" met schermen.',
 $t$Kassamedewerker: "Gerrit is helemaal van slag. Zijn paarse vulpen is weg sinds maandag. Die heeft hij al sinds 1985!"
Collega marketing: "Fenna heeft maandag een afscheidsfilmpje met Gerrit gemaakt. Ze liet hem 'Er was eens' wel tien keer opschrijven, 'voor de beelden'."
Schilder: "Bennie heeft ruzie met zijn vrouw. Ik denk dat hij soms in de werkplaats slaapt, tussen de kabouters."
Technicus: "Ingrid wil het Sprookjesbos 'vernieuwen'. Met touchscreens. Bij de Wensput. Ik krijg er rillingen van."$t$, null, null),
('s_mail', 'sprookjes', 'B', 4, 'mail', 'E-mail van Ingrid aan Fenna',
 'Manager Ingrid schreef stagiaire Fenna vorige week: "Je contract loopt op 31 december af. Laat zien wat je kunt: zorg dat het Sprookjesbos deze week viraal gaat. Dan praten we verder."',
 $t$Van: Ingrid Haverkamp
Aan: Fenna Kuipers
Datum: 22-12-2026 17:48
Onderwerp: Je stage

Hoi Fenna,
Je contract loopt op 31 december af. Ik zou je graag houden, maar daarvoor moet ik de directie overtuigen. Laat zien wat je kunt: zorg dat het Sprookjesbos deze week viraal gaat. Dan praten we verder.
PS: denk ook mee over "Sprookjesbos 2.0" (schermen, apps). De oude verhalen zijn een beetje… oud.
Groet, Ingrid$t$, null, null),
-- unlocked by breakthroughs
('s_n_gerrit', 'sprookjes', 'B', 10, 'doc', 'Verklaring Gerrit: de verdwenen vulpen',
 'Gerrit vertelt dat zijn paarse vulpen verdween na het "afscheidsfilmpje" van maandag, waarvoor Fenna hem tien keer "Er was eens" liet opschrijven. En het briefje is niet zijn handschrift: hij schrijft de E altijd met een krul.',
 $t$"Er was eens een vulpen… die verdween op maandag. Na dat filmpje. Fenna liet me tien keer 'Er was eens' opschrijven, voor de beelden, zei ze. Daarna lag mijn pen er niet meer.
En dit briefje? Dat is mijn handschrift niet. Ik schrijf de E altijd met een krul, al 41 jaar. Dit is overgetrokken. Door iemand met haast."$t$, null, 'gerrit_pen'),
('s_n_bennie', 'sprookjes', 'A', 10, 'doc', 'Verklaring Bennie: Roodkapje om drie uur ''s nachts',
 'Bennie geeft toe dat hij in de werkplaats sliep. Om drie uur zag hij "Roodkapje" met een lampje op een stokje een bed op wieltjes naar het Peperkoekhuisje van Hans en Grietje duwen.',
 $t$"Ja, ja, ik sliep in de werkplaats. Ruzie thuis, gaat je niks aan.
Om een uur of drie werd ik wakker van gepiep. Wieltjes. Ik kijk door het raampje en daar loopt Roodkapje. Echt. Rode cape, capuchon op, met zo'n lampje op een stokje voor d'r gezicht. Ze duwde een bed. Met Doornroosje erop! Richting het Peperkoekhuisje van Hans en Grietje.
Ik dacht: ik droom. Ik ben weer gaan slapen. Dertig jaar kabouters schilderen doet wat met een mens."$t$, null, 'bennie_nacht'),
('s_n_ingrid', 'sprookjes', 'A', 11, 'doc', 'Verklaring Ingrid: de sleutel van het Peperkoekhuisje',
 'Ingrid geeft toe dat ze Fenna onder druk zette om het bos viraal te maken. Maandag vroeg Fenna haar de reservesleutel van het Peperkoekhuisje, "voor een fotoshoot".',
 $t$"Ja, ik heb die mail gestuurd. Ik wilde haar een kans geven! Viraal gaan, dat bedoelde ik als: leuke filmpjes. Niet… dit.
Nu ik erover nadenk: maandag vroeg Fenna me de reservesleutel van het Peperkoekhuisje. Voor een fotoshoot, zei ze. Die heeft ze nog steeds."$t$, null, 'ingrid_mail'),
('s_n_fenna', 'sprookjes', 'B', 11, 'doc', 'Verklaring Fenna: het insider-account',
 'Fenna geeft toe dat zij het anonieme account @sprookjesbos.insider beheert en het bericht van 12:00 heeft ingepland. Volgens haar "speelt ze alleen in op het mysterie". Met de verdwijning zelf zegt ze niets te maken te hebben.',
 $t$"Oké, oké, dat account is van mij! Maar dat is gewoon storytelling. Er gebeurt iets mysterieus, en ik speel erop in. Dat heet content, dat leer je in je eerste week marketing.
Doornroosje meenemen? Ik? Ik krijg al buikpijn als ik een kabouter zie."$t$, null, 'fenna_account'),
('s_n_final', 'sprookjes', 'AB', 20, 'doc', 'Bekentenis Fenna: #WaarIsDoornroosje',
 'Fenna bekent. Om een vast contract te krijgen bedacht ze een nep-mysterie voor een virale campagne. Ze leende Gerrits pen, trok zijn handschrift over, haalde om 02:40 de Roodkapje-cape en reed Doornroosje, het mandje en het spinnewiel naar het Peperkoekhuisje. Om 15:00 wilde ze ze live "terugvinden".',
 $t$"Het moest viraal. Ingrid zei het zelf! #WaarIsDoornroosje, om twaalf uur een raadsel, om drie uur live de grote ontknoping: ik die het sprookje terugvindt. Iedereen blij, ik een contract.
Ik heb Gerrits pen geleend, sorry Gerrit, en zijn 'Er was eens' overgetrokken. Om 02:40 haalde ik de Roodkapje-cape, want dat is gewoon beter beeld. Doornroosje lag toch al op een bed met wieltjes voor onderhoud. Alles staat veilig in het Peperkoekhuisje van Hans en Grietje. Niks kapot. Echt niet. Ik heb er zelfs een dekentje over gelegd."$t$, 'peperkoek', 'fenna_final')
on conflict (key) do update set case_id = excluded.case_id, owner = excluded.owner, sort = excluded.sort, kind = excluded.kind, title = excluded.title,
  summary = excluded.summary, body = excluded.body, media = excluded.media, unlocked_by = excluded.unlocked_by;

insert into public.dt_triggers (key, case_id, suspect, evidence, requires, feed_title, feed_body) values
('gerrit_pen', 'sprookjes', 'gerrit', array['s_briefje', 's_roddels'], null, 'Doorbraak bij verteller Gerrit',
 'De paarse vulpen van Gerrit verdween maandag, na een "afscheidsfilmpje". Het briefje is niet zijn handschrift: iemand heeft het overgetrokken.'),
('bennie_nacht', 'sprookjes', 'bennie', array['s_passen', 's_roddels'], null, 'Doorbraak bij hovenier Bennie',
 'Bennie sliep in de werkplaats en zag om drie uur "Roodkapje" met een lampje op een stokje een bed met Doornroosje naar het Peperkoekhuisje duwen.'),
('ingrid_mail', 'sprookjes', 'ingrid', array['s_mail'], null, 'Doorbraak bij manager Ingrid',
 'Ingrid zette druk op de stagiaire om het bos viraal te maken. Maandag vroeg die haar de reservesleutel van het Peperkoekhuisje.'),
('fenna_account', 'sprookjes', 'fenna', array['s_planner'], null, 'Doorbraak bij stagiaire Fenna',
 'Fenna beheert het anonieme account @sprookjesbos.insider en heeft het bericht van 12:00 ingepland. Ze zegt dat ze alleen op het mysterie inspeelt.'),
('fenna_final', 'sprookjes', 'fenna', array['s_kostuum', 's_rooster', 's_n_bennie', 's_n_gerrit', 's_n_ingrid', 's_briefje'], 'fenna_account', 'Grote doorbraak: het sprookje is gevonden',
 'De dader bekent: het was een nep-mysterie. Doornroosje, het mandje en het spinnewiel staan veilig in het Peperkoekhuisje van Hans en Grietje.')
on conflict (key) do update set case_id = excluded.case_id, suspect = excluded.suspect, evidence = excluded.evidence, requires = excluded.requires,
  feed_title = excluded.feed_title, feed_body = excluded.feed_body;
