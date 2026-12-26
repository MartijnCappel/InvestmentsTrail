// Detective — "Moord in sporthal De Kolk". The big screen and the two detectives' phones, in one page.
// Suspects answer through the Supabase Edge Function "detective" (Claude); everything else goes through dt_* functions.
"use strict";
const CFG = window.DT_CONFIG || {};
const M = window.DTMedia;
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const app = $("#app");
let sb = null;
try { sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {auth:{persistSession:false}}); } catch (e) { sb = null; }

const ROLES = {
  A: {name:"De Analist", short:"Analist", icon:"🖥️"},
  B: {name:"De Ondervrager", short:"Ondervrager", icon:"🗣️"},
};
// Each case: its texts, suspects (with the breakthroughs that belong to them), briefing, dossier questions and ending.
const CASES = {
  sporthal: {
    title:"Moord in sporthal De Kolk", file:"Dossier 2026-1202", icon:"🏐",
    blurb:"Een handbaltrainster is doodgeslagen in de krachthonk. Vier verdachten, één doofpot.",
    roles:{A:"Jij hebt het digitale en fysieke bewijs: systeemlogboeken, toegangspassen, camerabeelden en het forensisch rapport.",
           B:"Jij hebt de mensen en de context: getuigenissen, chatberichten, e-mails en de administratie van de zaal."},
    suspects:{
      ruben: {name:"Ruben Hoekstra", role:"Assistent-trainer", line:"Wil al jaren hoofdtrainer worden", color:"#2f5fd0", init:"RH", keys:["ruben_log"]},
      lotte: {name:"Lotte Jansen", role:"Speelster Dames 1", line:"Klaagde over haar speeltijd", color:"#c2367a", init:"LJ", keys:["lotte_pas"]},
      peter: {name:"Peter Visser", role:"Vader van speelster Noor", line:"Diende een boze klacht in", color:"#2f8a52", init:"PV", keys:["peter_camera"]},
      henk:  {name:"Henk Brouwer", role:"Zaalbeheerder", line:"Beheert de hal al 22 jaar", color:"#b86e12", init:"HB", keys:["henk_camera", "henk_contract"]},
    },
    unknown:{key:"henk_contract", name:"De onbekende huurder", line:"Iron Core Bootcamp · valse naam",
      phone:`"R. Dekker" van Iron Core Bootcamp. Valse naam en nummer: niet te verhoren. Tijd om het dossier te openen?`},
    lobbyScene:"sporthal", scene:"krachthonk", sceneTitle:"Plaats delict: de krachthonk",
    slides:[
      {media:"sporthal", kicker:"Woensdag 3 december 2026 · 06:40", title:"Melding: sporthal De Kolk",
       text:"De schoonmaakster vindt een levenloze vrouw in de krachthonk van de sporthal. De politie zet het gebouw af."},
      {media:"krachthonk", kicker:"Het slachtoffer", title:"Monique de Wit (46)",
       facts:"Hoofdtrainster Dames 1, HV De Meeuwen\nOverleden: dinsdag 2 december, tussen 21:00 en 21:30\nPlaats: de krachthonk\nWapen: een dumbbell van 16 kilo"},
      {suspects:true, kicker:"De verdachten", title:"Vier mensen hadden die avond een conflict met haar"},
      {rules:true, kicker:"Jullie opdracht", title:"Los de zaak op", last:"Allebei klaar? Dan opent het dossier. Wijs de dader aan, koppel het bewijs aan de moord en benoem de rol van de zaalbeheerder."},
    ],
    dossier:[
      {k:"k1", q:"Koppeling 1 · Wie is de dader?", o:[["ruben", "Ruben Hoekstra, de assistent-trainer"], ["lotte", "Lotte Jansen, de speelster"], ["peter", "Peter Visser, de vader"], ["henk", "Henk Brouwer, de zaalbeheerder"], ["huurder", "De onbekende huurder van de krachthonk"]]},
      {k:"k2", q:"Koppeling 2 · Welk bewijs koppelt de dader aan de doodslag?", o:[["contract", "Het frauduleuze huurcontract van de krachthonk"], ["portaal", "De gewijzigde trainingsschema's"], ["mail", "De e-mailklacht over de trainingsintensiteit"], ["chat", "De chatberichten over speeltijd"]]},
      {k:"k3", q:"Koppeling 3 · Wat was de rol van de zaalbeheerder?", o:[["dader", "Hij is zelf de dader"], ["medeplichtig", "Medeplichtig: hij hield de doofpot in stand"], ["getuige", "Een onschuldige getuige"], ["niets", "Hij had er niets mee te maken"]]},
    ],
    end:{media:"contract", title:"De onbekende huurder", text:"Huurde de krachthonk zwart via zaalbeheerder Henk Brouwer. Betrapt door Monique, die hij neersloeg met zijn eigen dumbbell."},
    solvedPhone:"Goed speurwerk. De onbekende huurder is aangehouden en de zaalbeheerder wordt vervolgd.",
  },
  kerstpiek: {
    title:"De Diamanten Kerstpiek", file:"Dossier 2026-1223", icon:"⭐",
    blurb:"De duurste kerstpiek ooit is uit het Rijksmuseum verdwenen. Wie, hoe, en waar is hij nu?",
    roles:{A:"Jij hebt het digitale en fysieke bewijs: het rondelog, de vitrine, de toegangspassen, de camera's en het forensisch rapport.",
           B:"Jij hebt de mensen en de context: verklaringen, het pasregister, gesprekken met collega's en het contract van de decorateur."},
    suspects:{
      sven:   {name:"Sven Bakker", role:"Nachtbeveiliger", line:"Had dienst die nacht", color:"#2f5fd0", init:"SB", keys:["sven_ronde"]},
      isabel: {name:"dr. Isabel Verhoef", role:"Restaurator edelsmeedkunst", line:"Had de piek in november in haar atelier", color:"#9d3c8f", init:"IV", keys:["isabel_vitrine", "isabel_final"]},
      kasper: {name:"Kasper Mulder", role:"Decorateur kerstboom", line:"Zette de boom van 12 meter neer", color:"#2f8a52", init:"KM", keys:["kasper_hoogwerker"]},
      claes:  {name:"Pieter-Jan Claes", role:"Diamantair uit Antwerpen", line:"Ontdekte dat de piek nep is", color:"#b86e12", init:"PC", keys:["claes_uv"]},
    },
    lobbyScene:"rijksmuseum", scene:"vitrine", sceneTitle:"De vitrine in de Eregalerij",
    slides:[
      {media:"rijksmuseum", kicker:"Woensdag 23 december 2026 · 10:52", title:"Alarm in het Rijksmuseum",
       text:"Tijdens een persmoment bij de kersttentoonstelling ziet een diamantair dat de saffier van de Diamanten Kerstpiek niet echt is. De piek in de vitrine is een replica. De echte is spoorloos."},
      {media:"vitrine", kicker:"Het gestolen object", title:"De Diamanten Kerstpiek (1789)",
       facts:"22-karaats goud, 1.226 diamanten en een blauwe saffier\nGeschatte waarde: € 48 miljoen, de duurste kerstpiek ooit\nLaatst gecontroleerd: dinsdag 22 december, 17:00\nVitrine: geen braaksporen, geen alarm"},
      {suspects:true, kicker:"De verdachten", title:"Vier mensen kwamen dicht bij de piek"},
      {rules:true, kicker:"Jullie opdracht", title:"Wie, hoe en waar?", last:"Allebei klaar? Dan opent het dossier. Wie hebben het gedaan, hoe is het gelukt, en waar is de echte piek nu?"},
    ],
    dossier:[
      {k:"k1", q:"Koppeling 1 · Wie hebben het gedaan?", o:[["sven", "Sven Bakker, de nachtbeveiliger"], ["isabel", "Isabel Verhoef, alleen"], ["duo", "Isabel Verhoef en Kasper Mulder samen"], ["claes", "Pieter-Jan Claes, de diamantair"], ["kasper", "Kasper Mulder, alleen"]]},
      {k:"k2", q:"Koppeling 2 · Hoe is het gelukt?", o:[["replica", "De vitrine in onderhoudsmodus gezet en de echte piek 's nachts verwisseld met een replica"], ["dak", "Ingebroken via het dak en de vitrine opengebroken"], ["pers", "Gestolen tijdens het persmoment, waar iedereen bij was"], ["bewaker", "De beveiliger liet de dieven binnen en zette het alarm uit"]]},
      {k:"k3", q:"Koppeling 3 · Waar is de piek nu?", o:[["boom", "In de top van de grote kerstboom in het Atrium"], ["atelier", "In het atelier van Mulder in de Jordaan"], ["antwerpen", "In een kluis in Antwerpen"], ["depot", "In het depot van het museum"]]},
    ],
    end:{media:"boom", title:"De echte Diamanten Kerstpiek", text:"Zat in een doos met dennengroen in de top van de kerstboom in het Atrium, achter de ster. Isabel en Kasper wilden hem op 6 januari bij de afbouw mee naar buiten nemen."},
    solvedPhone:"Goed speurwerk. Isabel Verhoef en Kasper Mulder zijn aangehouden en de echte piek is veilig uit de kerstboom gehaald.",
  },
  cruise: {
    title:"De Blauwe Ster van de Nordlicht", file:"Dossier 2026-1219", icon:"🚢",
    blurb:"Black-out op een cruiseschip, een verdwenen collier, een diva met een poedel. Een komische zaak.",
    roles:{A:"Jij hebt het digitale en fysieke bewijs: het stroomlog, de deurlog, de camera's, de foto's en het wifi-log.",
           B:"Jij hebt de mensen en de context: verklaringen, de verzekeringspolis, de roddels aan boord en de vlog van de dochter."},
    suspects:{
      constance: {name:"Constance van Lier", role:"Rijke weduwe (met poedel Pompidou)", line:"Haar collier is verdwenen", color:"#9d3c8f", init:"CL", keys:["constance_nep", "constance_final"]},
      joris:     {name:"Joris Smit", role:"Elektricien aan boord", line:"Gaat over de stroom", color:"#2f5fd0", init:"JS", keys:["joris_stroom"]},
      mario:     {name:"Il Magnifico", role:"Goochelaar van het schip", line:"Heeft vanavond de act 'De Verdwijnende Diamant'", color:"#b86e12", init:"IM", keys:["mario_donker"]},
      felicia:   {name:"Felicia van Lier", role:"Dochter en influencer", line:"Had ruzie met haar moeder over geld", color:"#c2367a", init:"FL", keys:["felicia_antwerpen"]},
    },
    unknown:{key:"constance_final", pre:"Assistent Mila", preLine:"Spoorloos sinds 21:44", name:"Assistent Mila", line:"Ergens aan boord, als getuige",
      phone:"Mila is geen dief: ze ontdekte de fraude en vluchtte. Waar ze zit? Vergelijk het deurlog met de hutnummers, en open het dossier."},
    lobbyScene:"schip", scene:"restaurant", sceneTitle:"Restaurant Aurora, tafel 1",
    slides:[
      {media:"schip", kicker:"Zaterdag 19 december 2026 · Noordzee", title:"Kapiteinsdiner op de MS Nordlicht",
       text:"Het luxe cruiseschip vaart van Amsterdam naar Bergen. In restaurant Aurora zit de rijke weduwe Constance van Lier aan de kapiteinstafel, met haar beroemde collier: de Blauwe Ster van Noorwegen."},
      {media:"restaurant", kicker:"21:40 · Black-out", title:"Twee minuten donker",
       facts:"Om 21:40 valt de stroom in het restaurant precies twee minuten uit\nAls het licht terugkomt, is de Blauwe Ster weg (verzekerd: € 6 miljoen)\nAssistent Mila de Groot is spoorloos\nOver zes uur legt het schip aan in Bergen"},
      {suspects:true, kicker:"De verdachten", title:"Vier opvarenden, één poedel"},
      {rules:true, kicker:"Jullie opdracht", title:"Wat is er écht gebeurd?", last:"Allebei klaar? Dan opent het dossier. Wie zit erachter, wat is er echt gebeurd, en waar is assistent Mila?"},
    ],
    dossier:[
      {k:"k1", q:"Koppeling 1 · Wie zit erachter?", o:[["mila", "Assistent Mila de Groot"], ["mario", "Goochelaar Il Magnifico"], ["felicia", "Dochter Felicia van Lier"], ["weduwe", "Mevrouw Van Lier zelf, met hulp van elektricien Joris"], ["verstekeling", "Een onbekende verstekeling"]]},
      {k:"k2", q:"Koppeling 2 · Wat is er echt gebeurd?", o:[["fraude", "Verzekeringsfraude: het collier was al jaren nep en werd overboord gegooid"], ["roof", "Een roof in het donker: de dief verstopte het collier aan boord"], ["truc", "Het collier verdween tijdens een goocheltruc"], ["erfenis", "De dochter verving het collier door een nep-exemplaar"]]},
      {k:"k3", q:"Koppeling 3 · Waar is assistent Mila?", o:[["wasserij", "Ondergedoken in de wasserij op dek 2, als getuige"], ["reddingsboot", "In een reddingsboot, met het collier"], ["vertrokken", "Stiekem van boord gegaan met een rubberbootje"], ["goocheldoos", "Opgesloten in de goocheldoos van Il Magnifico"]]},
    ],
    end:{media:"wasserij", title:"Mila is gevonden!", text:"Tussen de handdoeken in de wasserij op dek 2. Ze is geen dief maar getuige: ze ontdekte dat de Blauwe Ster al jaren nep was."},
    solvedPhone:"Goed speurwerk! Er was geen diefstal maar verzekeringsfraude. Mevrouw Van Lier en Joris zijn aangehouden, en Mila zit veilig met een kop thee in de bemanningskantine.",
  },
  sprookjes: {
    title:"Het Verdwenen Sprookje", file:"Dossier 2026-1229", icon:"🍄",
    blurb:"Vroeg in de ochtend in het Sprookjesbos van de Efteling: Doornroosje is weg. Grappig, met een snufje griezelig.",
    roles:{A:"Jij hebt het digitale en fysieke bewijs: het pasjeslog, de nachtcamera, het forensisch rapport, de social-media-planner en het kostuumregister.",
           B:"Jij hebt de mensen en de context: verklaringen, het personeelsrooster, de kantinepraat en de e-mails."},
    suspects:{
      gerrit: {name:"Gerrit Smulders", role:"Verteller, over 3 dagen met pensioen", line:"Wil helemaal niet weg", color:"#7c4a24", init:"GS", keys:["gerrit_pen"]},
      bennie: {name:"Bennie de Bruin", role:"Hovenier en kabouterschilder", line:"Mopperend, dertig jaar in het bos", color:"#2f8a52", init:"BB", keys:["bennie_nacht"]},
      fenna:  {name:"Fenna Kuipers", role:"Stagiaire marketing", line:"Superenthousiast, wil overal helpen", color:"#c2367a", init:"FK", keys:["fenna_account", "fenna_final"]},
      ingrid: {name:"Ingrid Haverkamp", role:"Manager Sprookjesbos", line:"Wil het bos 'vernieuwen'", color:"#2f5fd0", init:"IH", keys:["ingrid_mail"]},
    },
    unknown:{key:"fenna_final", pre:"Figuur in rode cape", preLine:"Gezien op de nachtcamera, 03:02", name:"De rode cape", line:"Ontmaskerd",
      phone:"De figuur in de rode cape is ontmaskerd. Tijd om samen het dossier te openen!"},
    lobbyScene:"sprookjesbos", scene:"sprookjesbos", sceneTitle:"Het Sprookjesbos, 06:40",
    slides:[
      {media:"sprookjesbos", kicker:"Dinsdag 29 december 2026 · 06:40", title:"Paniek in het Sprookjesbos",
       text:"Het is nog donker en mistig. De ochtendploeg loopt hun ronde, en overal klopt iets niet. Er kraakt wat. Ergens roept een uil."},
      {media:"briefje", kicker:"Wat er weg is", title:"Om twaalf uur verdwijnt het hele sprookje",
       facts:"Doornroosje is uit haar bed verdwenen\nHet mandje van Roodkapje is weg\nHet spinnewiel is weg\nBij de Wensput ligt een briefje in paarse inkt\nOm 10:00 gaat het park open"},
      {suspects:true, kicker:"De verdachten", title:"Vier mensen kennen dit bos op hun duimpje"},
      {rules:true, kicker:"Jullie opdracht", title:"Red het sprookje", last:"Allebei klaar? Dan opent het dossier. Wie zit erachter, waarom, en waar is Doornroosje nu?"},
    ],
    dossier:[
      {k:"k1", q:"Koppeling 1 · Wie zit erachter?", o:[["gerrit", "Gerrit, de verteller"], ["bennie", "Bennie, de hovenier"], ["fenna", "Fenna, de stagiaire marketing"], ["ingrid", "Ingrid, de manager"], ["heks", "De heks van Hans en Grietje"]]},
      {k:"k2", q:"Koppeling 2 · Waarom?", o:[["pensioen", "Om te laten zien dat het bos niet zonder de verteller kan"], ["viraal", "Een nep-mysterie voor een virale campagne, om een vast contract te krijgen"], ["schermen", "Om de oude sprookjes te kunnen vervangen door touchscreens"], ["wraak", "Wraak, omdat iemand zijn kabouters had overgeschilderd"]]},
      {k:"k3", q:"Koppeling 3 · Waar is Doornroosje nu?", o:[["wensput", "Op de bodem van de Wensput"], ["werkplaats", "Tussen de kabouters in de werkplaats van de hovenier"], ["peperkoek", "In het Peperkoekhuisje van Hans en Grietje"], ["depot", "In het decor-depot achter het park"]]},
    ],
    end:{media:"peperkoek", title:"Het sprookje is terug", text:"Doornroosje, het mandje en het spinnewiel zijn ongedeerd teruggevonden. Het park gaat om tien uur gewoon open."},
    solvedPhone:"Goed speurwerk! Het sprookje is gered en het park gaat om tien uur gewoon open. Kijk op het hoofdscherm voor het hele verhaal.",
  },
  familie: {
    title:"Waar is oma Nelleke?", file:"Dossier Familie · Dénia", icon:"🚐",
    blurb:"Tijdens een campertrip in Spanje is oma Nelleke ontvoerd. Een familiezaak, met de familie als personages.",
    roles:{A:"Jij hebt het bewijs uit Spanje: de brieven van de ontvoerders, de campingcamera, de analyse van het losgeld en de facturen van de aannemer.",
           B:"Jij hebt de familie en de context: Olofs verklaring, wie is wie, de familie-app en een boze recensie."},
    suspects:{
      olof:     {name:"Opa Olof", role:"Zit nog bij de camper in Spanje", line:"Heeft altijd een anekdote van vroeger", color:"#c2621f", init:"OL", keys:["olof_hasj", "olof_final"]},
      lennart:  {name:"Lennart", role:"Jongste zoon, getrouwd met Kevin", line:"Verbouwt al anderhalf jaar met aannemer Sergio", color:"#2f5fd0", init:"LE", keys:["lennart_sergio"]},
      christie: {name:"Christie", role:"Oudste dochter, moeder van Sef", line:"Haar vriend Mo is autohandelaar", color:"#9d3c8f", init:"CH", keys:["christie_mo"]},
      martine:  {name:"Martine", role:"Middelste dochter, woont met Martijn", line:"Powerwalkjuf en keeperstrainer", color:"#2f8a52", init:"MA", keys:["martine_club"]},
    },
    unknown:{key:"olof_final", pre:"De ontvoerders", preLine:"Schrijven brieven in het Nederlands", name:"Ramón Ortega & co", line:"Opgepakt in Casa Tulipán",
      phone:"Oma Nelleke is gevonden! Tijd om samen het dossier te openen."},
    lobbyScene:"camping", scene:"camping", sceneTitle:"Camping Los Naranjos, Dénia",
    slides:[
      {media:"camping", kicker:"Zaterdagochtend · Dénia, Spanje", title:"Oma Nelleke is verdwenen",
       text:"Olof en Nelleke staan met de camper op een zonnige camping aan de Costa Blanca. Om 07:40 gaat Olof brood halen. Als hij terugkomt, staat de deur open. Nelleke is weg."},
      {media:"losgeld", kicker:"Wat we weten", title:"Olof weet wel waarom",
       facts:"Nelleke is ontvoerd van plek 42\nDe ontvoerders willen 50.000 euro\n\"Olof weet wel waarom\", staat in de brief\nOlof zit nog bij de camper\nDe kinderen zijn in Nederland"},
      {suspects:true, kicker:"De familie", title:"Iedereen verzwijgt wel iets"},
      {rules:true, kicker:"Jullie opdracht", title:"Breng oma thuis", last:"Allebei klaar? Dan opent het dossier. Wie zit erachter, waarom, en waar is Nelleke?"},
    ],
    dossier:[
      {k:"k1", q:"Koppeling 1 · Wie zit erachter?", o:[["sergio", "Aannemer Sergio, in zijn eentje"], ["mo", "Mo, om zijn schulden af te betalen"], ["netwerk", "Ramón Ortega, met zijn zoon Javier, neef Sergio en Ria"], ["ria", "Ria van De Snelle Stappers, uit wraak op Martine"], ["olof", "Olof zelf, voor het geld"]]},
      {k:"k2", q:"Koppeling 2 · Waarom?", o:[["auto", "Wraak omdat Mo een slechte bus verkocht"], ["schuld", "Een oude schuld van Olof uit 1989"], ["verbouwing", "Om de verbouwing van Lennart te kunnen betalen"], ["getuige", "Nelleke had op de camping iets gezien wat ze niet mocht zien"]]},
      {k:"k3", q:"Koppeling 3 · Waar is Nelleke?", o:[["haven", "Op een boot in de haven van Dénia"], ["garage", "In de garage van Mo's Auto's"], ["finca", "In Casa Tulipán, een half verbouwde finca bij Jávea"], ["camper", "In een andere camper op dezelfde camping"]]},
    ],
    end:{media:"finca", title:"Oma Nelleke is vrij", text:"De politie vond Nelleke in Casa Tulipán, gezond en scherp. De ontvoerders waren blij dat ze werden opgepakt."},
    solvedPhone:"Goed gedaan! Oma Nelleke is vrij. Kijk op het hoofdscherm voor het hele verhaal.",
  },
  duckstad: {
    title:"Paniek in Duckstad", file:"Dossier Duckstad · Zwart-Wit", icon:"💥",
    blurb:"Alle kleuren van Duckstad zijn gestolen. De strips zijn zwart-wit. Wie zit erachter?",
    roles:{A:"Jij hebt het bewijs uit de stad: de camera en stroommeter van de Kleurentoren, het spreukenboek, de bank en een verdachte advertentie.",
           B:"Jij hebt de mensen en de context: het rooster van de toren, de krant, een tip van een buurman en een handleiding."},
    suspects:{
      jongens:  {name:"De Zware Jongens", role:"Drie broers, altijd samen", line:"Een beetje dom, stiekem lief", color:"#c0392b", init:"ZJ", keys:["jongens_nacht"]},
      magica:   {name:"Zwarte Magica", role:"Tovenares", line:"Wil heel graag gevreesd worden", color:"#6c3fa0", init:"ZM", keys:["magica_spreuk"]},
      guus:     {name:"Guus Geluk", role:"Heeft altijd geluk", line:"De enige die nog in kleur is", color:"#2e9e4f", init:"GG", keys:["guus_kluis"]},
      dagobert: {name:"Dagobert Duck", role:"Eigenaar van de Kleurentoren", line:"Ziet overal geld in", color:"#d4a017", init:"DB", keys:["dagobert_camera"]},
      donald:   {name:"Donald Duck", role:"Nachtwaker in de Kleurentoren", line:"Onhandig, met altijd pech", color:"#1f6fd1", init:"DD", keys:["donald_final"]},
    },
    lobbyScene:"duckstad", scene:"duckstad", sceneTitle:"Duckstad, in zwart-wit",
    slides:[
      {media:"duckstad", kicker:"Vroeg in de ochtend · Duckstad", title:"Paniek in Duckstad!",
       text:"De stad wordt wakker en schrikt zich een hoedje. Alles is grijs: de huizen, de bomen, de lucht. Alle strips kunnen alleen nog in zwart-wit verschijnen. Wie heeft de kleuren gestolen?"},
      {media:"toren", kicker:"Wat we weten", title:"De Kleurentoren is leeg",
       facts:"Alle kleuren van Duckstad komen uit de Kleurentoren\nVannacht zijn alle kleurleidingen leeggelopen\nDe toren is van Dagobert Duck\nEr is één eend die nog wél in kleur is\nVijf verdachten, allemaal met een verhaal"},
      {suspects:true, kicker:"De verdachten", title:"Wie heeft de kleuren?"},
      {rules:true, kicker:"Jullie opdracht", title:"Breng de kleur terug", last:"Allebei klaar? Dan opent het dossier. Wie liet de kleuren verdwijnen, hoe, en waar zijn ze nu?"},
    ],
    dossier:[
      {k:"k1", q:"Koppeling 1 · Wie liet de kleuren verdwijnen?", o:[["jongens", "De Zware Jongens"], ["magica", "Zwarte Magica"], ["guus", "Guus Geluk"], ["dagobert", "Dagobert Duck"], ["donald", "Donald Duck, per ongeluk"]]},
      {k:"k2", q:"Koppeling 2 · Hoe?", o:[["spreuk", "Met de Grote Grijsspreuk"], ["goud", "Door de pot met goud uit de toren te stelen"], ["zuiger", "Met de Zuigmeester 3000 op stand MAX"], ["opkopen", "Door alle kleuren op te kopen"]]},
      {k:"k3", q:"Koppeling 3 · Waar zijn de kleuren nu?", o:[["kluis", "In de kluis van de Bank van Duckstad"], ["vesuvius", "In de grot van Zwarte Magica"], ["kofferbak", "In een stofzuigerzak in een kofferbak"], ["pot", "In de pot goudverf van de Zware Jongens"]]},
    ],
    end:{media:"kofferbak", title:"De kleuren zijn terug!", text:"De volle zak is geleegd in de kleurentank. Duckstad, en alle strips, zijn weer in kleur."},
    solvedPhone:"Hoera! Duckstad is weer in kleur. Kijk op het hoofdscherm voor het hele verhaal.",
  },
};
const C = () => CASES[(S && S.case) || "sporthal"] || CASES.sporthal;
const SUS = () => C().suspects;
const KIND_ICON = {log:"🧾", chat:"💬", mail:"✉️", doc:"📄", video:"🎥", photo:"📷"};
const REASON = {code:"Die code bestaat niet.", name:"Vul je naam in.", full:"Er doen al acht rechercheurs mee.", taken:"Die rol is al gekozen.", started:"Het spel is al begonnen.",
  roles:"Beide rollen moeten gekozen zijn.", busy:"Die verdachte is nog aan het antwoorden.", phase:"Dat kan nu niet.", evidence:"Dat bewijs heb jij niet.",
  limit:"Het maximum aantal vragen voor dit spel is bereikt.", empty:"Typ een vraag of kies een bewijsstuk.", error:"Er ging iets mis. Probeer het nog eens."};

