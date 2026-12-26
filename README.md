# Team Games

Startscherm met alle games: `https://martijncappel.github.io/InvestmentsTrail/`

- `index.html` + `games.js`: het startscherm. **Een game toevoegen:** kopieer in [`games.js`](games.js) een blok, pas naam, korte omschrijving, link, icoon en kleuren aan en sla op.
- `kerstbanaan/`: Operatie Kerstbanaan, een coöperatieve kerst-escaperoom voor één laptop (regiekamer) en vier teamtelefoons. De database staat in het Supabase-project *Lost Strategy* (tabellen beginnen met `kb_`) en is al ingericht; de koppeling staat in [`kerstbanaan/config.js`](kerstbanaan/config.js). Het script [`supabase/kerstbanaan.sql`](supabase/kerstbanaan.sql) is er om het opnieuw op te zetten.
- `trail/`: The Escape Trail (de speurtocht), te openen via het startscherm of direct op `…/InvestmentsTrail/trail/`.

## The Escape Trail

Speurtocht-app (in het Engels). Elk team begint bij een eigen startpunt en loopt de punten daarna op volgorde af. Het ziet steeds alleen het eerstvolgende punt. De opdracht van een punt gaat pas open als het team binnen 15 meter staat.

- **Hosting:** GitHub Pages (statische bestanden, geen build-stap)
- **Data, realtime en foto's:** Supabase
- **Kaart:** OpenStreetMap via Leaflet (gratis, geen API-key nodig)

## Eenmalig instellen

