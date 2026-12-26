-- =====================================================================
--  !!! SPOILERS — NIET LEZEN ALS JE DEZE ZAAK NOG WILT SPELEN !!!
--  Detective — case 6: "Paniek in Duckstad" (comic case). Run after detective_cases.sql. Safe to run again.
--  Fan-made, fictional story: all colours have vanished from Duckstad and every comic is black and white.
-- =====================================================================
insert into public.dt_cases (id, title, suspects, solution, tips, solved_body, intro_feed) values
('duckstad', 'Paniek in Duckstad', array['jongens', 'magica', 'guus', 'dagobert', 'donald'],
 '{"k1":"donald","k2":"zuiger","k3":"kofferbak"}',
 $j$[{"frac":0.3,"unless":["jongens_nacht","magica_spreuk"],"text":"Wie was er vannacht bij de Kleurentoren? Kijk naar de camerabeelden van de Analist, en naar de maanstand: niet elke toverspreuk werkt elke nacht."},
     {"frac":0.55,"unless":["guus_kluis","dagobert_camera"],"text":"Waarom is er maar één eend nog in kleur? En wie verdient er nu al geld aan een stad zonder kleur? Kijk naar de bank en naar de advertenties van vanochtend."},
     {"frac":0.75,"unless":["donald_final"],"text":"Een slurf in de toren, een stroompiek om 03:00 en een handleiding die waarschuwt voor stand MAX. Laat dat eens zien aan degene die vannacht dienst had."}]$j$,
 'De kleuren zijn terug in Duckstad! De stofzuigerzak is netjes geleegd in de kleurentank, en de strips zijn weer kleurrijk. Wie het moest betalen? Dat raad je nooit.',
 'Het onderzoek in Duckstad is begonnen. Alles is zwart-wit. De Analist en de Ondervrager hebben elk hun eigen dossier: deel wat je weet.')
on conflict (id) do update set title = excluded.title, suspects = excluded.suspects, solution = excluded.solution, tips = excluded.tips,
  solved_body = excluded.solved_body, intro_feed = excluded.intro_feed;