// ---------- session & data ----------
const KEY = "dt-session";
let session = null;
try { session = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { session = null; }
function saveSession(s) { session = s; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch (e) {} }
function toast(msg) {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const t = document.createElement("div"); t.className = "toast"; t.role = "alert"; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 4000);
}
async function rpc(fn, args) {
  if (!sb) throw new Error("Geen verbinding met de database.");
  const {data, error} = await sb.rpc(fn, args);
  if (error) throw new Error("Geen verbinding met de database.");
  return data;
}
async function fn(body) {
  if (!sb) throw new Error("Geen verbinding.");
  const {data, error} = await sb.functions.invoke("detective", {body});
  if (error) throw new Error("De verdachte reageert niet (geen verbinding met de server).");
  return data;
}

let S = null, lastKey = "", channel = null, poll = null, offset = 0, busy = false;
function connect() {
  if (channel && sb) sb.removeChannel(channel);
  if (sb) channel = sb.channel("dt-" + session.code)
    .on("postgres_changes", {event:"*", schema:"public", table:"dt_ticks", filter:`code=eq.${session.code}`}, () => load())
    .subscribe();
  clearInterval(poll); poll = setInterval(() => document.visibilityState === "visible" && load(), 2500);
  load();
}
function stop() { clearInterval(poll); if (channel && sb) sb.removeChannel(channel); channel = null; }
async function load() {
  if (!session) return;
  try {
    const t0 = Date.now();
    const s = await rpc("dt_state", {p_code: session.code, p_token: session.token});
    if (!s) { saveSession(null); S = null; stop(); toast("Dit spel bestaat niet meer."); return render(true); }
    offset = new Date(s.now).getTime() - (t0 + Date.now()) / 2;
    const prev = S; S = s;
    const {now, ...rest} = s; const k = JSON.stringify(rest);
    if (k !== lastKey) { lastKey = k; if (session.role === "host") hostSounds(prev, s); render(); }
  } catch (e) { /* keep the screen; the next poll tries again */ }
}
const left = () => S && S.ends_at ? Math.max(0, (new Date(S.ends_at).getTime() - (Date.now() + offset)) / 1000) : 0;
const mmss = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
const unlocked = k => S && S.unlocked.includes(k);

