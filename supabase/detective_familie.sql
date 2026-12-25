-- =====================================================================
--  Detective — case 5: "Waar is oma Nelleke?" (family case, funny). Run after detective_cases.sql.
--  Safe to run again. Fictional story with the family as characters: Nelleke is kidnapped in Spain during a camper trip.
-- =====================================================================
insert into public.dt_cases (id, title, suspects, solution, tips, solved_body, intro_feed) values
('familie', 'Waar is oma Nelleke?', array['olof', 'lennart', 'christie', 'martine'],
 '{"k1":"netwerk","k2":"schuld","k3":"finca"}',
 $j$[{"frac":0.3,"unless":["martine_club","lennart_sergio"],"text":"De eerste brief is in opvallend Nederlands geschreven, met woorden die je niet elke dag hoort. Wie in de familie gebruikt zulke woorden voor haar werk? En lees de factuur van de aannemer eens goed."},
     {"frac":0.55,"unless":["christie_mo","olof_hasj"],"text":"Een losgeld berekend in guldens? Dan gaat het om iets van heel lang geleden. En die witte bus op de camping komt ergens vandaan: kijk wat er nog op de zijdeur zit."},
     {"frac":0.75,"unless":["olof_final"],"text":"Oma Nelleke laat zich niet zomaar het zwijgen opleggen. Lees haar opmerking in de tweede brief nog eens, en laat die aan Olof zien."}]$j$,
 'Oma Nelleke is bevrijd, en ze heeft de ontvoerders onderweg nog flink op hun Nederlands gewezen. Olof heeft beloofd zijn oude schulden voortaan gewoon te betalen.',
 'Het onderzoek naar de ontvoering van oma Nelleke is begonnen. Olof zit nog bij de camper in Spanje. De Analist en de Ondervrager hebben elk hun eigen dossier: deel wat je weet.')
on conflict (id) do update set title = excluded.title, suspects = excluded.suspects, solution = excluded.solution, tips = excluded.tips,
  solved_body = excluded.solved_body, intro_feed = excluded.intro_feed;

