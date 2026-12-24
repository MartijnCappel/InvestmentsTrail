/* Operatie Kerstbanaan — the story, the clues per team and the hints.
   The answers themselves are only checked in the database (supabase/kerstbanaan.sql). */
window.KB = {
  title: "Operatie Kerstbanaan",
  subtitle: "Ontsnapping uit Barabara",
  minutes: 60,

  intro: [
    "Het is vlak voor kerst en de familie Banaan maakt zich op voor het jaarlijkse kerstdiner in Nederland. Vader Banaan en zijn vriendin staan met hun koffers op het vliegveld in het verre land Barabara, klaar om aan boord te stappen.",
    "Plotseling onderbreekt een sirene de gezellige kerstmuziek. Breaking news: generaal-dictator Wouterse heeft zojuist de macht gegrepen in Barabara. Alle grenzen gaan per direct op slot, het luchtruim wordt gesloten en niemand mag het land nog verlaten.",
    "Vanuit een bezemkast op het vliegveld komt een noodoproep van Vader Banaan binnen. Tussen Barabara en Nederland zitten vier veiligheidssloten. Kraak ze samen, en haal Vader op tijd thuis voor het kerstdiner!",
  ],

  teams: {
    barabara: { name: "Barabara", who: "Vader Banaan & zijn vriendin", place: "Vast op het vliegveld van Barabara", color: "#D7263D", icon: "✈️" },
    rotsvast: { name: "Rotsvast", who: "Dochter & schoonzoon", place: "Hij werkt op luchthaven Kipkol, samen actief in de kerk", color: "#2E86AB", icon: "⛪" },
    nekstad:  { name: "Nekstad",  who: "Zoon, vriendin & dochter", place: "Wonen naast luchthaven Nekstad, verslaafd aan Landbal", color: "#1B9E5A", icon: "🏐" },
    kalkwijk: { name: "Kalkwijk", who: "De drie kleinkinderen", place: "Kok, schoonmaker en student, samen in één flat", color: "#E58E1A", icon: "🏢" },
  },
  order: ["barabara", "rotsvast", "nekstad", "kalkwijk"],

  phases: {
    1: { title: "Noodoproep & de Kerklijn", lock: "Slot 1 · Onderduikadres", focus: ["barabara", "rotsvast"],
         problem: "Vader en zijn vriendin moeten direct weg van het vliegveld voordat de soldaten van Wouterse de terminals uitkammen. Maar ze kennen niemand in de hoofdstad.",
         input: { step: "lock1", fields: [{ label: "Code van het onderduikadres", placeholder: "3 cijfers", inputmode: "numeric" }] },
         hints: [
           "Barabara hoort iets via de omroep van het vliegveld. Rotsvast heeft iets waarin je dat kunt opzoeken.",
           "Barabara en Rotsvast moeten overleggen: de drie plaatsnamen staan in het liedboek van de kerk van Rotsvast.",
           "Moria = gezang 4, Bethel = gezang 7, Sion = gezang 1. In de volgorde van de omroep: 471.",
         ] },
    2: { title: "De flat in Kalkwijk & de vrienden van de politie", lock: "Slot 2 · Nieuwe papieren", focus: ["kalkwijk", "barabara"],
         problem: "Wouterse heeft Vader en zijn vriendin op een opsporingslijst gezet. Ze hebben nieuwe identiteitspapieren nodig én iemand die hun naam uit het politiesysteem wist.",
         input: { step: "lock2", fields: [{ label: "Nieuw paspoortnummer", placeholder: "bijv. NL-0000" }] },
         hints: [
           "Kalkwijk werkt in volgorde: schoonmaker (kluiscode) → student (archief) → kok (wachtwoord) → intercom.",
           "De buurvrouw heeft het nummer van het opsporingsbevel nodig. Dat staat op de telefoon van Barabara. Het nieuwe paspoortnummer komt daarna bij Barabara binnen.",
           "Kluiscode 296 → 6-hoog, wachtwoord KOERIER, bevel W-1225. Paspoortnummer: NL-7309.",
         ] },
    3: { title: "Het Landbal-netwerk & de ambassade", lock: "Slot 3 · Ambassadestempel", focus: ["nekstad", "barabara", "kalkwijk"],
         problem: "De nieuwe papieren zijn pas geldig met een stempel van de ambassade. Maar de poort wordt bewaakt door een fanatieke commandant van Wouterse.",
         input: null, waiting: "De poortwachter staat op de telefoon van Barabara. Zodra die opengaat, springt dit slot vanzelf op groen.",
         hints: [
           "Barabara ziet wie de poort bewaakt. Nekstad kan die persoon opzoeken in de Landbal-app.",
           "Kalkwijk heeft het bestelnummer van de catering, Nekstad het wachtwoord. Barabara vult allebei in bij de poortwachter.",
           "Bestelnummer KB-88. Wachtwoord 21197 (finale 1998: 21–19, winnende worp rugnummer 7).",
         ] },
    4: { title: "De geheime vlucht vanaf Kipkol", lock: "Slot 4 · Vluchtplan", focus: ["rotsvast", "nekstad", "kalkwijk", "barabara"],
         problem: "Alle gewone vluchten staan aan de grond. Hoe komen Vader en zijn vriendin fysiek uit Barabara naar Nederland?",
         input: { step: "lock4", fields: [
           { label: "Vluchtnummer", placeholder: "bijv. KC00" },
           { label: "Koers van de veilige corridor", placeholder: "graden", inputmode: "numeric" },
           { label: "Krat", placeholder: "bijv. 1A" } ] },
         hints: [
           "Rotsvast zoekt in het vrachtsysteem van Kipkol de enige vlucht die leeg en zonder tussenstop terugvliegt.",
           "Met dat vluchtnummer zet Nekstad de radar aan, zoekt Kalkwijk het zegel op en vindt Barabara de juiste krat.",
           "Vlucht KC77, koers 315, krat 3B.",
         ] },
    5: { title: "De finale: Wouterse te slim af", lock: "Override-code", focus: ["barabara", "rotsvast", "nekstad", "kalkwijk"],
         problem: "Net als het vliegtuig wil taxiën, schakelt Wouterse de startbaanverlichting uit. Hack de verlichting met de 8-cijferige override-code. Elk team heeft één kwart.",
         input: { step: "lock5", fields: [{ label: "Override-code", placeholder: "8 cijfers", inputmode: "numeric" }] },
         hints: [
           "Elk team heeft twee cijfers op zijn eigen telefoon.",
           "De volgorde is: Barabara, Rotsvast, Nekstad, Kalkwijk.",
           "27 · 68 · 10 · 64 → 27681064.",
         ] },
  },

  // what the laptop says and shows when something happens
  events: {
    start:    { title: "Breaking news", say: "Breaking news. Generaal Wouterse heeft de macht gegrepen in Barabara. Alle grenzen zijn gesloten." },
    lock1:    { title: "Slot 1 open", say: "Snel, naar binnen. Ik ben jullie gids. Hier vinden de soldaten jullie niet." },
    intercom: { title: "Intercom 6-hoog", say: "" },
    police:   { title: "Opsporingsbevel gewist", say: "" },
    lock2:    { title: "Slot 2 open", say: "Uw nieuwe paspoorten zijn geregistreerd. Welkom, meneer en mevrouw Banaan." },
    lock3:    { title: "Slot 3 open", say: "Stempel gezet. De ambassadeur wenst u een veilige reis en fijne kerstdagen." },
    radar:    { title: "Radar Nekstad", say: "" },
    lock4:    { title: "Slot 4 open", say: "Kipkol Cargo zeven zeven, u staat klaar op de startbaan. Wacht op toestemming." },
    escaped:  { title: "Ontsnapt!", say: "Zet de kerstboom maar vast aan, we landen over een uur op Kipkol!" },
  },
};