// ---------- shared rendering helpers ----------
function evidenceBody(e) {
  const media = /^cctv\d?$/.test(e.media || "") ? `<canvas data-cctv="${({cctv2:"atrium", cctv3:"deck", cctv4:"bos", cctv5:"camping", cctv6:"toren"})[e.media] || ""}" aria-label="Bewakingsbeelden"></canvas>` : (e.media && M.scenes[e.media] ? M.scenes[e.media] : "");
  let body;
  if (e.kind === "log") body = `<div class="doc log">${esc(e.body)}</div>`;
  else if (e.kind === "chat") body = `<div class="chatdoc">${e.body.split("\n").map(l => {
    const m = l.match(/^(\S+) \(([^)]*)\): (.*)$/); if (!m) return "";
    return `<div class="m ${m[1] === "Lotte" ? "me" : ""}"><small>${esc(m[1])} · ${esc(m[2])}</small>${esc(m[3])}</div>`; }).join("")}</div>`;
  else if (e.kind === "mail") body = `<div class="doc mail">${esc(e.body)}</div>`;
  else body = e.body ? `<div class="doc">${esc(e.body)}</div>` : "";
  return {media, body};
}
let stopCctv = null;
function mountMedia() {
  if (stopCctv) { stopCctv(); stopCctv = null; }
  const c = $("[data-cctv]"); if (c) stopCctv = M.cctv(c, c.dataset.cctv);
}
function bubbles(msgs, me) {
  return msgs.map(m => m.author === "suspect"
    ? `<div class="bub sbub ${m.breakthrough ? "br" : ""}"><small>${esc(SUS()[m.suspect].name)}${m.breakthrough ? " · doorbraak!" : ""}</small>${esc(m.body)}</div>`
    : `<div class="bub det ${m.author}"><small>${esc(ROLES[m.author].short)}${me && m.author === me ? " (jij)" : ""}</small>${m.body ? esc(m.body) : "<i>legt bewijs op tafel</i>"}${m.evidence ? `<br><span class="ev">📎 ${esc(m.evidence)}</span>` : ""}</div>`).join("");
}
function suspectStatus(id) {
  const keys = SUS()[id].keys, n = keys.filter(unlocked).length;
  if (!n) return {cls:"def", text:"Defensief"};
  return {cls:"open", text: keys.length > 1 && n < keys.length ? `Doorbraak ${n}/${keys.length}` : "Doorbraak ✓"};
}