insert into public.dt_evidence (key, case_id, owner, sort, kind, title, summary, body, media, unlocked_by) values
-- Analist
('f_brief1', 'familie', 'A', 1, 'photo', 'De eerste brief van de ontvoerders',
 'De eerste brief is gemaakt van uitgeknipte letters uit een Spaanse krant, maar de tekst is in vlot Nederlands. Opvallende zinnen: "Kin omhoog, schouders los" en "Houd je doel schoon". Het papier heeft een watermerk van een bouwbedrijf: "…cciones V…".',
 $t$Gevonden onder de ruitenwisser van de camper, zaterdag 09:40:
"AAN DE FAMILIE VAN NELLEKE.
Wij hebben Nelleke. Blijf rustig. Kin omhoog, schouders los, en luister goed.
Wij willen 50.000 euro. Olof weet wel waarom.
Geen politie. Houd je doel schoon. Wij nemen weer contact op.
P.S. Ze is veilig. Ze heeft al drie keer gezegd dat onze koffie slap is."

Forensisch: letters uit de Spaanse krant Información. Papier met watermerk "…cciones V…" (briefpapier van een bouwbedrijf).
"Kin omhoog, schouders los" is een bekende instructie bij powerwalken. "Je doel schoon houden" is keeperstaal.$t$, 'losgeld', null),
('f_camera', 'familie', 'A', 2, 'video', 'Bewakingscamera camping, zaterdag 07:52',
 'De slagboomcamera van de camping filmde om 07:52 een witte bus. Een dame in een rode jas stapt in en wijst boos naar de bestuurder. Het kenteken is half te zien: "..-VK-..", een Nederlands kenteken. Op de zijdeur zit een half weggekrabde sticker: "…to Mo…".',
 $t$Camping Los Naranjos, Dénia · slagboomcamera · za 07:48 – 07:55
07:48 witte bestelbus (Ford Transit) rijdt binnen, kenteken deels leesbaar: ..-VK-.. (Nederlands)
07:51 bus stopt bij plek 42 (camper van Olof en Nelleke)
07:52 dame in rode jas stapt in; ze wijst nadrukkelijk naar de bestuurder (praat?)
07:55 bus rijdt weg richting de N-332, zuidwaarts
Op de zijdeur: resten van een sticker, "…to Mo…"$t$, 'cctv5', null),
('f_bedrag', 'familie', 'A', 3, 'log', 'Analyse van het losgeldbedrag',
 'Een financieel rechercheur rekende het losgeld na: 50.000 euro is ongeveer 35.000 gulden uit 1989, met 3% rente per jaar. Het gaat dus waarschijnlijk om een oude schuld uit de tijd van de gulden.',
 $t$FINANCIËLE RECHERCHE · notitie
Losgeld: € 50.000
Terugrekenen: 35.000 gulden = € 15.882
€ 15.882 met 3% rente per jaar, van 1989 tot nu ≈ € 48.800 → afgerond € 50.000
Conclusie: het bedrag past bij een schuld van 35.000 gulden uit 1989.
Vraag: wie in de familie had in 1989 met zulke bedragen te maken?$t$, null, null),
('f_brief2', 'familie', 'A', 4, 'photo', 'De tweede brief, met een opmerking van Nelleke',
 'In de tweede brief staat de plek voor de overdracht: zondag 12:00 bij de haven van Dénia. In de kantlijn staat Nellekes handschrift: "Ontvoerd schrijf je met een d, jongens. — N." en "De tulpen in de tuin hier zijn net zo slap als jullie koffie."',
 $t$Bezorgd bij de receptie van de camping, zaterdag 18:10:
"Olof. 50.000 euro. Zondag 12:00, haven van Dénia, bij de gele boei. Alleen komen. Nelleke is ontvoert en blijft ontvoert tot je betaalt."

In de kantlijn, in ander handschrift (blauwe balpen, herkend als dat van Nelleke):
"Ontvoerd schrijf je met een d, jongens. — N."
"De tulpen in de tuin hier zijn net zo slap als jullie koffie."$t$, 'losgeld', null),
('f_factuur', 'familie', 'A', 5, 'log', 'Facturen van aannemer Sergio',
 'Facturen van Bouwbedrijf Construcciones Vidal (Sergio Vidal), de aannemer van Lennart en Kevin. Tussen de facturen zit per ongeluk ook een bestelling van bouwmaterialen voor een ander adres: "Casa Tulipán, Jávea, t.a.v. R. Ortega".',
 $t$CONSTRUCCIONES VIDAL · Sergio Vidal · facturen project Lennart & Kevin
Fase 1 sloopwerk ........ betaald · "klaar" (volgens Sergio)
Fase 2 dak .............. betaald · "bijna klaar"
Fase 3 badkamer ......... betaald · "volgende week" (sinds maart)
Per ongeluk meegestuurd:
Bestelling 2211 · 40 zakken cement, 12 tegels "tulpmotief" · leveradres: Casa Tulipán, Camí de la Sella, Jávea (España) · t.a.v. R. Ortega · "familie, geen haast"$t$, null, null),
-- Ondervrager
('f_olof', 'familie', 'B', 1, 'doc', 'Verklaring van opa Olof',
 'Olof ging zaterdag om 07:40 brood halen. Toen hij terugkwam, was Nelleke weg. Haar leesbril lag nog op een half ingevulde kruiswoordpuzzel. Olof zegt dat hij "geen idee" heeft wie zoiets zou doen.',
 $t$Verklaring Olof, camping Los Naranjos, Dénia:
"Ik ging om 07:40 brood halen, zoals altijd. Even een stukje fietsen, hè, de benen los. Dat deed ik vroeger ook, toen fietste ik zo naar Parijs. Nou ja, bijna.
Toen ik terugkwam: deur open, Nelleke weg. Haar leesbril lag nog op de puzzel. 'Ontvoerder, 9 letters', had ze half ingevuld. Dat is toch niet normaal.
Wie zoiets doet? Geen idee. Ik heb nooit ruzie met iemand. Nou ja, behalve met de scheidsrechter in Milaan in '89, maar dat telt niet."$t$, null, null),
('f_familie', 'familie', 'B', 2, 'doc', 'Wie is wie in de familie',
 'Een overzicht van de familie: Olof en Nelleke, met hun kinderen Christie (moeder van Sef, vriend Mo is autohandelaar), Martine (met Martijn; powerwalkjuf en keeperstrainer) en Lennart (getrouwd met Kevin, al anderhalf jaar aan het verbouwen).',
 $t$DE FAMILIE
Olof & Nelleke · reizen veel met de camper
Christie (oudste) · zorgverlener, moeder van Sef, twee katten · vriend Mo: autohandelaar ("Mo's Auto's")
Martine (middelste) · woont met Martijn, samen 1 hond, 3 katten en 2 konijnen · geeft les in powerwalken en heeft een eigen keepersschool
Lennart (jongste) · getrouwd met Kevin · huis wordt al anderhalf jaar verbouwd door aannemer Sergio$t$, null, null),
('f_appgroep', 'familie', 'B', 3, 'doc', 'Familie-appgroep "De Camperclub"',
 'In de familie-app vertelt Lennart dat Sergio "heel geïnteresseerd" was in de route van pa en ma. Christie schrijft dat Mo "gedoe heeft met een Spaanse klant". Martine meldt dat ze "echt niet" naar de barbecue van haar oude club gaat.',
 $t$FAMILIE-APP "De Camperclub" (vorige week)
Nelleke: Wij zitten vanaf vrijdag in Dénia. Plek 42. Niemand hoeft langs te komen hoor.
Lennart: Haha leuk! Sergio vroeg ook al waar jullie zaten, hij wilde tips voor Spanje 😄 nou ja, dan zal het wel zo zijn
Christie: Mo heeft weer gedoe met een Spaanse klant. Hij zegt dat het goedkomt.
Martine: Ik ga echt NIET naar de barbecue van De Snelle Stappers. Ria kan de pot op.
Olof: Ik heb vandaag 90 kilo gedrukt op de leg press 💪
Nelleke: Olof, niemand vroeg dat.$t$, null, null),
('f_review', 'familie', 'B', 4, 'mail', 'Boze recensie van een Spaanse klant',
 'Op een autosite heeft Javier Ortega uit Jávea een woedende recensie geschreven over Mo''s Auto''s: zijn bus had een teruggedraaide kilometerstand en ging na twee weken kapot. "Jouw familie gaat dit betalen," schrijft hij.',
 $t$Recensie · Mo's Auto's · ★☆☆☆☆
Door: Javier Ortega, Jávea (España)
"Bus gekocht, Ford Transit, wit. Kilometerstand 'teruggedraaid', zegt mijn monteur. Na twee weken kapot. Mo neemt de telefoon niet meer op. Mo zegt: 'Mijn schoonouders zijn toevallig ook in de buurt, met de camper, ze kunnen wel een onderdeel komen brengen.' Ik wacht nog steeds.
Mo, jouw familie gaat dit betalen. Mijn familie vergeet niks. Mijn vader al helemaal niet."$t$, null, null),
-- unlocked by breakthroughs
('f_n_lennart', 'familie', 'A', 10, 'doc', 'Verklaring Lennart: Sergio en de oude dozen',
 'Lennart geeft toe dat hij Sergio de hele route van pa en ma heeft verteld. Sergio nam ook een doos van Olof mee van zolder, met oude foto''s en een schrift van de coffeeshop uit 1989. Hij zei dat hij "voor zijn oom" ook een klus had bij Jávea.',
 $t$"Haha, ja, nou ja… Sergio vroeg waar pa en ma zaten. Ik dacht: hij wil tips voor Spanje. Dus ik heb alles verteld. Camping, plek 42, nou ja, dan doen we het wel zo.
En op zolder stonden dozen van pa, van de verhuizing. Sergio heeft er een meegenomen, 'voor het afval'. Daar zat een schrift in van de coffeeshop uit 1989, met oude foto's. Sergio werd er helemaal stil van.
Hij zei dat hij ook een klus had voor zijn oom, bij Jávea. Daarom gaat onze badkamer ook zo langzaam, denk ik."$t$, null, 'lennart_sergio'),
('f_n_christie', 'familie', 'B', 10, 'doc', 'Verklaring Christie: de bus van Mo',
 'Christie geeft toe dat de witte bus van Mo komt. Mo verkocht hem aan Javier Ortega, met een teruggedraaide kilometerstand. Javier dreigde, en Mo vertelde hem zelfs dat zijn schoonouders met de camper in de buurt waren.',
 $t$"Oké. Die bus komt van Mo. Hij heeft hem verkocht aan die Javier, uit Jávea. En ja, de kilometerstand was… creatief.
Javier belde wel tien keer. En Mo, die sukkel, zei om hem rustig te krijgen: 'Mijn schoonouders zitten toevallig in Dénia, die kunnen wel een onderdeel komen brengen.' Hij heeft dus gewoon verteld waar ze waren!
Ik wil niet dat Sef hier iets van merkt. Hij denkt dat Mo een held is."$t$, null, 'christie_mo'),
('f_n_martine', 'familie', 'A', 11, 'doc', 'Verklaring Martine: De Snelle Stappers',
 'Martine herkent haar oude club in de brief. Ze nam na twee weken ontslag bij powerwalkclub De Snelle Stappers, na ruzie met voorzitter Ria. Ria zwoer wraak. En Ria heeft sinds kort een vriend: een Spaanse aannemer, Sergio.',
 $t$"'Kin omhoog, schouders los'? Dat zegt Ria van De Snelle Stappers. Elke training, honderd keer. En 'houd je doel schoon' heeft ze van mij gepikt, van mijn keepersschool.
Ik heb daar na twee weken ontslag genomen. Ria wilde dat we om zes uur 's ochtends gingen trainen, in de regen, met een fluitje. Ze riep me na: 'Dit zet ik je betaald!'
En weet je met wie ze tegenwoordig is? Met een Spaanse aannemer. Sergio. Ik zag hem op de barbecue foto's."$t$, null, 'martine_club'),
('f_n_olof', 'familie', 'B', 11, 'doc', 'Verklaring Olof: de schuld van 1989',
 'Olof geeft toe dat hij in 1989, in zijn coffeeshoptijd, 35.000 gulden had van Ramón Ortega, een Spaanse "zakenman" die de hasj leverde. Olof heeft het nooit terugbetaald: hij kocht er een racefiets van en een Europacup-trip. Ramón woont nu met pensioen in Spanje.',
 $t$"Goed, goed. 1989. Ik stond in de coffeeshop in Amsterdam. Er kwam een Spanjaard, Ramón Ortega, 'El Banquero' noemden we hem. Die leverde… nou ja, de spullen. Ik had 35.000 gulden van hem, voor een levering.
En toen kwam die Europacup-trip naar Milaan. En er stond een prachtige racefiets in de etalage. En de avondwinkel moest ook nog open. Ik zou het terugbetalen. Echt.
Ramón ging met pensioen in Spanje. Ik dacht: die is het wel vergeten. Blijkbaar niet."$t$, null, 'olof_hasj'),
('f_n_final', 'familie', 'AB', 20, 'doc', 'Bevrijd: oma Nelleke in Casa Tulipán',
 'Olof herkende de tulpen: Ramón noemde zijn huis altijd Casa Tulipán. De Spaanse politie viel binnen in de half verbouwde finca bij Jávea. Daar zat Nelleke, met Ramón, zijn zoon Javier, neef Sergio en Ria. Ze waren allemaal blij dat ze werden opgepakt.',
 $t$"Tulpen! Ramón miste Holland altijd zo. Hij noemde zijn huis Casa Tulipán. Dat is die finca bij Jávea, waar Sergio aan bouwt!"

Proces-verbaal Guardia Civil, Jávea · zondag 10:20
Inval in Casa Tulipán (half verbouwd, steigers, geen badkamer).
Aangetroffen: Nelleke (gezond, scherp), Ramón Ortega (oud-zakenpartner van Olof), zijn zoon Javier Ortega (klant van Mo), neef Sergio Vidal (aannemer van Lennart) en Ria (voorzitter van De Snelle Stappers, schreef de brieven).
Verklaring Javier: "Neem ons alstublieft mee. Ze verbetert al twee dagen ons Nederlands, onze koffie en onze houding."
Verklaring Nelleke: "Ik zei toch dat het slecht zou aflopen. Olof, jij hebt wat uit te leggen."$t$, 'finca', 'olof_final')
on conflict (key) do update set case_id = excluded.case_id, owner = excluded.owner, sort = excluded.sort, kind = excluded.kind, title = excluded.title,
  summary = excluded.summary, body = excluded.body, media = excluded.media, unlocked_by = excluded.unlocked_by;

insert into public.dt_triggers (key, case_id, suspect, evidence, requires, feed_title, feed_body) values
('lennart_sergio', 'familie', 'lennart', array['f_factuur', 'f_appgroep'], null, 'Doorbraak bij Lennart',
 'Lennart vertelde aannemer Sergio de hele route van pa en ma. Sergio nam ook een oude doos van Olof mee, met een schrift van de coffeeshop uit 1989.'),
('christie_mo', 'familie', 'christie', array['f_camera', 'f_review'], null, 'Doorbraak bij Christie',
 'De witte bus komt van Mo. Hij verkocht hem aan de boze Javier Ortega, en vertelde hem ook nog waar zijn schoonouders kampeerden.'),
('martine_club', 'familie', 'martine', array['f_brief1'], null, 'Doorbraak bij Martine',
 'De brief klinkt als Ria, de voorzitter van Martines oude powerwalkclub. Ria zwoer wraak, en haar nieuwe vriend is aannemer Sergio.'),
('olof_hasj', 'familie', 'olof', array['f_bedrag', 'f_n_lennart'], null, 'Doorbraak bij Olof',
 'Olof bekent een oude schuld: in 1989 hield hij 35.000 gulden van Ramón Ortega, zijn Spaanse leverancier uit de coffeeshoptijd.'),
('olof_final', 'familie', 'olof', array['f_brief2', 'f_factuur', 'f_n_christie', 'f_n_martine'], 'olof_hasj', 'Grote doorbraak: Nelleke is gevonden',
 'Olof herkent de tulpen uit Nellekes briefje: Casa Tulipán, het huis van Ramón bij Jávea. De politie valt binnen en bevrijdt Nelleke.')
on conflict (key) do update set case_id = excluded.case_id, suspect = excluded.suspect, evidence = excluded.evidence, requires = excluded.requires,
  feed_title = excluded.feed_title, feed_body = excluded.feed_body;