### 1. Database klaarzetten (en na elke update opnieuw)
1. Open je project op [supabase.com](https://supabase.com) en ga naar **SQL Editor → New query**.
2. Plak de volledige inhoud van [`supabase/setup.sql`](supabase/setup.sql) en klik op **Run**.

Het script maakt de tabellen, de foto-opslag (bucket `photos`) en de beveiliging aan. Je kunt het later gewoon opnieuw draaien; bestaande gegevens blijven staan.

### 2. App koppelen aan Supabase
1. Ga in Supabase naar **Project Settings → API**.
2. Zet de **Project URL** en de **anon public** key in [`trail/config.js`](trail/config.js).

De anon key is bedoeld voor browsers en mag publiek staan. Zet hier **nooit** de `service_role` key.

### 3. GitHub Pages aanzetten
1. Ga in de repository naar **Settings → Pages**.
2. Kies bij *Source* **Deploy from a branch**, met branch `main` en map `/ (root)`.
3. Na een minuut staat het startscherm op `https://martijncappel.github.io/InvestmentsTrail/` en de speurtocht op `…/InvestmentsTrail/trail/`.

### Een kant-en-klare speurtocht importeren
In `supabase/hunts/` staan importscripts, zoals [`verloren-turnster.sql`](supabase/hunts/verloren-turnster.sql) en [`laatste-code-gustav.sql`](supabase/hunts/laatste-code-gustav.sql). Draai zo'n script in de SQL Editor (na `setup.sql`). De speurtocht verschijnt dan in de app onder *Hunts*; klik op *Open* om hem actief te maken.

## Gebruik

**Organisator:** log in met **`ADMIN-2026`** en wijzig die code meteen onder **Settings**.

| Wat | Hoe |
|---|---|
| Meerdere organisatoren | *Settings → Organisers* (alleen voor de hoofdorganisator, de eerste code). Geef iemand een naam en een eigen code. Elke organisator heeft eigen speurtochten en een eigen actieve speurtocht, dus jullie kunnen tegelijk een speurtocht draaien zonder elkaar in de weg te zitten. Ze zien jouw speurtochten en kunnen die kopiëren, maar niet wijzigen. Met *Remove* gaan hun speurtochten naar jou |
| Meerdere speurtochten | Tab *Hunts*. Je kunt meerdere speurtochten bewaren; er is er altijd één actief. Die bewerk je, en die spelen de teams. Teamcodes werken alleen voor de actieve speurtocht. *Create & open* maakt een lege nieuwe, *Copy* kopieert gebied, finish, punten en bonussen (zonder teams en voortgang), *Open* maakt een andere speurtocht actief. Wisselen kan niet zolang de actieve speurtocht live is |
| Naam van de speurtocht | Klik op het potloodje naast de titel bovenaan, of op *Rename* bij een speurtocht in de tab *Hunts* |
| Gebied kiezen | *Select area*, tik twee hoeken aan |
| Punt toevoegen | *Add point* en tik op de kaart. Kleur = type: blauw = vraag, oranje = opdracht, roze = activiteit |
| Punt verplaatsen | Sleep de pin |
| Volgorde van de punten | Tab *Points*: met de pijltjes ▲▼ naast een punt schuif je het omhoog of omlaag. De nummers op de kaart lopen direct mee |
| Straal | Standaard 15 m (Settings); per punt aan te passen |
| Teams | Tab *Teams*: aanmaken, code delen, voortgang, volgend punt en laatste locatie bekijken |
| Iedereen bij punt 1 beginnen | *Settings → Spread teams over different start points* uitzetten. Handig voor een route die een verhaal vertelt |
| Startpunt per team | *Teams → Edit → Start point*. Het team volgt daarna de puntnummers op volgorde en gaat na het laatste nummer verder bij #1. Kies je niets, dan worden de teams automatisch over de punten verdeeld |
| GPS werkt niet bij een team | *Teams → Edit → Unlock a point by hand* |
| Antwoorden en foto's | Tab *Review*: goedkeuren met punten, of afwijzen met een notitie |
| Bonusopdracht | *Add bonus* en tik op de kaart (gouden pin). Met *Offer now* verschijnt de bonus bij alle teams die hem nog niet gedaan hebben. Het eerste team dat claimt, krijgt hem: voor de andere teams verdwijnt hij, en het team zelf ziet zijn volgende punt pas weer als de bonus is ingeleverd. Daarna sluit de bonus; met *Offer again* start je een nieuwe ronde voor de teams die hem nog niet deden. De opdracht gaat open binnen de straal van de gouden pin. Met *Take it back* haal je een bonus terug van een team |
| Punten voor bonussen | Elke bonus heeft een puntenwaarde. Bij een bonusvraag kun je een correct antwoord invullen: een goed antwoord levert direct punten op. Anders keur je de bonus goed in *Review* en kies je daar het aantal punten |
| Finish | *Set finish*. Een team ziet de finish met een kompas pas als al zijn opdrachten gedaan zijn |
| Einde | *End & pick winner*. De winnaar verschijnt bij alle teams |
| Na een testrondje | *Settings → Clear all progress* (teams en punten blijven staan) |

**Teams:** openen de link op hun telefoon, loggen in met hun code (bijvoorbeeld `K7P-3QX`) en geven toestemming voor locatie.

## Goed om te weten

- **GPS-nauwkeurigheid:** tussen hoge gebouwen wijkt GPS vaak 10 tot 30 meter af. De app rekent daarom tot 20 m van de onnauwkeurigheid mee. Lukt het toch niet, ontgrendel het punt dan met de hand.
- **Beveiliging:** de opdrachten, de finish en de juiste antwoorden worden pas door de server meegestuurd als dat mag. Wel is de locatie die een telefoon doorgeeft te vervalsen voor wie technisch handig is. Voor een teamuitje is dat acceptabel.
- **Opslag van foto's:** foto's worden verkleind tot maximaal 1600 px en staan in de Supabase-bucket `photos`. Iedereen met de link van een foto kan die bekijken; de links zijn niet te raden.

## Weerwolven

Het klassieke groepsspel, digitaal: één groot scherm voor de verteller, elke speler een eigen telefoon. Staat op `weerwolven/`.

- **Verteller** opent de game op een laptop of beamer en kiest *Ik ben de verteller*. Spelers scannen de QR-code of vullen de 4-letterige code in.
- De verteller kiest het aantal weerwolven en of de ziener, heks en jager meedoen, en deelt de rollen uit. Elke speler ziet zijn rol door de knop op zijn telefoon ingedrukt te houden.
- Het scherm geeft per fase de tekst om voor te lezen en laat zien wie al klaar is. De verteller klikt steeds op de grote knop om door te gaan.
- 's Nachts tikt iedereen iemand aan (ook spelers zonder nachtactie), zodat niemand kan zien wie echt iets doet.
- Rollen zijn geheim: ze staan alleen in de database en de telefoon krijgt alleen te zien wat die speler mag weten. Ook wie af is, ziet alleen de rollen van spelers die al dood zijn.

Database: tabellen `ww_*` in hetzelfde Supabase-project als Kerstbanaan (script: `supabase/weerwolven.sql`, mag opnieuw gedraaid worden). Oude spellen worden na 3 dagen vanzelf opgeruimd.

## Quiz van 2026

Een quiz met 41 meerkeuzevragen over 2026 (sport, nieuws, muziek, Zandvoort, Suriname, Hoofddorp). Staat op `quiz2026/`.

- De **quizmaster** opent de game op een laptop of beamer; spelers scannen de QR-code en vullen hun naam in.
- Instellingen: aantal vragen (10/15/20/alles), tijd per vraag (15/20/30 sec) en welke onderwerpen.
- Punten: goed = 500 + tot 500 extra voor snelheid. Als de tijd om is of iedereen heeft geantwoord, toont het scherm het goede antwoord, een weetje en de tussenstand.
- Hulpje: vanaf vraag 2 krijgt wie onderaan staat maar 2 keuzes; bij 5+ spelers krijgt de op één na laagste score er 3 (alleen als er minstens 3 verschillende scores zijn).
- Vragen toevoegen of aanpassen: in `supabase/quiz2026.sql` onderaan (elke vraag heeft een unieke `qkey`), en het script opnieuw draaien.

Database: tabellen `qz_*` in hetzelfde Supabase-project als Kerstbanaan en Weerwolven. De goede antwoorden staan alleen in de database.

## Detective

Een AI-detective voor 2 rechercheurs (~45 min) met zes zaken, te kiezen in de wachtkamer van het hoofdscherm. Staat op `detective/`.

1. **Moord in sporthal De Kolk** – een handbaltrainster doodgeslagen in de krachthonk.
2. **De Diamanten Kerstpiek** – de duurste kerstpiek ooit verdwenen uit het Rijksmuseum (fictief verhaal). Wie, hoe, en waar is de piek nu?
3. **De Blauwe Ster van de Nordlicht** (komisch) – black-out op een cruiseschip, een verdwenen collier, een diva met een poedel en een verdwenen assistent.
4. **Het Verdwenen Sprookje** (grappig, met een snufje griezelig) – vroeg in de ochtend is er van alles verdwenen uit het Sprookjesbos van de Efteling (fictief verhaal).
5. **Waar is oma Nelleke?** (familiezaak, grappig) – oma Nelleke is tijdens een campertrip in Spanje ontvoerd; de detectives praten met Olof, Lennart, Christie en Martine (fictief verhaal met de familie als personages).
6. **Paniek in Duckstad** (stripzaak, vrolijk) – alle kleuren van Duckstad zijn gestolen en alle strips zijn zwart-wit; vijf verdachten (fanverhaal; de beelden zijn eigen stripplaatjes, zonder de bekende figuren).

- **Hoofdscherm** (laptop/tv): QR-code, briefing met beelden en geluid, daarna live updates, getoonde bewijsstukken (foto's, bewakingsvideo), live verhoren, verdachtenbord en timer.
- **Twee telefoons:** de *Analist* (logboeken, passen, camera's, forensisch) en de *Ondervrager* (getuigen, chats, e-mail, administratie). Elk ziet alleen zijn eigen bewijs.
- **Verhoren:** spelers typen vrij; Claude speelt de verdachte. Een doorbraak komt alleen als het juiste bewijsstuk wordt voorgelegd (dat beslist de database, niet de AI). Doorbraken leveren nieuw bewijs op, soms bij de andere rechercheur.
- **Het slot:** beide rechercheurs drukken op "dossier openen" en leggen tegelijk drie koppelingen vast (dader, bewijs, rol zaalbeheerder). Drie pogingen. Daarna schrijft de AI een eindrapport.
- **Oplossing sporthal (spoiler):** de onbekende huurder ("R. Dekker – Iron Core Bootcamp") is de dader; het frauduleuze huurcontract; zaalbeheerder Henk is medeplichtig aan de doofpot.
- **Oplossing cruise (spoiler):** geen diefstal maar verzekeringsfraude door weduwe Constance van Lier met elektricien Joris; het collier was al jaren nep en ging overboord; assistent Mila zit als getuige in de wasserij op dek 2 (`supabase/detective_cruise.sql`).
- **Oplossing kerstpiek (spoiler):** restaurator Isabel Verhoef en decorateur Kasper Mulder samen; vitrine in onderhoudsmodus en de echte piek 's nachts verwisseld met een replica; de piek zit in de top van de kerstboom in het Atrium.
- **Oplossing familiezaak (spoiler):** een oude schuld van Olof uit 1989; Ramón Ortega met zoon Javier, neef Sergio en Ria; Nelleke zit in Casa Tulipán bij Jávea (`supabase/detective_familie.sql`).
- **Oplossing familiezaak (spoiler):** een oude schuld van Olof uit 1989; Ramón Ortega met zoon Javier, neef Sergio en Ria; Nelleke zit in Casa Tulipán bij Jávea (`supabase/detective_familie.sql`).
- **Oplossing Duckstad:** bewust niet in deze README. Spoilers staan in `supabase/detective_duckstad.sql` en `cases.ts`.
- **Oplossing sprookje:** bewust niet in deze README, zodat de makers de zaak zelf kunnen spelen. Spoilers staan in `supabase/detective_sprookjes.sql` en `cases.ts`.

Extra rechercheurs: tot 8 spelers; een rol mag gedeeld worden en wie later inlogt (met de code die altijd op het hoofdscherm staat) kiest alsnog een rol. Het dossier opent en een conclusie telt zodra van elke rol iemand heeft gedrukt of ingeleverd.

Techniek: tabellen `dt_*` in het Lost Strategy-project (`supabase/detective.sql`, daarna `supabase/detective_cases.sql` voor meerdere zaken en `supabase/detective_extra.sql` voor extra rechercheurs), Edge Function `detective` (`supabase/functions/detective/index.ts` + `cases.ts` met de verhalen en verdachtenprofielen). Een nieuwe zaak toevoegen: een rij in `dt_cases`, bewijs en doorbraken met die `case_id`, profielen in `cases.ts` en de teksten/dossiervragen in `CASES` in `detective/dt.js`.
**AI aanzetten:** zet in Supabase bij *Edge Functions → Secrets* het geheim `ANTHROPIC_API_KEY`. Optioneel `DETECTIVE_MODEL` (standaard `claude-haiku-5-5`). Zonder sleutel antwoorden verdachten met uitgeschreven standaardteksten.