// ---------- routing ----------
function render(force) {
  if (force) lastKey = "";
  if (!session) { document.body.dataset.case = ""; document.body.dataset.phase = ""; M.sfx.theme = ""; return home(); }
  if (!S) { app.innerHTML = `<div class="center muted">Verbinden…</div>`; return; }
  document.body.dataset.case = S.case || "sporthal"; document.body.dataset.phase = S.phase || ""; M.sfx.theme = S.case === "duckstad" ? "comic" : "";
  if (session.role === "host") host(); else phone();
}

function home() {
  const code = (new URLSearchParams(location.search).get("code") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  if (code) return joinScreen(code);
  app.innerHTML = `<div class="tape"></div><div class="wrap stack">
    <a class="back" href="../">← Alle games</a>
    <div class="hero"><h1>Detective</h1><div class="case">Zes zaken · twee rechercheurs · één hoofdscherm</div>
      <p class="muted" style="font-size:17px;margin:14px 0 0">Twee rechercheurs, elk met hun eigen bewijs, verhoren de verdachten. Die worden gespeeld door AI en praten pas als je ze confronteert met wat niet klopt. Op het hoofdscherm kies je de zaak: <b>Moord in sporthal De Kolk</b>, <b>De Diamanten Kerstpiek</b>, de komische <b>De Blauwe Ster van de Nordlicht</b>, <b>Het Verdwenen Sprookje</b>, de familiezaak <b>Waar is oma Nelleke?</b> of de stripzaak <b>Paniek in Duckstad</b>.</p></div>
    <button class="choice" data-a="host"><span class="ic">📺</span><span><b>Hoofdscherm</b><span class="muted">Open dit op een laptop of tv. Iedereen in de kamer volgt hier de updates, beelden en verhoren, met geluid.</span></span></button>
    <button class="choice" data-a="join"><span class="ic">🕵️</span><span><b>Ik ben rechercheur</b><span class="muted">Open dit op je telefoon. Met twee rechercheurs: kies de Analist of de Ondervrager.</span></span></button>
  </div>`;
}

function joinScreen(code) {
  app.innerHTML = `<div class="tape"></div><div class="wrap stack">
    <a class="back" href="./">← Terug</a>
    <h1 style="font-size:40px;text-transform:uppercase;letter-spacing:.06em;margin-top:8px">Aanmelden</h1>
    <form class="card stack" id="join">
      <div><label class="lbl" for="jc">Code van het hoofdscherm</label><input class="field code" id="jc" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(code || "")}" required></div>
      <div><label class="lbl" for="jn">Je naam</label><input class="field" id="jn" maxlength="20" autocomplete="nickname" required></div>
      <button class="btn primary big block" type="submit">Meld je aan</button>
    </form>
  </div>`;
  (code ? $("#jn") : $("#jc")).focus();
  $("#join").onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector("button"); btn.disabled = true;
    try {
      const r = await rpc("dt_join", {p_code: $("#jc").value, p_name: $("#jn").value, p_token: null});
      if (!r || !r.ok) { toast(REASON[r && r.reason] || "Dat lukte niet."); btn.disabled = false; return; }
      saveSession({role:"player", code: $("#jc").value.toUpperCase().replace(/[^A-Z]/g, ""), token: r.token});
      history.replaceState(null, "", location.pathname);
      S = null; render(true); connect();
    } catch (err) { toast(err.message); btn.disabled = false; }
  };
}