insert into public.dt_evidence (key, case_id, owner, sort, kind, title, summary, body, media, unlocked_by) values
-- Analist
('ds_camera', 'duckstad', 'A', 1, 'video', 'Bewakingscamera Kleurentoren, 02:10 – 03:04',
 'De camera in de Kleurentoren filmde om 02:10 drie stevige figuren met een grote pot. Om 03:00 kronkelt er een lange "slurf" door de kleurenzaal, en om 03:04 wordt het beeld helemaal grijs.',
 $t$Kleurentoren Duckstad · camera zaal 1 (kleurleidingen)
02:10 drie stevige figuren klimmen door het raam; ze tillen een pot met het etiket "GOUD"
02:24 de drie figuren rennen weg, met de pot; één roept iets ("…spook…?")
03:00 een lange, dikke slang (een "slurf"?) kronkelt de zaal in en zuigt zich vast aan de hoofdleiding
03:01 – 03:04 de kleuren in de leidingen worden grijs, één voor één
03:04 het hele beeld is zwart-wit$t$, 'cctv6', null),
('ds_stroom', 'duckstad', 'A', 2, 'log', 'Stroommeter Kleurentoren',
 'Om 03:00 sprong de stroom omhoog: op het stopcontact van de nachtwakerspost werd een groot apparaat op volle kracht aangezet. Om 03:04 waren alle kleurleidingen leeg.',
 $t$STROOMMETER · Kleurentoren · nacht
02:58 stopcontact "NACHTWAKERSPOST": apparaat aangesloten (2.400 watt)
03:00:12 vermogen naar MAXIMAAL (stroompiek)
03:00 – 03:04 druk in kleurleiding ROOD, GEEL, BLAUW daalt naar 0
03:04 alle kleurleidingen leeg
03:06 apparaat uitgezet
Opmerking technicus: "Dit lijkt op een heel, heel grote stofzuiger."$t$, null, null),
('ds_maan', 'duckstad', 'A', 3, 'photo', 'Spreukenboek en maanstand',
 'Een bladzijde uit het spreukenboek van Zwarte Magica: de "Grote Grijsspreuk" werkt alleen bij volle maan. Volgens de sterrenwacht was het vannacht nieuwe maan: er was helemaal geen maan te zien.',
 $t$Uit het spreukenboek (in beslag genomen):
"DE GROTE GRIJSSPREUK — maakt een hele stad grijs.
Werkt ALLEEN bij VOLLE MAAN. Bij nieuwe maan: verandert alleen je eigen hoed in een bloempot."

Sterrenwacht Duckstad: "Vannacht was het nieuwe maan. Er was geen maan te zien."
Op de bladzijde zit een kleine afdruk van… een bloempot.$t$, 'spreuk', null),
('ds_kluis', 'duckstad', 'A', 4, 'log', 'Bank van Duckstad: "Nacht in de Kluis"',
 'De bank hield een prijsvraag: wie wint, mag een nacht in de luchtdichte kluis slapen. Winnaar: Guus Geluk. Hij zat er van 22:00 tot 06:00, achter een deur van een halve meter staal.',
 $t$BANK VAN DUCKSTAD · actie "Een Nacht in de Kluis"
Winnaar (getrokken uit 48.000 lootjes): G. Geluk
In de kluis: 22:00 · uit de kluis: 06:00
Kluis: luchtdicht, 50 cm staal, "niets komt erin, niets komt eruit"
Opmerking bewaker: "Meneer Geluk kwam er om 06:00 fluitend uit. Hij was de enige die nog in kleur was."$t$, null, null),
('ds_advertentie', 'duckstad', 'A', 5, 'photo', 'Advertentie van vanochtend 05:12',
 'Om 05:12 drukte de drukkerij van Dagobert Duck al een advertentie: "Nieuw! Dagoberts Kleurpotjes, 10 cent per kleur." Op de drukorder staat dat de advertentie om 04:40 werd besteld.',
 $t$Advertentie, Duckstad Courant (extra editie, zwart-wit):
"NIEUW! DAGOBERTS KLEURPOTJES!
Geen kleur meer? Geen nood! Rood, geel of blauw: slechts 10 cent per potje.
Op = op. Geen geld terug."

Drukorder: besteld om 04:40 door "D. Duck (de rijke)" · gedrukt 05:12 · oplage 1.000.000$t$, 'potjes', null),
-- Ondervrager
('ds_rooster', 'duckstad', 'B', 1, 'doc', 'Rooster Kleurentoren',
 'De Kleurentoren is van Dagobert Duck. Sinds maandag heeft Donald Duck daar de nachtdienst als nachtwaker, voor 30 cent per uur.',
 $t$KLEURENTOREN DUCKSTAD · eigenaar: Dagobert Duck
Nachtwaker (sinds maandag): Donald Duck · loon: 30 cent per uur ("plus de eer")
Taken: rondes lopen, deuren dicht, "NIETS aanraken"
Opmerking in het rooster, handgeschreven door Dagobert: "En niet in slaap vallen. En geen koffie op kosten van de zaak."$t$, null, null),
('ds_krant', 'duckstad', 'B', 2, 'doc', 'Duckstad Courant: "Paniek in Duckstad!"',
 'De krant van vanochtend is zwart-wit. Zwarte Magica roept dat zij het gedaan heeft. Guus Geluk zegt dat hij "gewoon geluk heeft". Dagobert Duck wil niets kwijt.',
 $t$DUCKSTAD COURANT · extra editie (in zwart-wit, sorry)
"PANIEK IN DUCKSTAD! ALLE KLEUREN WEG!"
Zwarte Magica: "Hahaha! IK was het! Vrees mij, Duckstad!"
Guus Geluk: "Ik? Ik ben nog in kleur, ja. Gewoon geluk. Zoals altijd."
Dagobert Duck: "Geen commentaar. Wel interesse in kleurpotjes?"
Donald Duck kon niet worden bereikt. Hij lag volgens de buren "nog te slapen na een zware nacht".$t$, null, null),
('ds_tip', 'duckstad', 'B', 3, 'doc', 'Tip van een buurman',
 'Een buurman van de Zware Jongens zag drie mannen om 03:30 thuiskomen met een pot goudverf. Ze maakten ruzie over een "olifantenspook" dat ze in de toren hadden gezien.',
 $t$Tip (telefonisch, anoniem):
"Om half vier kwamen die drie van hiernaast thuis. Met een pot GOUDVERF. Ze dachten dat het echt goud was, haha.
Ze maakten ruzie. De ene zei: 'Het was een olifantenspook!' De ander: 'Nee, een slang met heimwee!' De derde: 'Het was een stofzuiger, sukkels.' Die werd uitgelachen."$t$, null, null),
('ds_handleiding', 'duckstad', 'B', 4, 'doc', 'Handleiding Zuigmeester 3000',
 'In de nachtwakerspost lag de handleiding van de Zuigmeester 3000, een enorme stofzuiger. Op stand MAX zuigt hij "alles op, zelfs kleuren". De waarschuwing: nooit gebruiken bij een kleurleiding.',
 $t$ZUIGMEESTER 3000 · handleiding (pagina 1 van 212)
Stand LAAG: kruimels · Stand MIDDEN: zand · Stand MAX: ALLES. Ook kleuren.
⚠️ NOOIT op stand MAX gebruiken in de buurt van een kleurleiding.
⚠️ Volle zak? Niet weggooien! Legen in de kleurentank.
Op de handleiding: een koffievlek en een vingerafdruk van een eendenveer.$t$, null, null),
-- unlocked by breakthroughs
('ds_n_jongens', 'duckstad', 'B', 10, 'doc', 'Verklaring Zware Jongens: het olifantenspook',
 'De Zware Jongens geven toe dat ze om 02:10 in de Kleurentoren waren om "goud" te stelen (het was goudverf). Rond 03:00 zagen ze een "olifantenspook" met een slurf, en een eend in een matrozenpakje die "Wak!" riep.',
 $t$"Oké oké, we waren daar. Voor het goud! Bleek verf te zijn. Maar wíj hebben de kleuren niet gepakt, eerlijk!
Om drie uur zagen we een SPOOK. Met een slurf! Een olifantenspook. Of een slang met heimwee. En er stond een eend naast, in een matrozenpakje, die riep 'Wak! Waarom gaat dit ding niet uit?!'
Wij zijn hard weggerend. Wij zijn bang voor spoken. En voor eenden die schreeuwen."$t$, null, 'jongens_nacht'),
('ds_n_magica', 'duckstad', 'A', 10, 'doc', 'Verklaring Zwarte Magica: alleen maar reclame',
 'Zwarte Magica geeft toe dat ze het niet was: haar Grijsspreuk werkt alleen bij volle maan, en het was nieuwe maan. Haar hoed is nu een bloempot. Ze riep in de krant dat zij het was "voor haar reputatie".',
 $t$"Bah! Goed dan. Ik heb het geprobeerd, ja. Om middernacht. Maar het was nieuwe maan, en nu is mijn hoed een BLOEMPOT.
Toen alles vanochtend toch grijs was, dacht ik: mooi, dan zeg ik dat ik het was. Goed voor mijn reputatie. Een heks moet gevreesd worden!
Maar wie het écht gedaan heeft? Iemand die veel onhandiger is dan ik. Dat voel ik in mijn veren."$t$, null, 'magica_spreuk'),
('ds_n_guus', 'duckstad', 'A', 11, 'doc', 'Verklaring Guus Geluk: de glinsterende zak',
 'Guus Geluk geeft toe dat hij in kleur bleef omdat hij in de luchtdichte kluis sliep. Toen hij om 06:00 naar huis liep, zag hij de auto van Donald voor zijn huis staan, met een enorme, glinsterende zak in de kofferbak, in alle kleuren van de regenboog.',
 $t$"Gewoon geluk, natuurlijk. Ik won een nacht in de kluis. Daar kwam niks in, dus ook geen grijs.
Om zes uur liep ik naar huis. En wat staat er voor het huis van mijn neef Donald? Zijn auto. Met de kofferbak half open. En daarin een REUZENZAK die glinsterde in alle kleuren van de regenboog.
Ik heb niks gezegd. Ik ben de enige in kleur! Weet je hoe goed ik eruitzie in een zwart-witte stad?"$t$, null, 'guus_kluis'),
('ds_n_dagobert', 'duckstad', 'B', 11, 'doc', 'Verklaring Dagobert Duck: de camerabeelden',
 'Dagobert geeft toe dat hij om 04:30 de camerabeelden van zijn Kleurentoren bekeek. Hij zag dat zijn nachtwaker iets stoms had gedaan, maar zei niets en bestelde meteen een miljoen kleurpotjes om aan te verkopen.',
 $t$"Mijn toren, mijn camera's, mijn beelden. Om half vijf heb ik ze bekeken. Ik zag mijn nachtwaker iets ontzettend stoms doen. Met een stofzuiger.
Moest ik dan de politie bellen? Dat kost geld! Nee, ik dacht: een stad zonder kleur is een stad die kleur wil KOPEN. Dus ik heb een miljoen potjes besteld. Tien cent per stuk.
En ik heb zijn loon ingehouden. Dertig cent per uur is ook geld."$t$, null, 'dagobert_camera'),
('ds_n_final', 'duckstad', 'AB', 20, 'doc', 'Bekentenis Donald Duck: de Zuigmeester 3000',
 'Donald begrijpt het eindelijk. Hij morste koffie in de kleurenzaal en wilde het opruimen met de Zuigmeester 3000. Hij zette hem op MAX en zoog per ongeluk alle kleuren van Duckstad op. De volle zak legde hij in zijn kofferbak, "om weg te gooien".',
 $t$"Wak! WAK! Dus DAT was het?!
Ik had koffie gemorst in de kleurenzaal. Gewoon een klein beetje. Dus ik pakte die grote stofzuiger. Hij deed niks op LAAG, dus ik zette hem op MAX. En toen… ging alles zo grijs. Ik dacht dat ik moe was!
De zak zat vol, dus die heb ik in mijn kofferbak gelegd, om morgen weg te gooien. Hij glinsterde wel een beetje, ja.
Waarom overkomt mij dit nou altijd?!"

Politierapport: in de kofferbak van de auto van Donald Duck een volle stofzuigerzak aangetroffen, met daarin alle kleuren van Duckstad. Zak geleegd in de kleurentank om 11:02. Duckstad is weer in kleur.$t$, 'kofferbak', 'donald_final')
on conflict (key) do update set case_id = excluded.case_id, owner = excluded.owner, sort = excluded.sort, kind = excluded.kind, title = excluded.title,
  summary = excluded.summary, body = excluded.body, media = excluded.media, unlocked_by = excluded.unlocked_by;

insert into public.dt_triggers (key, case_id, suspect, evidence, requires, feed_title, feed_body) values
('jongens_nacht', 'duckstad', 'jongens', array['ds_camera', 'ds_tip'], null, 'Doorbraak bij de Zware Jongens',
 'Ze waren in de Kleurentoren, maar voor de goudverf. Om 03:00 zagen ze een "olifantenspook" met een slurf, en een eend in een matrozenpakje.'),
('magica_spreuk', 'duckstad', 'magica', array['ds_maan'], null, 'Doorbraak bij Zwarte Magica',
 'Haar Grijsspreuk mislukte: het was nieuwe maan. Ze zei alleen dat zij het was, voor haar reputatie.'),
('guus_kluis', 'duckstad', 'guus', array['ds_kluis'], null, 'Doorbraak bij Guus Geluk',
 'Guus bleef in kleur omdat hij in de bankkluis sliep. Om 06:00 zag hij een glinsterende regenboogzak in een kofferbak.'),
('dagobert_camera', 'duckstad', 'dagobert', array['ds_advertentie'], null, 'Doorbraak bij Dagobert Duck',
 'Dagobert zag om 04:30 op de camerabeelden wat er gebeurde, maar zweeg en bestelde een miljoen kleurpotjes om te verkopen.'),
('donald_final', 'duckstad', 'donald', array['ds_stroom', 'ds_handleiding', 'ds_n_guus', 'ds_n_jongens', 'ds_n_dagobert'], 'guus_kluis', 'Grote doorbraak: de kleuren zijn gevonden',
 'De Zuigmeester 3000 op stand MAX: per ongeluk zoog de nachtwaker alle kleuren op. De volle zak lag in zijn kofferbak.')
on conflict (key) do update set case_id = excluded.case_id, suspect = excluded.suspect, evidence = excluded.evidence, requires = excluded.requires,
  feed_title = excluded.feed_title, feed_body = excluded.feed_body;
