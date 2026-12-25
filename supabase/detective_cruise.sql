-- =====================================================================
--  Detective — case 3: "De Blauwe Ster van de Nordlicht" (a funny one). Run after detective_cases.sql.
--  Safe to run again. Fictional story aboard the cruise ship MS Nordlicht, Amsterdam → Bergen,
--  kapiteinsdiner zaterdag 19 december 2026.
--  Solution: k1 "weduwe" (Constance van Lier with electrician Joris), k2 "fraude", k3 "wasserij".
-- =====================================================================
insert into public.dt_cases (id, title, suspects, solution, tips, solved_body, intro_feed) values
('cruise', 'De Blauwe Ster van de Nordlicht', array['constance', 'joris', 'mario', 'felicia'],
 '{"k1":"weduwe","k2":"fraude","k3":"wasserij"}',
 $j$[{"frac":0.3,"unless":["joris_stroom","felicia_antwerpen"],"text":"Een stroomstoring die precies twee minuten duurt, precies tijdens het hoogtepunt van het diner? Op zee is niets toeval. De Analist heeft het stroomlog van de machinekamer."},
     {"frac":0.55,"unless":["constance_nep","mario_donker"],"text":"Wat als er helemaal niets van waarde is gestolen? Bekijk de foto van de scheepsfotograaf eens heel goed, tot op de sluiting van het collier."},
     {"frac":0.75,"unless":["constance_final"],"text":"Iemand ging tijdens de chaos naar het achterdek, en iemand ging naar beneden en kwam nooit meer naar buiten. Vergelijk het deurlog met de hutnummers van de Ondervrager."}]$j$,
 'Mevrouw Van Lier is aangehouden voor verzekeringsfraude, elektricien Joris voor medeplichtigheid. Assistent Mila is veilig uit de wasserij gehaald. Pompidou is ongedeerd.',
 'Het onderzoek aan boord van de MS Nordlicht is begonnen. Over zes uur leggen we aan in Bergen. De Analist en de Ondervrager hebben elk hun eigen dossier: deel wat je weet.')
on conflict (id) do update set title = excluded.title, suspects = excluded.suspects, solution = excluded.solution, tips = excluded.tips,
  solved_body = excluded.solved_body, intro_feed = excluded.intro_feed;

insert into public.dt_evidence (key, case_id, owner, sort, kind, title, summary, body, media, unlocked_by) values
-- Analist
('c_stroom', 'cruise', 'A', 1, 'log', 'Stroomlog machinekamer',
 'De "storing" in het restaurant was geen storing: om 21:40:00 werd groep C handmatig uitgeschakeld met de technische pas van elektricien Joris Smit, en om 21:42:10 weer aangezet.',
 $t$MS NORDLICHT · ENERGIEBEHEER · za 19-12-2026
21:39:55 | groep C (restaurant Aurora)  | belasting normaal
21:40:00 | groep C UIT | HANDMATIG | technische pas T-04 (J. Smit)
21:40:01 | noodverlichting restaurant AAN
21:42:10 | groep C AAN | HANDMATIG | technische pas T-04 (J. Smit)
Geen storing, geen overbelasting, geen kortsluiting gemeten.$t$, null, null),
('c_deuren', 'cruise', 'A', 2, 'log', 'Deurlog hutkaarten',
 'Tijdens en na de stroomuitval: hutkaart 8001 opende om 21:43 de deur naar het achterdek op dek 8. Hutkaart 7012 opende om 21:44 de deur van de wasserij op dek 2, en is daarna nergens meer gebruikt.',
 $t$TOEGANGSSYSTEEM · deuren met kaartlezer · za 19-12-2026
21:38 | restaurant Aurora (dek 5)   | hutkaart 5110
21:43 | achterdek, buitendeur (dek 8) | hutkaart 8001
21:44 | wasserij, personeelsdeur (dek 2) | hutkaart 7012
21:46 | achterdek, buitendeur (dek 8) | hutkaart 8001 (terug naar binnen)
21:51 | showlounge Stella (dek 6)   | hutkaart 6033
Hutkaart 7012: na 21:44 geen enkele registratie meer.
Hutkaarten worden aan gasten gekoppeld in de passagierslijst (receptie).$t$, null, null),
('c_achterdek', 'cruise', 'A', 3, 'video', 'Camerabeelden achterdek 21:43',
 'Bewakingsbeelden van het achterdek: om 21:43 loopt een dame in een lange avondjurk, met een poedel onder de arm, naar de reling en gooit iets glinsterends overboord.',
 $t$Camera 8-A (achterdek) · 21:43:12 – 21:45:40: een dame in een lange avondjurk met een kleine witte poedel onder de arm loopt naar de reling, kijkt om zich heen en gooit een klein glinsterend voorwerp in zee. De poedel blaft. Ze loopt terug naar binnen. Gezicht onscherp door de zeewind en een enorme bontkraag.$t$, 'cctv3', null),