// ===================== big screen =====================
let minutes = 45, aiStatus = null, slide = 0, slideTimer = null, reportAsked = false, freshFeed = 0;
const SLIDES_N = 4;

function host() {
  const s = S;
  if (s.phase === "lobby") hostLobby();
  else if (s.phase === "briefing") hostBriefing();
  else if (s.phase === "solved" || s.phase === "failed") hostEnd();
  else hostRoom();
  mountMedia();
}

const muteBtn = () => `<button class="btn small ghost" data-a="mute" aria-pressed="${M.sfx.muted}">${M.sfx.muted ? "🔇 Geluid uit" : "🔊 Geluid aan"}</button>`;
function hostBar(extra) {
  return `<div class="sbar"><div class="brand"><div><h1>Detective</h1><div class="sub">${esc(C().title)}</div></div></div>
    <div class="row">${extra || ""}<span class="pill">Code <b style="letter-spacing:.12em;color:var(--tape)">${esc(S.code)}</b></span>${muteBtn()}<button class="btn small ghost" data-a="leave">Stoppen</button></div></div>`;
}

function hostLobby() {
  const s = S, byRole = r => s.players.find(p => p.role === r), namesOf = r => s.players.filter(p => p.role === r).map(p => esc(p.name)).join(", ");
  if (aiStatus === null) { aiStatus = "loading"; fn({action:"status"}).then(r => { aiStatus = r && r.ai ? "on" : "off"; render(true); }).catch(() => { aiStatus = "off"; render(true); }); }
  const ready = byRole("A") && byRole("B");
  app.innerHTML = `<div class="tape"></div><div class="screen">${hostBar(aiStatus === "on" ? `<span class="pill ok">AI-verdachten actief</span>` : aiStatus === "off" ? `<span class="pill warn">AI niet ingesteld: standaardteksten</span>` : "")}
    <div style="display:grid;grid-template-columns:1.1fr 1fr;gap:24px;flex:1;align-items:start">
      <div class="card stack" style="padding:24px">
        <div class="spread" style="align-items:flex-start">
          <div><p class="muted" style="margin:0;font-size:19px">Rechercheurs gezocht: minstens één per rol, met meer spelers deel je een rol. Scan de QR-code met je telefoon, of kies <b>Ik ben rechercheur</b> en vul in:</p>
            <div class="joincode" style="margin-top:10px">${esc(s.code)}</div></div>
          <div class="qr" id="qr" aria-label="QR-code om mee te doen"></div>
        </div>
        <div class="slots" style="margin-top:8px">${["A", "B"].map(r => { const p = byRole(r); return `<div class="slot ${p ? "filled" : ""}"><div style="font-size:34px">${ROLES[r].icon}</div><h3>${ROLES[r].name}</h3>
          <p class="muted" style="margin:6px 0 10px;font-size:14px">${C().roles[r]}</p>${p ? `<b style="font-size:20px;color:var(--tape)">${namesOf(r)}</b>` : `<span class="muted">nog vrij</span>`}</div>`; }).join("")}</div>
        ${s.players.filter(p => !p.role).length ? `<p class="muted" style="margin:0">Aangemeld, nog zonder rol: ${s.players.filter(p => !p.role).map(p => esc(p.name)).join(", ")}</p>` : ""}
      </div>
      <div class="stack">
        <div class="card stack"><span class="kicker">Kies de zaak</span>
          <div class="cases">${Object.entries(CASES).map(([id, c]) => `<button class="casebtn" data-a="case" data-c="${id}" aria-pressed="${s.case === id}"><span style="font-size:28px">${c.icon}</span><span><b>${esc(c.title)}</b><small>${esc(c.blurb)}</small></span></button>`).join("")}</div></div>
        <div class="stage compact"><div class="media">${M.scenes[C().lobbyScene]}</div><div class="cap"><h3>${esc(C().file)} · ${esc(C().title)}</h3><p class="muted" style="margin:4px 0 0">${esc(C().blurb)}</p></div></div>
        <div class="card stack"><div class="spread"><span class="kicker">Speeltijd</span>
          <div class="row" role="group" aria-label="Speeltijd">${[30, 45, 60].map(m => `<button class="btn small ${minutes === m ? "primary" : ""}" data-a="minutes" data-m="${m}">${m} min</button>`).join("")}</div></div>
          <button class="btn primary big block" data-a="start" ${ready ? "" : "disabled"}>${ready ? "Start de briefing 🔊" : "Wachten op beide rechercheurs…"}</button></div>
      </div>
    </div></div>`;
  const url = location.origin + location.pathname + "?code=" + s.code;
  try { new QRCode($("#qr"), {text:url, width:170, height:170, colorDark:"#0E1116", colorLight:"#ffffff"}); } catch (e) { $("#qr") && ($("#qr").hidden = true); }
}

function hostBriefing() {
  const sl = C().slides[slide];
  let content;
  if (sl.suspects) content = `<div style="grid-column:1/-1" class="stack"><span class="kicker" style="color:var(--tape)">${sl.kicker}</span><h2>${sl.title}</h2>
    <div style="display:grid;grid-template-columns:repeat(${Object.keys(SUS()).length},1fr);gap:16px;margin-top:10px">${Object.values(SUS()).map(x => `<div class="card scard" style="text-align:center"><div style="width:110px;margin:0 auto">${M.portrait(x.init, x.color)}</div>
      <h3 style="font-size:24px;margin-top:10px">${esc(x.name)}</h3><div class="muted">${esc(x.role)}</div><p style="margin:8px 0 0;font-size:17px">${esc(x.line)}</p></div>`).join("")}</div></div>`;
  else if (sl.rules) content = `<div style="grid-column:1/-1" class="stack"><span class="kicker" style="color:var(--tape)">${sl.kicker}</span><h2>${sl.title}</h2>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-top:8px;font-size:19px">
      <div class="card"><h3 style="font-size:22px">1 · Deel je bewijs</h3><p>De Analist en de Ondervrager zien elk alleen hun eigen dossier. Vertel elkaar wat je hebt, of zet het op dit scherm.</p></div>
      <div class="card"><h3 style="font-size:22px">2 · Verhoor de verdachten</h3><p>Typ je vragen op je telefoon. Verdachten zijn vaag en ontkennen alles, tot je ze een bewijsstuk voorlegt dat hun verhaal onderuithaalt.</p></div>
      <div class="card"><h3 style="font-size:22px">3 · Open samen het dossier</h3><p>${esc(sl.last)}</p></div></div>
    <p class="muted" style="margin:6px 0 0">Jullie hebben ${S.minutes} minuten. Volg de updates, beelden en verhoren hier op het grote scherm.</p></div>`;
  else content = `<div class="media">${M.scenes[sl.media]}</div><div class="stack"><span class="kicker" style="color:var(--tape)">${sl.kicker}</span><h2>${sl.title}</h2>
    ${sl.text ? `<p>${sl.text}</p>` : ""}${sl.facts ? `<div class="facts">${esc(sl.facts).replace(/\n/g, "<br>")}</div>` : ""}</div>`;
  app.innerHTML = `<div class="tape"></div><div class="screen">${hostBar()}
    <div class="brief">${content}</div>
    <div class="spread"><div class="dots">${C().slides.map((_, i) => `<i class="${i === slide ? "on" : ""}"></i>`).join("")}</div>
      <div class="row"><button class="btn" data-a="slide" data-d="-1" ${slide ? "" : "disabled"}>← Vorige</button>
        ${slide < SLIDES_N - 1 ? `<button class="btn" data-a="slide" data-d="1">Volgende →</button>` : ""}
        <button class="btn ${slide === SLIDES_N - 1 ? "primary big" : ""}" data-a="start">Start het onderzoek</button></div></div>
  </div>`;
  clearTimeout(slideTimer);
  if (slide < SLIDES_N - 1) slideTimer = setTimeout(() => { if (S && S.phase === "briefing") { slide++; render(true); } }, 15000);
}

function hostRoom() {
  const s = S, low = left() < 300;
  const feed = s.feed.slice().reverse();
  const lastMsg = s.messages[s.messages.length - 1];
  const thinkingIds = Object.keys(s.thinking || {});
  const liveId = thinkingIds[0] || (lastMsg && lastMsg.suspect);
  const live = liveId ? s.messages.filter(m => m.suspect === liveId).slice(-5) : [];
  const sh = s.showing;
  let stage;
  if (sh) { const {media, body} = evidenceBody(sh);
    stage = `<div class="stage"><div class="media">${media}</div><div class="cap stack"><span class="kicker">Getoond door ${esc(ROLES[sh.by] ? ROLES[sh.by].name : "")} · ${KIND_ICON[sh.kind] || ""} bewijsstuk</span><h3>${esc(sh.title)}</h3>
      ${media ? `<p style="margin:0;font-size:17px">${esc(sh.summary)}</p>` : `<div style="max-height:30vh;overflow:auto">${body}</div>`}</div></div>`;
  } else stage = `<div class="stage"><div class="media">${M.scenes[C().scene]}</div><div class="cap"><h3>${esc(C().sceneTitle)}</h3><p class="muted" style="margin:4px 0 0">Rechercheurs kunnen bewijs op dit scherm zetten via "Toon op hoofdscherm".</p></div></div>`;
  const dossier = s.phase === "dossier";
  app.innerHTML = `<div class="tape"></div><div class="screen fit">
    <div class="sbar"><div class="brand"><div><h1>Detective</h1><div class="sub">${esc(C().title)}</div></div></div>
      <div class="row"><span class="pill">Code <b style="letter-spacing:.12em;color:var(--tape)">${esc(S.code)}</b></span><span class="pill">Doorbraken <b style="color:var(--tape)">${s.unlocked.length}/5</b></span>
        ${dossier ? `<span class="pill warn">DOSSIER GEOPEND</span>` : ""}<span class="timer ${low ? "low" : ""}" data-timer>${mmss(left())}</span>
        ${muteBtn()}<button class="btn small ghost" data-a="leave">Stoppen</button></div></div>
    <div class="sgrid">
      <div class="col"><span class="kicker">Updates</span><div class="feed">${feed.map(f => `<div class="fi ${f.kind} ${f.id > freshFeed - 1 && f.id === feed[0].id ? "fresh" : ""}"><span class="t">${new Date(f.at).toLocaleTimeString("nl-NL", {hour:"2-digit", minute:"2-digit"})}</span><b>${esc(f.title)}</b>${f.body ? `<p>${esc(f.body)}</p>` : ""}</div>`).join("")}</div></div>
      <div class="col">
        ${dossier ? `<div class="card stack" style="text-align:center;padding:26px"><span class="kicker" style="color:var(--tape)">Het slot</span><h2 style="font-size:40px">De rechercheurs leggen hun conclusie vast</h2>
          <p style="font-size:19px;margin:0">Drie koppelingen: ${C().dossier.map(d => esc(d.q.split("· ")[1])).join(" · ")}</p>
          <div class="row" style="justify-content:center">${["A", "B"].map(r => `<span class="pill ${s.submitted.includes(r) ? "ok" : ""}">${ROLES[r].name}: ${s.submitted.includes(r) ? "ingeleverd ✓" : "denkt na…"}</span>`).join("")}</div>
          ${s.result && s.result.good != null ? `<p class="muted" style="margin:0">Vorige poging: ${s.result.good} van 3 koppelingen klopten.</p>` : ""}</div>` : stage}
        <div class="card live"><div class="spread"><span class="kicker">Live verhoor${liveId ? ` · ${esc(SUS()[liveId].name)}` : ""}</span>${thinkingIds.length ? `<span class="thinking">${thinkingIds.map(i => esc(SUS()[i].name.replace(/^dr\. /, "").split(" ")[0])).join(", ")} denkt na…</span>` : ""}</div>
          <div class="msgs">${live.length ? bubbles(live) : `<p class="muted" style="margin:auto;text-align:center">Nog geen verhoren. De rechercheurs ondervragen de verdachten op hun telefoon; de gesprekken verschijnen hier.</p>`}</div></div>
      </div>
      <div class="col"><span class="kicker">Verdachten</span><div class="sus-list">
        ${Object.entries(SUS()).map(([id, x]) => { const st = suspectStatus(id); return `<div class="sus ${thinkingIds.includes(id) ? "talking" : ""}">${M.portrait(x.init, x.color)}<div><b>${esc(x.name)}</b><small>${esc(x.role)}</small><span class="st ${st.cls}">${st.text}</span></div></div>`; }).join("")}
        ${C().unknown ? `<div class="sus unknown">${M.portrait("?", "#3a4250")}<div><b>${unlocked(C().unknown.key) ? esc(C().unknown.name) : esc(C().unknown.pre || "???")}</b><small>${unlocked(C().unknown.key) ? esc(C().unknown.line) : esc(C().unknown.preLine || "Nog niet in beeld")}</small></div></div>` : ""}
      </div>
      ${!dossier ? `<div class="card" style="margin-top:auto"><span class="kicker">Dossier openen</span><div class="row" style="margin-top:8px">${["A", "B"].map(r => `<span class="pill ${s.ready.includes(r) ? "ok" : ""}">${ROLES[r].short} ${s.ready.includes(r) ? "klaar ✓" : "–"}</span>`).join("")}</div></div>` : ""}
      </div>
    </div></div>`;
}

function hostEnd() {
  const s = S, ok = s.phase === "solved";
  if (!s.report && !reportAsked) { reportAsked = true; fn({action:"report", code:s.code, host:session.token}).then(load).catch(() => { reportAsked = false; }); }
  const rep = s.report ? esc(s.report).replace(/^(Conclusie|Reconstructie|Rol van de zaalbeheerder|Hoe het gebeurde|Waar de piek is|Wat er echt gebeurde|Waar Mila is|Wat er gebeurde|Waar het sprookje was|Waar Nelleke was|Waar de kleuren waren|Beoordeling van het team)$/gm, '<span class="h">$1</span>') : "";
  app.innerHTML = `<div class="tape"></div><div class="screen">${hostBar()}
    <div class="verdict ${ok ? "ok" : "no"}">${ok ? "Zaak opgelost" : "Zaak niet opgelost"}</div>
    <div style="display:grid;grid-template-columns:1fr 1.3fr;gap:24px;align-items:start">
      <div class="stack"><div class="stage"><div class="media">${M.scenes[C().end.media]}</div><div class="cap"><h3>${esc(C().end.title)}</h3><p class="muted" style="margin:4px 0 0">${esc(C().end.text)}</p></div></div>
        <div class="card"><span class="kicker">Statistieken</span><p style="margin:8px 0 0;font-size:18px">Doorbraken: <b>${s.unlocked.length}/5</b> · Pogingen bij het dossier: <b>${s.attempts}</b></p></div>
        <button class="btn primary big" data-a="restart">Terug naar de wachtkamer (zelfde rechercheurs)</button></div>
      <div class="stack"><span class="kicker">Eindrapport recherche</span>${s.report ? `<div class="report">${rep}</div>` : `<div class="card"><p class="muted" style="margin:0">Het eindrapport wordt opgesteld…</p></div>`}</div>
    </div></div>`;
}

function hostSounds(prev, s) {
  if (!prev) { freshFeed = s.feed.length ? s.feed[s.feed.length - 1].id + 1 : 0; return; }
  if (prev.phase !== s.phase) {
    if (s.phase === "briefing") { slide = 0; M.sfx.siren(); }
    if (s.phase === "solved") M.sfx.solved();
    if (s.phase === "failed") M.sfx.failed();
    if (s.phase === "lobby") { reportAsked = false; slide = 0; }
  }
  const newFeed = s.feed.filter(f => !prev.feed.some(p => p.id === f.id));
  if (newFeed.length) {
    freshFeed = newFeed[0].id;
    const kinds = newFeed.map(f => f.kind);
    if (kinds.includes("breakthrough")) M.sfx.breakthrough(); else if (kinds.includes("alert")) M.sfx.alarm(); else M.sfx.ping();
  } else if (s.messages.length > prev.messages.length) M.sfx.message();
  if (s.showing && (!prev.showing || prev.showing.key !== s.showing.key)) { if (/^cctv/.test(s.showing.media || "")) M.sfx.static(); else M.sfx.ping(); }
}