('c_foto', 'cruise', 'A', 4, 'photo', 'Foto scheepsfotograaf 20:58',
 'Een haarscherpe foto van mevrouw Van Lier tijdens het diner, om 20:58. Ingezoomd op de sluiting van het collier staat er "925" in: zilver. De echte Blauwe Ster heeft een sluiting van platina.',
 $t$Scheepsfotograaf, foto #2114, 20:58, tafel 1 (kapiteinstafel).
Uitvergroting sluiting: ingeslagen keurmerk "925" (sterling zilver).
Certificaat Blauwe Ster van Noorwegen (1911): sluiting platina, keurmerk "PT950".
De "saffier" vangt het flitslicht te gelijkmatig, wat bij glas vaker voorkomt dan bij een echte steen.$t$, 'collier', null),
('c_wifi', 'cruise', 'A', 5, 'log', 'Wifi-log hut 8001',
 'Het wifi-log van de suite van mevrouw Van Lier: op de dag van het diner zocht iemand op "hoe snel keert verzekering uit diefstal op zee" en "stroom uitzetten schip hoe lang duurt".',
 $t$WIFI-LOG MS NORDLICHT · suite 8001 · za 19-12-2026 (zoekopdrachten, uittreksel)
09:12 | "poedel zeeziek wat doen"
11:47 | "hoe snel keert verzekering uit diefstal op zee"
11:52 | "stroom uitzetten schip hoe lang duurt het voordat iemand het merkt"
14:03 | "avondjurk met bontkraag waterproof"
19:30 | "fooi elektricien hoeveel is normaal"$t$, null, null),
-- Ondervrager
('c_verklaring', 'cruise', 'B', 1, 'doc', 'Verklaring van mevrouw Constance van Lier',
 'Mevrouw Van Lier verklaart dramatisch dat haar collier tijdens de stroomuitval van haar hals is gerukt, en dat haar assistent Mila de dief moet zijn: "Waarom zou ze anders verdwenen zijn?"',
 $t$Verklaring C. van Lier (68), suite 8001, afgenomen om 22:05 (na twee glazen champagne "tegen de schrik"):
"In het donker voelde ik een hand aan mijn hals, en weg was hij! De Blauwe Ster! Al honderd jaar in de familie! En Mila, die ondankbare meid, is spoorloos. Ik heb haar alles gegeven. Een baan. Een hut. Pompidou mocht zelfs bij haar slapen.
Ik wil dat het schip wordt doorzocht. Behalve mijn suite natuurlijk, daar ligt Pompidou te rusten."$t$, null, null),
('c_polis', 'cruise', 'B', 2, 'doc', 'Verzekeringspolis van de Blauwe Ster',
 'Het collier is verzekerd voor € 6 miljoen. Twee maanden geleden verhoogde mevrouw Van Lier de dekking, met een speciale clausule: bij diefstal op zee wordt binnen 30 dagen uitgekeerd.',
 $t$POLIS NR. 2214-LIER · Kostbaarheden
Object: collier "De Blauwe Ster van Noorwegen" · verzekerd bedrag: € 6.000.000
Wijziging 14 oktober 2026 (op verzoek verzekerde): dekking verhoogd van € 2,5 mln naar € 6 mln
Bijzondere clausule toegevoegd: "diefstal tijdens reis op zee: uitkering binnen 30 dagen, geen taxatie vooraf vereist"
Laatste taxatie door de verzekeraar: 2019$t$, null, null),
('c_roddels', 'cruise', 'B', 3, 'doc', 'Roddels van bemanning en passagiers',
 'De bemanning en de passagiers hoorden van alles: Felicia had ruzie met haar moeder over geld, de goochelaar treedt om 22:30 op met "De Verdwijnende Diamant", en Joris pochte aan de bar over "vijfhonderd euro voor twee minuten werk". Mila slaapt in hut 7012.',
 $t$Barman: "Joris zat om acht uur aan de bar. Hij zei: 'Vanavond verdien ik vijfhonderd euro voor twee minuten werk.' Ik dacht dat hij een grapje maakte."
Steward dek 7: "Mila, de assistent, slaapt in hut 7012, naast de suite van mevrouw. Gisteren hoorde ik haar huilen."
Passagier tafel 3: "De dochter, Felicia, riep bij het voorgerecht: 'Je verkoopt alles, mama, er blijft niks over!' Ze filmde het natuurlijk."
Programmaboekje: 22:30 showlounge Stella, Il Magnifico presenteert "De Verdwijnende Diamant".$t$, null, null),
('c_vlog', 'cruise', 'B', 4, 'chat', 'Vlog van Felicia (@felicia.on.deck)',
 'Felicia vlogde het hele diner. In de ondertitels: om 21:39 kijkt haar moeder op haar horloge en zegt "nu, Joris". Il Magnifico zit aan het tafeltje ernaast.',
 $t$Felicia (21:31): OMG kapiteinsdiner vibes 🛳️✨ #nordlicht #blauwester
Felicia (21:36): mama draagt DE ketting. zie je hem glimmen? #familiegoud
Felicia (21:37): en naast ons zit een échte goochelaar lol 🎩 #ilmagnifico
Felicia (21:39): [ondertitel] mama kijkt op haar horloge en fluistert: "nu, Joris"
Felicia (21:40): WAAAT het licht is uit 😱 #blackout
Felicia (21:42): mama gilt. ketting weg. iemand moet de politie bellen?? op zee?? #crimeTime$t$, null, null),
-- unlocked by breakthroughs
('c_n_joris', 'cruise', 'B', 10, 'doc', 'Verklaring Joris: de verjaardagsverrassing',
 'Joris geeft toe dat hij om 21:40 de stroom uitzette, op verzoek van mevrouw Van Lier. Ze zei dat het voor "een verjaardagsverrassing" was en betaalde hem € 500.',
 $t$"Ja, da was ik. Mevrouw Van Lier kwam vanmiddag naar me toe: of ik om 21:40 precies twee minuten het licht in het restaurant uit kon doen. Voor een verjaardagsverrassing, zei ze. Vijfhonderd euro, contant, in een envelopje dat naar parfum rook.
Ik dacht: taart met kaarsjes. Nou, er kwam geen taart, hè."$t$, null, 'joris_stroom'),
('c_n_felicia', 'cruise', 'A', 10, 'doc', 'Verklaring Felicia: de reis naar Antwerpen',
 'Felicia vertelt dat haar moeder drie jaar geleden met het collier naar Antwerpen ging "om het te laten schoonmaken", en sindsdien nooit meer geldzorgen leek te hebben. Ze wist niets van de verhoogde verzekering.',
 $t$"Zes miljoen?! Ze heeft hem twee maanden geleden hoger verzekerd? Oké, dit gaat viral.
Wacht. Drie jaar geleden ging mama met de ketting naar Antwerpen, 'om hem te laten schoonmaken'. Daarna had ze ineens weer geld voor alles. En de ketting… die glimt sindsdien anders. Ik dacht dat het een filter was."$t$, null, 'felicia_antwerpen'),
('c_n_mario', 'cruise', 'A', 11, 'doc', 'Verklaring Il Magnifico: wat hij in het donker zag',
 'De goochelaar zag in het donker dat mevrouw Van Lier zélf haar collier afdeed en in haar tasje stopte. Daarna liep ze met de poedel naar de trap richting het achterdek.',
 $t$"Een goochelaar ziet in het donker wat anderen in het licht missen. Toen het licht uitging, keek ik niet naar het plafond, zoals de rest. Ik keek naar de handen. Altijd de handen.
De dame deed haar eigen ketting af. Rustig, zonder te trillen. Ze liet hem in haar tasje glijden. Een fraaie truc, vakkundig gedaan. Daarna nam ze de poedel onder de arm en liep naar de trap, naar boven. Het achterdek, vermoed ik."$t$, null, 'mario_donker'),
('c_n_constance', 'cruise', 'B', 11, 'doc', 'Verklaring Constance: "een reiskopie"',
 'Mevrouw Van Lier geeft toe dat het collier aan boord een kopie was, "een reiskopie, dat doet iedereen". Ze houdt vol dat de echte veilig thuis in de kluis ligt en dat iemand de kopie heeft gestolen.',
 $t$"Natuurlijk was dit een kopie! Een reiskopie! Denkt u nu echt dat ik het origineel meeneem op een schip vol vreemden? Dat doet niemand van stand.
De echte ligt veilig thuis in de kluis. En toch is mijn kopie gestolen. Diefstal is diefstal, rechercheur."$t$, null, 'constance_nep'),
('c_n_final', 'cruise', 'AB', 20, 'doc', 'Bekentenis Constance: de verzekeringsfraude',
 'Mevrouw Van Lier bekent. Ze verkocht de echte Blauwe Ster drie jaar geleden in Antwerpen en droeg sindsdien een replica. Ze verhoogde de verzekering, liet Joris de stroom uitzetten en gooide de nep-ketting overboord. Assistent Mila had het ontdekt; Constance wilde haar als dief laten opdraaien. Mila is in paniek gevlucht.',
 $t$"Goed! GOED! Ik ben blut, tevreden? De echte heb ik drie jaar geleden verkocht in Antwerpen. Sindsdien draag ik die namaak. Zes miljoen van de verzekering, dan was ik er weer bovenop.
Joris deed het licht uit, ik deed de ketting af en gooide hem van het achterdek. Pompidou vond het prachtig.
Mila had het door. Ze zag het keurmerk toen ze de ketting poetste. Ik zei dat iedereen haar de dief zou vinden als ze haar mond opendeed. Toen is ze weggerend. Waarheen? Geen idee. Ze kan niet ver zijn, we zitten op een schip."$t$, 'wasserij', 'constance_final')
on conflict (key) do update set case_id = excluded.case_id, owner = excluded.owner, sort = excluded.sort, kind = excluded.kind, title = excluded.title,
  summary = excluded.summary, body = excluded.body, media = excluded.media, unlocked_by = excluded.unlocked_by;

insert into public.dt_triggers (key, case_id, suspect, evidence, requires, feed_title, feed_body) values
('joris_stroom', 'cruise', 'joris', array['c_stroom', 'c_roddels'], null, 'Doorbraak bij elektricien Joris',
 'Joris zette om 21:40 zelf de stroom uit, voor € 500 van mevrouw Van Lier. Voor "een verjaardagsverrassing", zei ze. Er kwam geen taart.'),
('felicia_antwerpen', 'cruise', 'felicia', array['c_polis', 'c_foto'], null, 'Doorbraak bij Felicia van Lier',
 'Felicia vertelt dat haar moeder drie jaar geleden met de ketting naar Antwerpen ging en daarna ineens weer geld had.'),
('mario_donker', 'cruise', 'mario', array['c_vlog', 'c_achterdek'], null, 'Doorbraak bij Il Magnifico',
 'De goochelaar zag in het donker hoe mevrouw Van Lier haar eigen collier afdeed en in haar tasje stopte, en daarna naar het achterdek liep.'),
('constance_nep', 'cruise', 'constance', array['c_foto'], null, 'Doorbraak bij Constance van Lier',
 'Het collier aan boord was nep. Mevrouw Van Lier noemt het "een reiskopie" en zegt dat de echte thuis in de kluis ligt.'),
('constance_final', 'cruise', 'constance', array['c_achterdek', 'c_n_joris', 'c_n_felicia', 'c_n_mario', 'c_wifi'], 'constance_nep', 'Grote doorbraak: de diva bekent',
 'Er is nooit iets gestolen. Mevrouw Van Lier verkocht de echte Blauwe Ster jaren geleden, gooide de nep-ketting overboord en wilde de verzekering oplichten. Assistent Mila wist het en is gevlucht.')
on conflict (key) do update set case_id = excluded.case_id, suspect = excluded.suspect, evidence = excluded.evidence, requires = excluded.requires,
  feed_title = excluded.feed_title, feed_body = excluded.feed_body;