// timer, heartbeat, and timed events (tips, end of time) for the big screen
let beat = 0;
setInterval(() => {
  if (!S || !session) return;
  document.querySelectorAll("[data-timer]").forEach(el => { el.textContent = mmss(left()); el.classList.toggle("low", left() < 300); });
  if (session.role !== "host") return;
  if (S.phase === "investigate" || S.phase === "dossier") {
    if (left() < 120 && left() > 0 && ++beat % 2 === 0) M.sfx.heartbeat();
    if (Date.now() % 3000 < 1000) rpc("dt_tick", {p_code: session.code, p_host: session.token}).catch(() => {});
  }
}, 1000);

// ===================== phone =====================
const view = {tab:"verhoren", suspect:null, evidence:null};
const draft = {text:"", evidence:""};
let sending = false;

function phone() {
  const s = S, me = s.me;
  const top = `<div class="ptop"><div class="spread"><span class="kicker">${esc(me.name)}${me.role ? " · " + ROLES[me.role].short : ""}</span>
    <div class="row">${s.ends_at && (s.phase === "investigate" || s.phase === "dossier") ? `<span class="pill" data-timer>${mmss(left())}</span>` : ""}<button class="btn small ghost" data-a="leave">Verlaten</button></div></div></div>`;
  let main = "", tabs = false;
  const late = !me.role && !["lobby", "solved", "failed"].includes(s.phase);
  if (s.phase === "lobby" || late) {
    main = `<div class="stack"><h2 style="font-size:30px;text-transform:uppercase;letter-spacing:.04em">Kies je rol</h2>
      <p class="muted" style="margin:0">${late ? "Het onderzoek is al bezig. Kies een rol en help je collega's: je ziet meteen het bewijs van die rol." : "Elke rol heeft ander bewijs, dus je hebt elkaar nodig. Met meer spelers mag je een rol delen."}</p>
      <div class="rolecards">${["A", "B"].map(r => { const others = s.players.filter(p => p.role === r && p.id !== me.id);
        return `<button class="rolecard" data-a="role" data-r="${r}" aria-pressed="${me.role === r}"><div style="font-size:30px">${ROLES[r].icon}</div><h3>${ROLES[r].name}</h3>
          <p class="muted" style="margin:6px 0 0">${C().roles[r]}</p>${me.role === r ? `<p style="margin:8px 0 0;font-weight:700;color:var(--tape)">Dit ben jij ✓</p>` : ""}${others.length ? `<p style="margin:8px 0 0;font-weight:700">${me.role === r ? "Samen met" : "Gekozen door"} ${others.map(p => esc(p.name)).join(", ")}</p>` : ""}</button>`; }).join("")}</div>
      ${me.role ? `<p class="muted" style="text-align:center;margin:0">Wacht tot het hoofdscherm de briefing start.</p>` : ""}</div>`;
  } else if (s.phase === "briefing") {
    main = `<div class="card bigmsg stack"><div class="e">📺</div><h2 style="font-size:28px">Kijk naar het hoofdscherm</h2><p class="muted" style="margin:0">De briefing loopt. Daarna krijg je hier je dossier.</p></div>
      <div class="card"><span class="kicker">Jouw rol</span><h3 style="font-size:24px;margin-top:4px">${ROLES[me.role].icon} ${ROLES[me.role].name}</h3><p style="margin:6px 0 0">${C().roles[me.role]}</p></div>`;
  } else if (s.phase === "investigate") {
    tabs = true;
    if (view.tab === "verhoren") main = view.suspect ? phoneChat() : phoneSuspects();
    else if (view.tab === "bewijs") main = view.evidence ? phoneEvidenceDetail() : phoneEvidence();
    else main = phoneDossierWait();
  } else if (s.phase === "dossier") {
    main = phoneDossier();
  } else {
    const ok = s.phase === "solved";
    main = `<div class="card bigmsg stack"><div class="e">${ok ? "🏆" : "🗄️"}</div><h2 style="font-size:32px;text-transform:uppercase">${ok ? "Zaak opgelost!" : "Niet opgelost"}</h2>
      <p class="muted" style="margin:0">${ok ? esc(C().solvedPhone) : "Kijk op het hoofdscherm wat er werkelijk gebeurde."} Het eindrapport staat op het hoofdscherm.</p></div>`;
  }
  const chatOpen = s.phase === "investigate" && view.tab === "verhoren" && view.suspect;
  const focusedComposer = document.activeElement && document.activeElement.id === "ask";
  app.innerHTML = `<div class="wrap ${tabs && !chatOpen ? "withtabs" : ""}">${top}${main}</div>${tabs && !chatOpen ? phoneTabs() : ""}`;
  mountMedia();
  if (chatOpen) {
    const ta = $("#ask"); if (ta) { ta.value = draft.text; if (focusedComposer) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
    const sel = $("#askev"); if (sel) sel.value = draft.evidence;
    window.scrollTo(0, document.body.scrollHeight);
  }
}
function phoneTabs() {
  const n = S.evidence.filter(e => e.new).length;
  return `<nav class="tabs" role="tablist">${[["verhoren", "🗂️", "Verhoren"], ["bewijs", "🔎", `Mijn bewijs${n ? ` (+${n})` : ""}`], ["dossier", "📁", "Dossier"]].map(([k, i, l]) =>
    `<button role="tab" aria-selected="${view.tab === k}" data-a="tab" data-t="${k}"><span class="ico">${i}</span>${l}</button>`).join("")}</nav>`;
}
function phoneSuspects() {
  const th = Object.keys(S.thinking || {});
  return `<div class="stack"><h2 style="font-size:26px;text-transform:uppercase">Verdachten</h2>
    <p class="muted" style="margin:0">Tik op een verdachte om te verhoren. Ze worden pas spraakzaam als je ze een bewijsstuk voorlegt dat hun verhaal onderuithaalt.</p>
    <div class="plist">${Object.entries(SUS()).map(([id, x]) => { const st = suspectStatus(id), n = S.messages.filter(m => m.suspect === id).length;
      return `<button class="pitem" data-a="suspect" data-s="${id}">${M.portrait(x.init, x.color)}<span><b>${esc(x.name)}</b><small>${esc(x.role)} · ${esc(x.line)}</small></span>
        <span style="text-align:right"><span class="pill ${st.cls === "open" ? "warn" : ""}">${th.includes(id) ? "praat…" : st.text}</span>${n ? `<small class="muted" style="display:block;margin-top:4px">${n} berichten</small>` : ""}</span></button>`; }).join("")}</div>
    ${C().unknown && unlocked(C().unknown.key) ? `<div class="card"><b>${esc(C().unknown.name)}</b><p class="muted" style="margin:4px 0 0">${esc(C().unknown.phone)}</p></div>` : ""}</div>`;
}
function phoneChat() {
  const id = view.suspect, x = SUS()[id], msgs = S.messages.filter(m => m.suspect === id), thinking = (S.thinking || {})[id];
  return `<div class="stack"><div class="row"><button class="back" data-a="suspect" data-s="">← Verdachten</button></div>
    <div class="pitem" style="cursor:default">${M.portrait(x.init, x.color)}<span><b>${esc(x.name)}</b><small>${esc(x.role)}</small></span><span class="pill">${suspectStatus(id).text}</span></div>
    <div class="chat">${msgs.length ? bubbles(msgs, S.me.role) : `<p class="muted">Stel een vraag, bijvoorbeeld: "Waar was u dinsdagavond tussen negen en half tien?" Of leg een bewijsstuk voor.</p>`}
      ${thinking ? `<p class="thinking">${esc(x.name.replace(/^dr\. /, "").split(" ")[0])} denkt na…</p>` : ""}</div>
    <form class="composer" id="askform">
      <select class="field" id="askev" aria-label="Bewijs voorleggen"><option value="">📎 Geen bewijs voorleggen</option>${S.evidence.map(e => `<option value="${e.key}">📎 ${esc(e.title)}</option>`).join("")}</select>
      <div class="r"><textarea class="field" id="ask" rows="1" maxlength="500" placeholder="Stel je vraag aan ${esc(x.name.replace(/^dr\. /, "").split(" ")[0])}…"></textarea>
        <button class="btn primary" type="submit" ${sending || thinking ? "disabled" : ""}>${sending ? "…" : "Vraag"}</button></div>
    </form></div>`;
}
function phoneEvidence() {
  return `<div class="stack"><h2 style="font-size:26px;text-transform:uppercase">Mijn bewijs</h2>
    <p class="muted" style="margin:0">Alleen jij ziet dit. Vertel je partner wat erin staat, of zet het op het hoofdscherm.</p>
    ${S.evidence.map(e => `<button class="evitem" data-a="evidence" data-k="${e.key}"><span class="ei">${KIND_ICON[e.kind] || "📄"}</span><span><b>${esc(e.title)}</b>${e.new ? `<span class="new">NIEUW</span>` : ""}<small>${esc(e.summary)}</small></span></button>`).join("")}</div>`;
}
function phoneEvidenceDetail() {
  const e = S.evidence.find(x => x.key === view.evidence); if (!e) { view.evidence = null; return phoneEvidence(); }
  const {media, body} = evidenceBody(e);
  return `<div class="stack"><button class="back" data-a="evidence" data-k="">← Mijn bewijs</button>
    <h2 style="font-size:24px">${KIND_ICON[e.kind] || ""} ${esc(e.title)}</h2>${media ? `<div style="border-radius:12px;overflow:hidden">${media.replace("<svg ", '<svg style="width:100%;height:auto;display:block" ')}</div>` : ""}
    <p style="margin:0">${esc(e.summary)}</p>${body}
    <button class="btn primary block" data-a="show" data-k="${e.key}">📺 Toon op hoofdscherm</button>
    <p class="kicker" style="margin:8px 0 0">Voorleggen aan</p>
    <div class="row">${Object.entries(SUS()).map(([id, x]) => `<button class="btn small" data-a="present" data-s="${id}" data-k="${e.key}">${esc(x.name.replace(/^dr\. /, "").split(" ")[0])}</button>`).join("")}</div></div>`;
}
function phoneDossierWait() {
  const mine = S.ready.includes(S.me.role), other = S.me.role === "A" ? "B" : "A";
  return `<div class="stack"><h2 style="font-size:26px;text-transform:uppercase">Dossier</h2>
    <div class="card stack"><p style="margin:0">Denken jullie te weten wat er gebeurd is? Het dossier opent pas als <b>van elke rol iemand</b> op de knop drukt. Daarna leggen jullie tegelijk drie koppelingen vast:</p>
      <ol style="margin:0;padding-left:20px">${C().dossier.map(d => `<li>${esc(d.q.split("· ")[1])}</li>`).join("")}</ol>
      <p class="muted" style="margin:0">Een koppeling telt alleen als iedereen die inlevert goed zit. Je hebt drie pogingen.</p></div>
    <div class="row"><span class="pill ${mine ? "ok" : ""}">Jij: ${mine ? "klaar ✓" : "nog niet"}</span><span class="pill ${S.ready.includes(other) ? "ok" : ""}">${ROLES[other].short}: ${S.ready.includes(other) ? "klaar ✓" : "nog niet"}</span></div>
    <button class="btn ${mine ? "" : "primary"} big block" data-a="ready">${mine ? "Toch nog niet klaar" : "Ik ben klaar: open het dossier"}</button></div>`;
}

function phoneDossier() {
  const s = S, done = s.my_answers;
  if (done) return `<div class="card bigmsg stack"><div class="e">📨</div><h2 style="font-size:26px">Ingeleverd</h2><p class="muted" style="margin:0">Wachten op ${ROLES[s.me.role === "A" ? "B" : "A"].name}… De uitslag verschijnt op het hoofdscherm.</p></div>`;
  return `<form class="stack" id="dossier"><h2 style="font-size:26px;text-transform:uppercase">Het dossier</h2>
    ${s.result && s.result.good != null ? `<div class="card" style="border-color:var(--red)"><b>Vorige poging: ${s.result.good} van 3 koppelingen klopten.</b><p class="muted" style="margin:4px 0 0">Overleg en probeer opnieuw (poging ${s.attempts + 1} van 3).</p></div>` : `<p class="muted" style="margin:0">Overleg gerust, maar ieder vult zelf in. Een koppeling telt alleen als jullie allebei goed zitten.</p>`}
    ${C().dossier.map(d => `<fieldset class="card q" style="border:1px solid var(--line)"><legend class="kicker" style="padding:0 6px">${d.q}</legend>
      ${d.o.map(([v, l]) => `<label class="opt"><input type="radio" name="${d.k}" value="${v}" required> ${esc(l)}</label>`).join("")}</fieldset>`).join("")}
    <button class="btn primary big block" type="submit">Lever mijn conclusie in</button></form>`;
}

// ---------- input ----------
document.addEventListener("input", e => {
  if (e.target.id === "ask") { draft.text = e.target.value; e.target.style.height = "auto"; e.target.style.height = Math.min(120, e.target.scrollHeight) + "px"; }
  if (e.target.id === "askev") draft.evidence = e.target.value;
});
document.addEventListener("change", e => { if (e.target.id === "askev") draft.evidence = e.target.value; });
document.addEventListener("submit", async e => {
  if (e.target.id === "askform") {
    e.preventDefault();
    if (sending) return;
    const text = draft.text.trim(), ev = draft.evidence || null, suspect = view.suspect;
    if (!text && !ev) return toast(REASON.empty);
    sending = true; draft.text = ""; draft.evidence = ""; render(true);
    try {
      const r = await fn({action:"ask", code:session.code, token:session.token, suspect, message:text, evidence:ev});
      if (!r || !r.ok) { toast(REASON[r && r.reason] || "Dat lukte niet."); if (r && r.reason === "busy") { draft.text = text; draft.evidence = ev || ""; } }
    } catch (err) { toast(err.message); draft.text = text; draft.evidence = ev || ""; }
    sending = false; await load(); render(true);
  }
  if (e.target.id === "dossier") {
    e.preventDefault();
    const f = new FormData(e.target), answers = {};
    C().dossier.forEach(d => answers[d.k] = f.get(d.k));
    try { const r = await rpc("dt_dossier_submit", {p_code: session.code, p_token: session.token, p_answers: answers}); if (r && r.ok === false) toast(REASON[r.reason] || "Dat lukte niet."); await load(); }
    catch (err) { toast(err.message); }
  }
});

document.addEventListener("click", async e => {
  const el = e.target.closest("[data-a]"); if (!el) return;
  const a = el.dataset.a;
  M.sfx.unlock();
  if (a === "host") {
    el.disabled = true;
    try { const r = await rpc("dt_new", {}); saveSession({role:"host", code:r.code, token:r.host_token}); S = null; render(true); connect(); }
    catch (err) { toast(err.message); el.disabled = false; }
    return;
  }
  if (a === "join") return joinScreen("");
  if (a === "leave") {
    if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = "Zeker? Tik nogmaals"; setTimeout(() => { el.dataset.sure = ""; el.textContent = session && session.role === "host" ? "Stoppen" : "Verlaten"; }, 3000); return; }
    stop(); saveSession(null); S = null; return render(true);
  }
  if (a === "mute") { M.sfx.muted = !M.sfx.muted; el.textContent = M.sfx.muted ? "🔇 Geluid uit" : "🔊 Geluid aan"; el.setAttribute("aria-pressed", M.sfx.muted); return; }
  if (a === "minutes") { minutes = Number(el.dataset.m); return render(true); }
  if (a === "slide") { slide = Math.max(0, Math.min(SLIDES_N - 1, slide + Number(el.dataset.d))); return render(true); }
  if (a === "tab") { view.tab = el.dataset.t; view.suspect = null; view.evidence = null; window.scrollTo(0, 0); return render(true); }
  if (a === "suspect") { view.suspect = el.dataset.s || null; if (!view.suspect) { draft.text = ""; draft.evidence = ""; } window.scrollTo(0, 0); return render(true); }
  if (a === "evidence") { view.evidence = el.dataset.k || null; window.scrollTo(0, 0); return render(true); }
  if (a === "present") { view.tab = "verhoren"; view.suspect = el.dataset.s; view.evidence = null; draft.evidence = el.dataset.k; return render(true); }
  if (busy) return;
  busy = true;
  try {
    let r;
    if (a === "role") r = await rpc("dt_role", {p_code: session.code, p_token: session.token, p_role: el.dataset.r});
    else if (a === "start") { if (S.phase === "briefing") clearTimeout(slideTimer); r = await rpc("dt_start", {p_code: session.code, p_host: session.token, p_minutes: minutes}); }
    else if (a === "case") r = await rpc("dt_set_case", {p_code: session.code, p_host: session.token, p_case: el.dataset.c});
    else if (a === "restart") { aiStatus = null; r = await rpc("dt_restart", {p_code: session.code, p_host: session.token}); }
    else if (a === "show") { r = await rpc("dt_show", {p_code: session.code, p_token: session.token, p_evidence: el.dataset.k}); if (r && r.ok) toast("Staat op het hoofdscherm."); }
    else if (a === "ready") r = await rpc("dt_dossier_open", {p_code: session.code, p_token: session.token});
    if (r && r.ok === false) toast(REASON[r.reason] || "Dat lukte niet.");
    await load();
  } catch (err) { toast(err.message); }
  busy = false;
});

// ---------- start ----------
if (!sb) app.innerHTML = `<div class="center"><div class="card"><h2>Geen verbinding</h2><p class="muted">De database is niet ingesteld (config.js).</p></div></div>`;
else { render(true); if (session) connect(); }
