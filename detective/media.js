// Detective — pictures, the CCTV "video" and sound, all drawn in the browser (no files needed).
"use strict";
window.DTMedia = (() => {
  // ---------- pictures ----------
  // ---------- storybook style for the Sprookjesbos case: warm paper, ink outlines, little towers and cottages ----------
  const INK = "#3a2716";
  const sbDefs = (id) => `<defs>
      <filter id="paper${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .2  0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="multiply"/></filter>
      <filter id="wob${id}"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>
      <radialGradient id="vig${id}" cx="50%" cy="50%" r="70%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1a0c" stop-opacity=".45"/></radialGradient>
    </defs>`;
  const sbFrame = (id) => `<rect width="800" height="450" fill="url(#vig${id})"/><rect x="6" y="6" width="788" height="438" fill="none" stroke="${INK}" stroke-width="3" opacity=".7"/>`;
  const tower = (x, y, s, roof = "#b5412e", wall = "#efe2c4") => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round">
      <rect x="-14" y="-60" width="28" height="60" fill="${wall}"/><path d="M-19 -60 L0 -102 L19 -60 Z" fill="${roof}"/><path d="M0 -102 V-114 L12 -109 L0 -105" fill="#d9a441"/>
      <rect x="-5" y="-48" width="10" height="14" rx="5" fill="#4a3a2a"/><path d="M-14 -20 H14 M-14 -40 H-6 M6 -40 H14" stroke-width="1" opacity=".5"/></g>`;
  const cottage = (x, y, s, roof = "#8f4a2b") => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round">
      <rect x="-30" y="-36" width="60" height="36" fill="#f1e4c6"/><path d="M-30 -36 L-10 -18 M-30 -18 L-10 -36 M10 -36 V0 M-30 -18 H30" stroke-width="1.6" fill="none"/>
      <path d="M-38 -34 Q0 -78 38 -34 Z" fill="${roof}"/><path d="M-26 -46 Q0 -70 26 -46" fill="none" stroke-width="1" opacity=".6"/>
      <rect x="14" y="-22" width="12" height="22" rx="6" fill="#5b3a1e"/><rect x="-24" y="-30" width="11" height="10" fill="#f2c94c"/><rect x="18" y="-62" width="7" height="14" fill="#8a7a6a"/></g>`;
  const ltree = (x, y, s, c = "#4f7a3a") => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="2.2"><path d="M-4 0 Q-2 -30 -6 -40 L6 -40 Q2 -30 4 0 Z" fill="#6b4a2c"/><path d="M0 -96 C26 -96 34 -74 26 -60 C38 -50 26 -32 6 -38 C-2 -30 -26 -32 -28 -48 C-40 -60 -28 -80 -14 -82 C-12 -92 -6 -96 0 -96 Z" fill="${c}"/><path d="M-12 -66 q6 -6 12 0 M6 -54 q6 -6 12 0" fill="none" stroke-width="1.2" opacity=".6"/></g>`;
  const pine = (x, y, s, c = "#35583a") => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="2"><rect x="-3" y="-12" width="6" height="12" fill="#6b4a2c"/><path d="M0 -90 L18 -52 L9 -54 L24 -12 L-24 -12 L-9 -54 L-18 -52 Z" fill="${c}"/></g>`;
  const shroom = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="2"><path d="M-7 0 Q-8 -14 -5 -20 L5 -20 Q8 -14 7 0 Z" fill="#f4ead6"/><path d="M-24 -18 C-22 -42 22 -42 24 -18 Q0 -12 -24 -18 Z" fill="#c2312f"/><g fill="#fff" stroke="none"><circle cx="-10" cy="-28" r="3.5"/><circle cx="7" cy="-32" r="3"/><circle cx="14" cy="-22" r="2.5"/><circle cx="-16" cy="-20" r="2"/></g></g>`;
  const hill = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
  const label = (text, y = 58, size = 30) => `<g><path d="M${400 - text.length * size * .34 - 34} ${y - size + 2} H${400 + text.length * size * .34 + 34} l-14 ${size * .55} l14 ${size * .55} H${400 - text.length * size * .34 - 34} l14 ${-size * .55} Z" fill="#f3e6c6" stroke="${INK}" stroke-width="2.4"/><text x="400" y="${y + 6}" text-anchor="middle" font-family="'IM Fell English SC','IM Fell English',Georgia,serif" font-size="${size}" fill="${INK}">${text}</text></g>`;

  const scenes = {
    duckstad: `<svg viewBox="0 0 800 450" role="img" aria-label="Stripplaatje: een stad met huizen en een hoge toren vol gekleurde buizen, met een grote tekstballon: Waar zijn de kleuren?!">
      <defs><pattern id="dot1" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.2" fill="#000" opacity=".18"/></pattern></defs>
      <rect width="800" height="450" fill="#7cc8f2"/><rect width="800" height="450" fill="url(#dot1)"/>
      <circle cx="120" cy="90" r="46" fill="#ffd400" stroke="#111" stroke-width="5"/>
      ${[[0, 250, 120, "#f26b5b"], [110, 210, 100, "#ffd400"], [200, 270, 90, "#6fcf73"], [520, 230, 110, "#f59e3b"], [620, 190, 90, "#e86aa0"], [700, 260, 100, "#6fa8ff"]].map(([x, y, w, c]) => `<g stroke="#111" stroke-width="5" stroke-linejoin="round"><rect x="${x}" y="${y}" width="${w}" height="${450 - y}" fill="${c}"/><path d="M${x - 8} ${y} L${x + w / 2} ${y - 46} L${x + w + 8} ${y} Z" fill="#c0392b"/>${[0, 1].map(r => [0, 1].map(k => `<rect x="${x + 18 + k * (w / 2 - 6)}" y="${y + 28 + r * 60}" width="${w / 4}" height="32" fill="#fff8d6" stroke-width="4"/>`).join("")).join("")}</g>`).join("")}
      <g stroke="#111" stroke-width="5" stroke-linejoin="round"><rect x="330" y="90" width="140" height="360" fill="#e8e1d0"/><path d="M318 90 L400 20 L482 90 Z" fill="#c0392b"/>
        <path d="M352 450 V110" stroke="#e3342f" stroke-width="16"/><path d="M400 450 V110" stroke="#ffd400" stroke-width="16"/><path d="M448 450 V110" stroke="#1f6fd1" stroke-width="16"/>
        <path d="M352 450 V110 M400 450 V110 M448 450 V110" stroke-width="3" fill="none"/></g>
      <g transform="translate(560 40)"><path d="M0 0 H220 Q236 0 236 16 V86 Q236 102 220 102 H70 L40 132 L46 102 H16 Q0 102 0 86 V16 Q0 0 16 0 Z" fill="#fff" stroke="#111" stroke-width="5"/><text x="118" y="44" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="32" fill="#111">WAAR ZIJN</text><text x="118" y="82" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="32" fill="#e3342f">DE KLEUREN?!</text></g>
      <text x="230" y="170" font-family="Bangers, Impact, sans-serif" font-size="58" fill="#ffd400" stroke="#111" stroke-width="3" transform="rotate(-12 230 170)">SLUUURP!</text>
      <rect x="4" y="4" width="792" height="442" fill="none" stroke="#111" stroke-width="8"/>
    </svg>`,
    toren: `<svg viewBox="0 0 800 450" role="img" aria-label="Stripplaatje van de Kleurentoren: drie dikke kleurbuizen in rood, geel en blauw, met lege kleurmeters">
      <defs><pattern id="dot2" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.2" fill="#000" opacity=".15"/></pattern></defs>
      <rect width="800" height="450" fill="#fff3c4"/><rect width="800" height="450" fill="url(#dot2)"/>
      <g stroke="#111" stroke-width="6" stroke-linejoin="round">
        ${[["#e3342f", 160], ["#ffd400", 400], ["#1f6fd1", 640]].map(([c, x]) => `<rect x="${x - 70}" y="120" width="140" height="210" rx="20" fill="${c}"/><rect x="${x - 40}" y="150" width="80" height="140" rx="10" fill="#fff"/><rect x="${x - 40}" y="270" width="80" height="20" rx="6" fill="${c}"/><path d="M${x} 330 V450" stroke="${c}" stroke-width="30"/><path d="M${x - 15} 330 V450 M${x + 15} 330 V450" stroke-width="4"/><path d="M${x} 120 V60 H${x + 60}" fill="none" stroke="${c}" stroke-width="22"/><circle cx="${x}" cy="220" r="0"/><text x="${x}" y="215" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="34" fill="#111" stroke="none">LEEG!</text>`).join("")}
      </g>
      <g transform="translate(20 20)"><rect width="330" height="50" fill="#ffd400" stroke="#111" stroke-width="5"/><text x="16" y="36" font-family="Bangers, Impact, sans-serif" font-size="30" fill="#111">DE KLEURENTOREN, 06:00</text></g>
      <rect x="4" y="4" width="792" height="442" fill="none" stroke="#111" stroke-width="8"/>
    </svg>`,
    spreuk: `<svg viewBox="0 0 800 450" role="img" aria-label="Een opengeslagen spreukenboek met maanfasen en een tekening van een bloempot">
      <rect width="800" height="450" fill="#3b2a52"/>
      ${Array.from({length: 30}, (_, i) => `<circle cx="${(i * 137) % 800}" cy="${(i * 71) % 450}" r="${1 + i % 3}" fill="#fff" opacity=".6"/>`).join("")}
      <g stroke="#111" stroke-width="5" stroke-linejoin="round"><path d="M80 70 Q240 40 400 80 V410 Q240 370 80 400 Z" fill="#f5e6c4"/><path d="M400 80 Q560 40 720 70 V400 Q560 370 400 410 Z" fill="#f5e6c4"/></g>
      <text x="120" y="130" font-family="Bangers, Impact, sans-serif" font-size="34" fill="#6c3fa0">DE GROTE GRIJSSPREUK</text>
      <text x="120" y="175" font-family="'Special Elite', monospace" font-size="19" fill="#222">Maakt een hele stad grijs.</text>
      <text x="120" y="210" font-family="'Special Elite', monospace" font-size="19" fill="#c0392b">Werkt ALLEEN bij VOLLE MAAN!</text>
      ${[0, 1, 2, 3].map(i => `<g transform="translate(${150 + i * 60} 290)"><circle r="20" fill="#fff8d6" stroke="#111" stroke-width="3"/>${i === 0 ? '<circle r="20" fill="#333"/>' : i === 1 ? '<path d="M0 -20 A20 20 0 0 1 0 20 Z" fill="#333"/>' : i === 2 ? '<path d="M0 -20 A20 20 0 0 0 0 20 A10 20 0 0 1 0 -20 Z" fill="#333"/>' : ''}</g>`).join("")}
      <text x="150" y="345" text-anchor="middle" font-family="'Special Elite', monospace" font-size="15" fill="#222">vannacht</text><text x="330" y="345" text-anchor="middle" font-family="'Special Elite', monospace" font-size="15" fill="#222">nodig</text>
      <g transform="translate(560 250)" stroke="#111" stroke-width="5" stroke-linejoin="round"><path d="M-60 -30 H60 L45 70 H-45 Z" fill="#d9773a"/><rect x="-70" y="-50" width="140" height="24" fill="#c2622a"/><path d="M-10 -50 Q-30 -110 -60 -120 M10 -50 Q30 -100 60 -110" fill="none" stroke="#2e9e4f" stroke-width="6"/></g>
      <text x="560" y="370" text-anchor="middle" font-family="'Special Elite', monospace" font-size="16" fill="#222">bij nieuwe maan: hoed wordt bloempot</text>
    </svg>`,
    potjes: `<svg viewBox="0 0 800 450" role="img" aria-label="Een stripadvertentie met drie potjes kleur, rood, geel en blauw, en een prijsster: 10 cent">
      <defs><pattern id="dot3" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.2" fill="#000" opacity=".15"/></pattern></defs>
      <rect width="800" height="450" fill="#ffe9a8"/><rect width="800" height="450" fill="url(#dot3)"/>
      <text x="400" y="80" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="60" fill="#c0392b" stroke="#111" stroke-width="2.5">NIEUW! KLEURPOTJES!</text>
      ${[["#e3342f", 220, "ROOD"], ["#ffd400", 400, "GEEL"], ["#1f6fd1", 580, "BLAUW"]].map(([c, x, l]) => `<g stroke="#111" stroke-width="5" stroke-linejoin="round"><rect x="${x - 60}" y="170" width="120" height="170" rx="18" fill="${c}"/><rect x="${x - 66}" y="140" width="132" height="36" rx="8" fill="#555"/><rect x="${x - 44}" y="220" width="88" height="56" fill="#fff"/><text x="${x}" y="258" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="28" fill="#111" stroke="none">${l}</text></g>`).join("")}
      <g transform="translate(680 360) rotate(-12)"><path d="${Array.from({length: 24}, (_, i) => { const r = i % 2 ? 46 : 70, a = i * Math.PI / 12; return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join(" ")} Z" fill="#e3342f" stroke="#111" stroke-width="5"/><text y="-4" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="30" fill="#fff">10 CENT</text><text y="24" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="18" fill="#fff">OP = OP!</text></g>
      <text x="40" y="415" font-family="'Special Elite', monospace" font-size="18" fill="#222">Besteld: 04:40 · Gedrukt: 05:12 · Oplage: 1.000.000</text>
      <rect x="4" y="4" width="792" height="442" fill="none" stroke="#111" stroke-width="8"/>
    </svg>`,
    kofferbak: `<svg viewBox="0 0 800 450" role="img" aria-label="Stripplaatje: een open kofferbak van een ouderwetse auto, met een barstende zak waar een regenboog aan kleuren uit spat">
      <defs><pattern id="dot4" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.2" fill="#000" opacity=".15"/></pattern></defs>
      <rect width="800" height="450" fill="#9fe0ff"/><rect width="800" height="450" fill="url(#dot4)"/>
      ${["#e3342f", "#f59e3b", "#ffd400", "#2e9e4f", "#1f6fd1", "#6c3fa0"].map((c, i) => `<path d="M400 250 Q${250 - i * 20} ${40 + i * 10} ${60 + i * 40} ${120 + i * 30}" stroke="${c}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M400 250 Q${550 + i * 20} ${40 + i * 10} ${740 - i * 40} ${120 + i * 30}" stroke="${c}" stroke-width="26" fill="none" stroke-linecap="round"/>`).join("")}
      <g stroke="#111" stroke-width="6" stroke-linejoin="round">
        <path d="M160 330 Q160 260 240 250 H560 Q640 260 640 330 V390 H160 Z" fill="#e3342f"/><path d="M220 250 L250 150 H550 L580 250 Z" fill="#c92a2a"/>
        <path d="M300 270 Q300 190 400 180 Q500 190 500 270 Z" fill="#c8c2b4"/><path d="M370 180 Q400 150 430 180" fill="none"/>
        <circle cx="240" cy="395" r="40" fill="#222"/><circle cx="240" cy="395" r="16" fill="#ccc"/><circle cx="560" cy="395" r="40" fill="#222"/><circle cx="560" cy="395" r="16" fill="#ccc"/>
        <rect x="360" y="320" width="80" height="30" fill="#fff8d6"/>
      </g>
      <text x="400" y="80" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="80" fill="#ffd400" stroke="#111" stroke-width="4">KLEUR!!</text>
      <rect x="4" y="4" width="792" height="442" fill="none" stroke="#111" stroke-width="8"/>
    </svg>`,
    camping: `<svg viewBox="0 0 800 450" role="img" aria-label="Een zonnige Spaanse camping met palmbomen en een camper met openstaande deur; er liggen een leesbril en een puzzel op het tafeltje">
      <defs><linearGradient id="fmsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fa8e0"/><stop offset="1" stop-color="#cfe8f5"/></linearGradient></defs>
      <rect width="800" height="450" fill="url(#fmsky)"/><circle cx="680" cy="80" r="42" fill="#ffd34d"/>
      <path d="M0 250 Q200 230 400 245 T800 240 V300 H0 Z" fill="#2f7fb8"/><path d="M0 290 H800 V450 H0 Z" fill="#e9cf98"/>
      ${[[90, 300, 1], [720, 300, 1.15], [600, 300, .8]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-6 0 Q-2 -90 8 -170 L16 -170 Q8 -90 8 0 Z" fill="#8a5a32"/>${[-60, -20, 25, 70, 130].map(a => `<path d="M12 -170 Q${12 + Math.cos(a * Math.PI / 180) * 50} ${-200 + Math.sin(a * Math.PI / 180) * 20} ${12 + Math.cos(a * Math.PI / 180) * 90} ${-150 + Math.abs(Math.sin(a * Math.PI / 180)) * 30}" stroke="#2f8a3e" stroke-width="16" fill="none" stroke-linecap="round"/>`).join("")}</g>`).join("")}
      <g transform="translate(250 230)">
        <rect x="0" y="40" width="300" height="110" rx="18" fill="#f8f6f1" stroke="#2a2a2a" stroke-width="3"/><path d="M0 60 Q0 0 60 0 H240 Q300 0 300 40 V60 Z" fill="#f8f6f1" stroke="#2a2a2a" stroke-width="3"/>
        <rect x="0" y="100" width="300" height="12" fill="#c2621f"/><rect x="20" y="20" width="90" height="50" rx="8" fill="#9fd0f0" stroke="#2a2a2a" stroke-width="2"/>
        <rect x="190" y="52" width="55" height="98" fill="#3a2a1e" stroke="#2a2a2a" stroke-width="3"/><path d="M245 52 L285 64 V150 L245 150 Z" fill="#f8f6f1" stroke="#2a2a2a" stroke-width="3"/>
        <circle cx="60" cy="152" r="22" fill="#2a2a2a"/><circle cx="60" cy="152" r="9" fill="#aaa"/><circle cx="240" cy="152" r="22" fill="#2a2a2a"/><circle cx="240" cy="152" r="9" fill="#aaa"/>
        <rect x="130" y="18" width="40" height="22" fill="#fff" stroke="#2a2a2a" stroke-width="2"/><text x="150" y="34" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="13" font-weight="700">42</text>
      </g>
      <g transform="translate(610 360)"><rect x="-60" y="-10" width="120" height="10" fill="#c9a26a"/><path d="M-50 0 V40 M50 0 V40" stroke="#8a6a3a" stroke-width="6"/><rect x="-30" y="-20" width="44" height="12" fill="#fff" stroke="#333"/><path d="M-26 -16 h36 M-26 -12 h30" stroke="#333" stroke-width="1"/><g transform="translate(26 -16)" fill="none" stroke="#7a1f5a" stroke-width="2.5"><circle cx="-6" r="6"/><circle cx="8" r="6"/><path d="M0 0 h2"/></g></g>
      <rect x="24" y="20" width="320" height="46" rx="8" fill="#fff" stroke="#c2621f" stroke-width="3"/><text x="184" y="51" text-anchor="middle" font-family="Oswald,Arial Narrow,sans-serif" font-size="24" font-weight="700" fill="#c2621f">CAMPING LOS NARANJOS</text>
    </svg>`,
    losgeld: `<svg viewBox="0 0 800 450" role="img" aria-label="Een losgeldbrief van uitgeknipte krantenletters op een tafel">
      <rect width="800" height="450" fill="#5a3a24"/>${Array.from({length: 9}, (_, i) => `<path d="M0 ${i * 52 + 20} H800" stroke="#4a2e1c" stroke-width="3"/>`).join("")}
      <g transform="translate(400 225) rotate(-3)"><rect x="-260" y="-185" width="520" height="370" fill="#f6f1e4" stroke="#2a2a2a" stroke-width="2"/>
        ${[["WIJ", "HEBBEN", "NELLEKE"], ["50.000", "EURO"], ["OLOF", "WEET", "WEL", "WAAROM"], ["KIN", "OMHOOG"]].map((row, r) => { let x = -230; return row.map((w, wi) => w.split("").map((ch, ci) => { const bg = ["#fff", "#ffe066", "#ffd0d6", "#d6ecff", "#e5e5e5"][(r * 7 + wi * 3 + ci) % 5], fs = 30 + ((r + ci * 3 + wi) % 4) * 6, rot = ((r + ci * 5 + wi) % 7) - 3; const g = `<g transform="translate(${x} ${-110 + r * 80}) rotate(${rot})"><rect x="-2" y="-${fs}" width="${fs * .75}" height="${fs + 8}" fill="${bg}"/><text x="${fs * .35}" y="0" text-anchor="middle" font-family="${["Georgia,serif", "Oswald,sans-serif", "Courier New,monospace", "Arial Black,sans-serif"][(ci + r) % 4]}" font-size="${fs}" font-weight="700" fill="#111">${ch}</text></g>`; x += fs * .72; return g; }).join("") + (() => { x += 22; return ""; })()).join(""); }).join("")}
        <text x="-230" y="160" font-family="'Special Elite',monospace" font-size="18" fill="#7a1020">P.S. Ze vindt onze koffie slap.</text></g>
      <rect x="560" y="388" width="220" height="44" fill="#fff" stroke="#111" stroke-width="2"/><text x="574" y="416" font-family="IBM Plex Mono,monospace" font-size="15" fill="#111">BEWIJS · BRIEF 1</text>
    </svg>`,
    finca: `<svg viewBox="0 0 800 450" role="img" aria-label="Een half verbouwde Spaanse villa met steigers en tulpen, waar een dame met wit haar en een rode jas streng naar drie beteuterde mannen wijst">
      <defs><linearGradient id="fmsky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2a65a"/><stop offset="1" stop-color="#fde2b3"/></linearGradient></defs>
      <rect width="800" height="450" fill="url(#fmsky2)"/><path d="M0 230 Q150 170 300 210 Q480 150 650 200 Q730 180 800 200 V450 H0 Z" fill="#c9a26a"/><path d="M0 330 H800 V450 H0 Z" fill="#d9b98a"/>
      <g transform="translate(180 150)"><rect x="0" y="40" width="300" height="160" fill="#f6efe2" stroke="#6b4a2c" stroke-width="3"/><path d="M-20 44 L150 -10 L320 44 Z" fill="#c2621f" stroke="#6b4a2c" stroke-width="3"/><path d="M150 -10 L320 44 H220 L180 10 Z" fill="#e7d9c4"/>
        <path d="M30 140 V105 A25 25 0 0 1 80 105 V140 Z" fill="#3a5a7a"/><rect x="220" y="80" width="50" height="60" fill="#3a5a7a"/><rect x="125" y="120" width="50" height="80" fill="#6b4a2c"/>
        ${[0, 1, 2, 3].map(i => `<path d="M${200 + i * 30} 0 V200" stroke="#8a8a8a" stroke-width="5"/>`).join("")}${[40, 100, 160].map(y => `<path d="M190 ${y} H300" stroke="#8a8a8a" stroke-width="5"/>`).join("")}
        <text x="150" y="30" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="18" fill="#6b4a2c">Casa Tulipán</text></g>
      ${Array.from({length: 9}, (_, i) => `<g transform="translate(${190 + i * 34} 360)"><path d="M0 0 V-30" stroke="#3f7a3a" stroke-width="3"/><path d="M-8 -30 Q-8 -46 0 -48 Q8 -46 8 -30 Q0 -26 -8 -30 Z" fill="${["#d9443a", "#e8b53a", "#e86aa0"][i % 3]}" transform="rotate(${i % 2 ? 25 : -15} 0 -30)"/></g>`).join("")}
      <g transform="translate(560 330)"><circle cx="0" cy="-92" r="20" fill="#f0c9a4"/><path d="M-22 -92 Q-24 -122 0 -122 Q24 -122 22 -92 Q22 -78 18 -74 L14 -96 Q0 -104 -14 -96 L-18 -74 Q-22 -78 -22 -92 Z" fill="#f3f0ea"/><g fill="none" stroke="#5a2a5a" stroke-width="2.5"><circle cx="-8" cy="-92" r="6"/><circle cx="8" cy="-92" r="6"/></g>
        <path d="M-26 -68 Q0 -76 26 -68 L32 0 H-32 Z" fill="#d93a2a"/><path d="M26 -60 L70 -78" stroke="#d93a2a" stroke-width="12" stroke-linecap="round"/><circle cx="74" cy="-80" r="6" fill="#f0c9a4"/><path d="M-12 0 V40 M12 0 V40" stroke="#333" stroke-width="7"/></g>
      ${[[680, "#6b5a4a"], [720, "#3a4a6a"], [760, "#5a6a3a"]].map(([x, c], i) => `<g transform="translate(${x} ${334 + i * 4}) scale(.85)"><circle cx="0" cy="-92" r="17" fill="#d9a77a"/><path d="M-8 -84 q8 -5 16 0" stroke="#333" stroke-width="2" fill="none" transform="rotate(180 0 -84)"/><circle cx="-6" cy="-95" r="2" fill="#333"/><circle cx="6" cy="-95" r="2" fill="#333"/><path d="M-20 -72 H20 L24 0 H-24 Z" fill="${c}"/><path d="M-10 0 V40 M10 0 V40" stroke="#333" stroke-width="7"/></g>`).join("")}
      <rect x="250" y="22" width="300" height="52" rx="10" fill="#fff" stroke="#c2621f" stroke-width="3"/><text x="400" y="58" text-anchor="middle" font-family="Oswald,Arial Narrow,sans-serif" font-size="30" font-weight="700" fill="#c2621f">BEVRIJD!</text>
    </svg>`,
    sprookjesbos: `<svg viewBox="0 0 800 450" role="img" aria-label="Een sprookjesachtig landschap in de vroege ochtend: glooiende heuvels met torentjes, huisjes, bomen, paddenstoelen en een kronkelpad, met wat mist">
      ${sbDefs("a")}<g filter="url(#papera)">
      <defs><linearGradient id="sbsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7f9a"/><stop offset=".55" stop-color="#e9c9a1"/><stop offset="1" stop-color="#f3e2c0"/></linearGradient></defs>
      <rect width="800" height="450" fill="url(#sbsky)"/>
      <circle cx="660" cy="80" r="26" fill="#f6ecd2" stroke="${INK}" stroke-width="2"/><circle cx="672" cy="74" r="24" fill="#8e95a8"/>
      ${hill("M0 210 Q120 150 230 190 Q330 120 430 180 Q560 110 680 170 Q750 150 800 175 V450 H0 Z", "#9fb07a")}
      ${tower(300, 165, .8, "#3f5f9a")}${tower(330, 172, .6)}${tower(560, 140, .9)}${tower(590, 150, .65, "#3f5f9a")}${tower(118, 175, .55)}
      ${pine(200, 190, .7)}${pine(225, 195, .55)}${pine(470, 170, .7)}${pine(700, 172, .75)}${pine(730, 176, .6)}
      ${hill("M0 300 Q140 230 290 270 Q420 220 520 268 Q650 215 800 250 V450 H0 Z", "#7c9b56")}
      ${cottage(150, 282, .9)}${cottage(640, 262, .8, "#6b3d2a")}${ltree(80, 300, .9)}${ltree(250, 278, .8, "#5f8a3e")}${ltree(560, 270, .85)}${ltree(740, 262, .9, "#5f8a3e")}
      ${hill("M0 370 Q200 320 400 352 Q600 320 800 350 V450 H0 Z", "#5f7f45")}
      <path d="M320 450 C380 410 330 380 410 356 C470 338 440 318 480 300" stroke="${INK}" stroke-width="50" fill="none" stroke-linecap="round"/><path d="M320 450 C380 410 330 380 410 356 C470 338 440 318 480 300" stroke="#d9c095" stroke-width="45" fill="none" stroke-linecap="round"/>
      ${shroom(140, 410, 1.1)}${shroom(200, 425, .8)}${shroom(620, 412, 1.2)}${shroom(690, 430, .85)}${ltree(40, 450, 1.4, "#46703a")}${ltree(770, 450, 1.5, "#46703a")}
      <g opacity=".55"><path d="M0 330 Q200 310 400 330 T800 325 V352 Q600 340 400 352 T0 350 Z" fill="#f6f1e6"/><path d="M0 255 Q250 240 500 258 T800 250 V268 Q550 262 300 270 T0 270 Z" fill="#f6f1e6" opacity=".8"/></g>
      <g transform="translate(520 228)" stroke="${INK}" stroke-width="1.6"><ellipse rx="11" ry="13" fill="#8a6a4a"/><circle cx="-4" cy="-4" r="4" fill="#f6ecd2"/><circle cx="4" cy="-4" r="4" fill="#f6ecd2"/><circle cx="-4" cy="-4" r="1.6" fill="${INK}"/><circle cx="4" cy="-4" r="1.6" fill="${INK}"/></g>
      ${label("Het Sprookjesbos · 06:40")}
      </g>${sbFrame("a")}
    </svg>`,
    briefje: `<svg viewBox="0 0 800 450" role="img" aria-label="Een stenen wensput met een puntdakje in het bos, met daarvoor een briefje in paarse inkt">
      ${sbDefs("b")}<g filter="url(#paperb)">
      <defs><linearGradient id="sbsky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d8aa0"/><stop offset="1" stop-color="#e8cfa6"/></linearGradient></defs>
      <rect width="800" height="450" fill="url(#sbsky2)"/>
      ${pine(40, 330, 1.3)}${pine(110, 320, 1)}${ltree(310, 330, 1.2)}${pine(760, 330, 1.3)}${ltree(690, 320, 1.1, "#5f8a3e")}
      ${hill("M0 320 Q200 290 400 312 Q600 290 800 310 V450 H0 Z", "#6f8f4c")}
      <g transform="translate(190 360)" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
        <path d="M-70 0 V-70 H70 V0 Q0 16 -70 0 Z" fill="#b9a68a"/>${Array.from({length: 8}, (_, i) => `<path d="M${-70 + (i % 4) * 35} ${-70 + Math.floor(i / 4) * 35} h35 v35" fill="none" stroke-width="1.4"/>`).join("")}
        <ellipse cx="0" cy="-70" rx="70" ry="14" fill="#9b8a70"/><ellipse cx="0" cy="-70" rx="56" ry="9" fill="#2a2420"/>
        <path d="M-60 -70 V-160 M60 -70 V-160" stroke-width="8" stroke="#6b4a2c"/><path d="M-60 -70 V-160 M60 -70 V-160" stroke-width="2.4" fill="none"/>
        <path d="M-84 -150 L0 -210 L84 -150 Z" fill="#b5412e"/><path d="M-60 -128 H60" stroke-width="5" stroke="#6b4a2c"/><path d="M0 -128 V-96" stroke-width="1.6"/><path d="M-10 -96 H10 V-80 H-10 Z" fill="#8a6a4a"/>
      </g>
      ${shroom(80, 420, 1)}${shroom(330, 430, .8)}
      <g transform="translate(540 230) rotate(-5)" stroke="${INK}" stroke-width="2.2">
        <path d="M-180 -120 H180 V110 Q170 120 160 108 Q140 122 120 110 H-180 Z" fill="#f6ecd4"/>
        <text x="-150" y="-52" font-family="'IM Fell English',Georgia,serif" font-style="italic" font-size="32" fill="#6b21a8" stroke="none">Om twaalf uur</text>
        <text x="-150" y="-8" font-family="'IM Fell English',Georgia,serif" font-style="italic" font-size="32" fill="#6b21a8" stroke="none"><tspan text-decoration="line-through">verdwijd</tspan> verdwijnt</text>
        <text x="-150" y="36" font-family="'IM Fell English',Georgia,serif" font-style="italic" font-size="32" fill="#6b21a8" stroke="none">het hele sprookje.</text>
        <rect x="64" y="50" width="92" height="52" rx="12" fill="none" stroke="#a78bfa" stroke-width="2.5" stroke-dasharray="3 4"/>${Array.from({length: 16}, (_, i) => `<circle cx="${76 + (i % 4) * 22}" cy="${60 + Math.floor(i / 4) * 11}" r="2" fill="#a78bfa" stroke="none"/>`).join("")}
        <path d="M110 92 c-6 -8 -16 0 0 10 c16 -10 6 -18 0 -10" fill="#f472b6" stroke="none"/>
      </g>
      <g transform="translate(640 400)"><rect x="-100" y="-24" width="200" height="46" fill="#f3e6c6" stroke="${INK}" stroke-width="2"/><text x="0" y="-3" text-anchor="middle" font-family="'IM Fell English SC',Georgia,serif" font-size="16" fill="${INK}">Bewijs #2 · de Wensput</text><text x="0" y="15" text-anchor="middle" font-family="'IM Fell English',Georgia,serif" font-style="italic" font-size="14" fill="#6b21a8">paarse vulpeninkt</text></g>
      </g>${sbFrame("b")}
    </svg>`,
    peperkoek: `<svg viewBox="0 0 800 450" role="img" aria-label="Een peperkoekhuisje met snoepjes in het bos; door de ramen zijn een mandje en een spinnewiel te zien">
      ${sbDefs("c")}<g filter="url(#paperc)">
      <defs><linearGradient id="sbsky3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb4c8"/><stop offset="1" stop-color="#f3dfb6"/></linearGradient></defs>
      <rect width="800" height="450" fill="url(#sbsky3)"/>
      ${pine(70, 330, 1.4)}${ltree(150, 330, 1.2)}${pine(680, 330, 1.3)}${ltree(750, 330, 1.3, "#5f8a3e")}
      ${hill("M0 340 Q200 315 400 330 Q600 315 800 335 V450 H0 Z", "#7c9b56")}
      <g transform="translate(400 372)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round">
        <path d="M-170 0 V-150 H170 V0 Z" fill="#b8733d"/>
        <path d="M-200 -140 L0 -280 L200 -140 Z" fill="#8f4f26"/>${Array.from({length: 6}, (_, i) => `<path d="M${-176 + i * 22} ${-156 - i * 15} L${176 - i * 22} ${-156 - i * 15}" stroke="#f8f3ea" stroke-width="7" fill="none" stroke-linecap="round"/>`).join("")}
        <path d="M-206 -136 Q-180 -120 -160 -138 Q-140 -120 -120 -138 Q-100 -120 -80 -138 Q-60 -120 -40 -138 Q-20 -120 0 -138 Q20 -120 40 -138 Q60 -120 80 -138 Q100 -120 120 -138 Q140 -120 160 -138 Q180 -120 206 -136" fill="#f8f3ea"/>
        ${Array.from({length: 10}, (_, i) => `<circle cx="${-150 + i * 33}" cy="-104" r="9" fill="${["#d9443a", "#4f9a4a", "#e8b53a", "#5a7fc4"][i % 4]}"/>`).join("")}
        <path d="M-40 0 V-62 A40 40 0 0 1 40 -62 V0 Z" fill="#5b3a1e"/><circle cx="26" cy="-34" r="4" fill="#e8b53a"/>
        <rect x="-140" y="-80" width="70" height="54" fill="#f6d97a"/><path d="M-105 -80 V-26 M-140 -53 H-70" stroke-width="3"/>
        <rect x="70" y="-80" width="70" height="54" fill="#f6d97a"/><path d="M105 -80 V-26 M70 -53 H140" stroke-width="3"/>
        <g stroke-width="2"><path d="M-132 -36 h20 l-3 8 h-14 Z" fill="#a16207"/><path d="M-130 -36 q8 -12 16 0" fill="none"/></g>
        <g stroke-width="2"><circle cx="122" cy="-48" r="13" fill="none"/><path d="M122 -61 V-35 M109 -48 H135" stroke-width="1.4"/><path d="M92 -32 L122 -48" /></g>
        ${Array.from({length: 12}, (_, i) => `<rect x="${-160 + i * 27}" y="-14" width="18" height="10" rx="4" fill="#f8f3ea" stroke-width="1.6"/>`).join("")}
        <path d="M-12 -276 l-4 -20 h16 l-2 20" fill="#8a7a6a" stroke-width="2"/>
      </g>
      ${shroom(170, 420, 1.1)}${shroom(620, 425, 1)}${shroom(660, 432, .7)}
      ${label("Gevonden!", 60, 34)}
      </g>${sbFrame("c")}
    </svg>`,
    schip: `<svg viewBox="0 0 800 450" role="img" aria-label="Cruiseschip MS Nordlicht 's nachts op zee">
      <defs><linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071228"/><stop offset="1" stop-color="#1a2d52"/></linearGradient></defs>
      <rect width="800" height="450" fill="url(#nsky)"/>
      <path d="M0 120 C200 60 400 160 800 90" stroke="#5eead4" stroke-width="18" fill="none" opacity=".18"/><path d="M0 150 C250 100 500 190 800 130" stroke="#a78bfa" stroke-width="14" fill="none" opacity=".14"/>
      ${Array.from({length: 50}, (_, i) => `<circle cx="${(i * 131) % 800}" cy="${(i * 47) % 200}" r="1.3" fill="#fff" opacity=".7"/>`).join("")}
      <circle cx="680" cy="70" r="26" fill="#f1f5f9"/>
      <rect y="330" width="800" height="120" fill="#0b1a33"/>
      <path d="M90 300 L700 300 L660 350 L140 350 Z" fill="#f8fafc"/><path d="M140 350 L660 350 L650 362 L150 362 Z" fill="#1e3a8a"/>
      <rect x="180" y="255" width="440" height="45" fill="#e2e8f0"/><rect x="230" y="215" width="330" height="40" fill="#f1f5f9"/><rect x="300" y="180" width="180" height="35" fill="#e2e8f0"/>
      <rect x="410" y="140" width="40" height="40" fill="#1e3a8a"/><rect x="410" y="140" width="40" height="8" fill="#dc2626"/>
      ${Array.from({length: 26}, (_, i) => `<rect x="${195 + i * 16}" y="268" width="9" height="8" fill="${i === 7 ? "#111827" : "#fde68a"}"/>`).join("")}
      ${Array.from({length: 19}, (_, i) => `<rect x="${245 + i * 16}" y="228" width="9" height="8" fill="#fde68a"/>`).join("")}
      ${Array.from({length: 40}, (_, i) => `<rect x="${150 + i * 13}" y="${318}" width="6" height="6" rx="3" fill="#fde68a" opacity=".8"/>`).join("")}
      <text x="560" y="340" fill="#1e3a8a" font-family="Oswald,Arial Narrow,sans-serif" font-size="18" font-weight="700" letter-spacing="3">MS NORDLICHT</text>
      ${Array.from({length: 12}, (_, i) => `<path d="M${i * 70} ${390 + (i % 2) * 14} q18 -8 36 0" stroke="#3b5b8f" stroke-width="3" fill="none"/>`).join("")}
    </svg>`,
    restaurant: `<svg viewBox="0 0 800 450" role="img" aria-label="Het restaurant tijdens de stroomuitval, alleen kaarslicht">
      <rect width="800" height="450" fill="#0c0a12"/><rect y="300" width="800" height="150" fill="#18121f"/>
      <ellipse cx="400" cy="330" rx="260" ry="55" fill="#2a1f33"/><ellipse cx="400" cy="322" rx="250" ry="48" fill="#f3eee1" opacity=".14"/>
      ${[260, 340, 460, 540].map(x => `<rect x="${x - 3}" y="280" width="6" height="30" fill="#f8fafc"/><ellipse cx="${x}" cy="276" rx="6" ry="10" fill="#fbbf24"/><circle cx="${x}" cy="280" r="40" fill="#fbbf24" opacity=".10"/>`).join("")}
      ${[[200, "#f8fafc"], [300, "#cbd5e1"], [500, "#cbd5e1"], [600, "#f8fafc"]].map(([x, c]) => `<circle cx="${x}" cy="230" r="18" fill="#1f1a28"/><circle cx="${x - 6}" cy="226" r="3" fill="${c}"/><circle cx="${x + 6}" cy="226" r="3" fill="${c}"/>`).join("")}
      <circle cx="400" cy="225" r="20" fill="#1f1a28"/><path d="M386 222 q4 -4 8 0 M406 222 q4 -4 8 0" stroke="#fff" stroke-width="2.5" fill="none"/><ellipse cx="400" cy="236" rx="6" ry="8" fill="#fff"/>
      <text x="400" y="80" fill="#fde68a" font-family="Oswald,Arial Narrow,sans-serif" font-size="40" font-weight="700" text-anchor="middle" letter-spacing="4">21:40 · BLACK-OUT</text>
      <text x="400" y="118" fill="#94a3b8" font-family="IBM Plex Mono,monospace" font-size="16" text-anchor="middle">restaurant Aurora · tafel 1</text>
    </svg>`,
    collier: `<svg viewBox="0 0 800 450" role="img" aria-label="Uitvergrote foto van het collier, met het keurmerk 925 op de sluiting">
      <rect width="800" height="450" fill="#1f1b24"/>
      <path d="M150 120 C220 300 480 300 550 120" stroke="#e5e7eb" stroke-width="6" fill="none" stroke-dasharray="2 10" stroke-linecap="round"/>
      ${Array.from({length: 15}, (_, i) => { const t = i / 14, x = 150 + 400 * t, y = 120 + 230 * Math.sin(Math.PI * t) * .78; return `<circle cx="${x}" cy="${y}" r="7" fill="#f8fafc" opacity=".9"/>`; }).join("")}
      <g transform="translate(350 318)"><path d="M0 -34 L28 0 L0 40 L-28 0 Z" fill="#2563eb" stroke="#bfdbfe" stroke-width="3"/><path d="M0 -34 L0 40 M-28 0 L28 0" stroke="#bfdbfe" stroke-width="1.5" opacity=".6"/></g>
      <rect x="138" y="108" width="24" height="16" rx="3" fill="#cbd5e1"/>
      <g transform="translate(640 150)"><circle r="90" fill="#0f0d12" stroke="#fde68a" stroke-width="4"/><rect x="-46" y="-22" width="92" height="44" rx="8" fill="#cbd5e1"/><text y="12" text-anchor="middle" font-family="Special Elite,Courier New,monospace" font-size="34" fill="#334155">925</text><text y="70" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="12" fill="#fde68a">sluiting · 15x</text></g>
      <path d="M162 116 L552 140" stroke="#fde68a" stroke-width="2" stroke-dasharray="6 6"/>
      <rect x="30" y="30" width="250" height="58" fill="#fff" stroke="#111" stroke-width="2"/><text x="44" y="55" font-family="IBM Plex Mono,monospace" font-size="15" fill="#111">FOTO #2114 · 20:58</text><text x="44" y="77" font-family="IBM Plex Mono,monospace" font-size="13" fill="#b91c1c">echt = platina (PT950)</text>
    </svg>`,
    wasserij: `<svg viewBox="0 0 800 450" role="img" aria-label="De wasserij op dek 2: tussen de stapels handdoeken kijken twee ogen naar buiten">
      <rect width="800" height="450" fill="#d9e2ec"/><rect y="360" width="800" height="90" fill="#9fb3c8"/>
      ${[0, 1, 2].map(i => `<g transform="translate(${80 + i * 130} 190)"><rect width="110" height="130" rx="14" fill="#f0f4f8" stroke="#829ab1" stroke-width="4"/><circle cx="55" cy="68" r="38" fill="#bcccdc" stroke="#627d98" stroke-width="5"/><circle cx="55" cy="68" r="22" fill="#9fb3c8"/></g>`).join("")}
      ${Array.from({length: 7}, (_, i) => `<rect x="${500 + (i % 2) * 8}" y="${360 - (i + 1) * 30}" width="200" height="28" rx="10" fill="${["#f8fafc", "#fde68a", "#bae6fd", "#f8fafc", "#fecaca", "#f8fafc", "#bbf7d0"][i]}" stroke="#94a3b8" stroke-width="2"/>`).join("")}
      <ellipse cx="596" cy="244" rx="14" ry="10" fill="#fff"/><ellipse cx="632" cy="244" rx="14" ry="10" fill="#fff"/><circle cx="598" cy="245" r="5" fill="#1f2937"/><circle cx="634" cy="245" r="5" fill="#1f2937"/>
      <path d="M560 255 q55 8 110 0" stroke="#f8fafc" stroke-width="10" fill="none"/>
      <text x="400" y="80" fill="#243b53" font-family="Oswald,Arial Narrow,sans-serif" font-size="34" font-weight="700" text-anchor="middle" letter-spacing="3">WASSERIJ · DEK 2</text>
      <text x="610" y="120" fill="#b91c1c" font-family="Oswald,Arial Narrow,sans-serif" font-size="24" font-weight="700" text-anchor="middle">GEVONDEN!</text><path d="M610 128 L612 200" stroke="#b91c1c" stroke-width="3"/>
    </svg>`,
    rijksmuseum: `<svg viewBox="0 0 800 450" role="img" aria-label="Het museum 's nachts in de sneeuw, met politielicht">
      <defs><linearGradient id="rsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1022"/><stop offset="1" stop-color="#1f2a44"/></linearGradient>
        <radialGradient id="rblue" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3b82f6" stop-opacity=".9"/><stop offset="1" stop-color="#3b82f6" stop-opacity="0"/></radialGradient></defs>
      <rect width="800" height="450" fill="url(#rsky)"/>
      ${Array.from({length: 70}, (_, i) => `<circle cx="${(i * 113) % 800}" cy="${(i * 61) % 330}" r="${i % 4 ? 1.4 : 2.2}" fill="#fff" opacity=".75"/>`).join("")}
      <rect x="0" y="350" width="800" height="100" fill="#e8edf5"/>
      <path d="M150 350 V180 H650 V350 Z" fill="#7a3b2e"/><path d="M150 180 L400 130 L650 180 Z" fill="#5c2b22"/>
      <path d="M180 350 V120 L210 80 L240 120 V350 Z M560 350 V120 L590 80 L620 120 V350 Z" fill="#6b3328"/>
      <path d="M205 80 L210 50 L215 80 Z M585 80 L590 50 L595 80 Z" fill="#c9a227"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${275 + i * 45} 330 V230 a18 18 0 0 1 36 0 V330 Z" fill="${i === 2 || i === 3 ? "#ffd98a" : "#2a1a16"}" opacity="${i === 2 || i === 3 ? ".55" : "1"}"/>`).join("")}
      <text x="400" y="168" fill="#f2e2c4" font-family="Oswald,Arial Narrow,sans-serif" font-size="26" font-weight="700" text-anchor="middle" letter-spacing="8">RIJKSMUSEUM</text>
      <path d="M150 352 H650" stroke="#fff" stroke-width="6"/>
      <path d="M0 380 H800" stroke="#F5C518" stroke-width="10" stroke-dasharray="40 22"/>
      <rect x="40" y="388" width="170" height="50" rx="10" fill="#e9edf5"/><rect x="40" y="406" width="170" height="10" fill="#1e40af"/><rect x="40" y="416" width="170" height="6" fill="#f97316"/>
      <rect x="90" y="378" width="70" height="12" rx="4" fill="#1e3a8a"/><circle cx="100" cy="382" r="70" fill="url(#rblue)" class="blink"/>
    </svg>`,
    vitrine: `<svg viewBox="0 0 800 450" role="img" aria-label="De vitrine in de Eregalerij met de piek, afgezet door de politie">
      <rect width="800" height="450" fill="#2a1f1b"/><rect y="330" width="800" height="120" fill="#4a3529"/>
      ${[0, 1, 2, 3].map(i => `<rect x="${40 + i * 200}" y="40" width="120" height="250" fill="#3b2c25" stroke="#c9a227" stroke-width="3" opacity=".7"/>`).join("")}
      <rect x="300" y="250" width="200" height="100" fill="#1c1411"/>
      <rect x="310" y="90" width="180" height="160" fill="rgba(200,230,255,.10)" stroke="#d8e6f0" stroke-width="3"/>
      <g transform="translate(400 175)"><path d="M0 -60 L14 -18 L58 -18 L22 8 L36 52 L0 26 L-36 52 L-22 8 L-58 -18 L-14 -18 Z" fill="#d4a92a" stroke="#fff3c4" stroke-width="2"/><circle r="11" fill="#2457c5" stroke="#fff" stroke-width="2"/></g>
      <path d="M0 395 L800 360" stroke="#F5C518" stroke-width="14"/><text x="400" y="384" fill="#111" font-family="Arial" font-size="12" font-weight="700" text-anchor="middle" transform="rotate(-2.5 400 384)">POLITIE · NIET BETREDEN · POLITIE · NIET BETREDEN</text>
      <rect x="290" y="20" width="220" height="34" rx="6" fill="#000" opacity=".5"/><text x="400" y="43" fill="#fff" font-family="IBM Plex Mono,monospace" font-size="15" text-anchor="middle">EREGALERIJ · VITRINE EG-01</text>
    </svg>`,
    piekuv: `<svg viewBox="0 0 800 450" role="img" aria-label="UV-foto van de nep-piek: de saffier licht niet op, en in de rand staat het teken KM">
      <rect width="800" height="450" fill="#12051f"/>
      <rect width="800" height="450" fill="#6d28d9" opacity=".18"/>
      <g transform="translate(330 225)"><path d="M0 -150 L35 -45 L145 -45 L55 20 L90 125 L0 65 L-90 125 L-55 20 L-145 -45 L-35 -45 Z" fill="#3b2a55" stroke="#c4b5fd" stroke-width="3"/>
        ${Array.from({length: 26}, (_, i) => { const a = i / 26 * 6.283, r = 60 + (i % 3) * 22; return `<circle cx="${Math.cos(a) * r}" cy="${Math.sin(a) * r * .8}" r="4" fill="#e9d5ff" opacity=".9"/>`; }).join("")}
        <circle r="24" fill="#1e1b4b" stroke="#a5b4fc" stroke-width="3"/><text y="6" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="14" fill="#a5b4fc">glas</text></g>
      <g transform="translate(620 140)"><circle r="78" fill="#000" stroke="#c4b5fd" stroke-width="4"/><text y="18" text-anchor="middle" font-family="Special Elite,Courier New,monospace" font-size="56" fill="#fde68a">KM</text><text y="56" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="12" fill="#c4b5fd">binnenrand · 20x</text></g>
      <path d="M380 210 L548 160" stroke="#c4b5fd" stroke-width="2" stroke-dasharray="6 6"/>
      <rect x="30" y="30" width="230" height="58" fill="#fff" stroke="#111" stroke-width="2"/><text x="44" y="55" font-family="IBM Plex Mono,monospace" font-size="15" fill="#111">BEWIJS #4 · UV 365nm</text><text x="44" y="77" font-family="IBM Plex Mono,monospace" font-size="13" fill="#b91c1c">REPLICA</text>
    </svg>`,
    boom: `<svg viewBox="0 0 800 450" role="img" aria-label="De grote kerstboom in het Atrium, met in de top een doos achter de ster">
      <rect width="800" height="450" fill="#1a1712"/><rect y="390" width="800" height="60" fill="#3b3226"/>
      ${[0, 1, 2, 3, 4].map(i => `<rect x="${60 + i * 160}" y="0" width="30" height="390" fill="#2b241b"/>`).join("")}
      <path d="M400 40 L520 170 H470 L570 280 H500 L610 390 H190 L300 280 H230 L330 170 H280 Z" fill="#1f5134"/>
      ${Array.from({length: 60}, (_, i) => `<circle cx="${400 + Math.sin(i * 1.7) * (40 + i * 3.2)}" cy="${70 + i * 5.2}" r="3.5" fill="${["#fde68a", "#fca5a5", "#93c5fd"][i % 3]}"/>`).join("")}
      <rect x="368" y="60" width="64" height="42" rx="4" fill="#8b6b3a" stroke="#F5C518" stroke-width="3"/><path d="M368 81 H432" stroke="#5a4321" stroke-width="3"/>
      <g transform="translate(400 46)"><path d="M0 -26 L7 -8 L26 -8 L11 4 L17 22 L0 11 L-17 22 L-11 4 L-26 -8 L-7 -8 Z" fill="#fde047"/></g>
      <circle cx="400" cy="81" r="70" fill="none" stroke="#F5C518" stroke-width="4" stroke-dasharray="10 8"/>
      <text x="560" y="70" fill="#F5C518" font-family="Oswald,Arial Narrow,sans-serif" font-size="22" font-weight="700">HIER!</text><path d="M555 64 L475 78" stroke="#F5C518" stroke-width="3"/>
    </svg>`,
    sporthal: `<svg viewBox="0 0 800 450" role="img" aria-label="Sporthal De Kolk 's nachts, met politielicht">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1020"/><stop offset="1" stop-color="#1c2338"/></linearGradient>
        <radialGradient id="blue" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3b82f6" stop-opacity=".9"/><stop offset="1" stop-color="#3b82f6" stop-opacity="0"/></radialGradient>
        <radialGradient id="lamp" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>
      <rect width="800" height="450" fill="url(#sky)"/>
      ${Array.from({length: 40}, (_, i) => `<circle cx="${(i * 97) % 800}" cy="${(i * 53) % 180}" r="${i % 3 ? 1 : 1.6}" fill="#fff" opacity=".6"/>`).join("")}
      <rect x="0" y="330" width="800" height="120" fill="#151a24"/>
      <path d="M90 330 V170 L400 120 L710 170 V330 Z" fill="#2a3142" stroke="#3a4359" stroke-width="3"/>
      <rect x="150" y="215" width="500" height="18" fill="#3a4359"/>
      <text x="400" y="207" fill="#cfd6e6" font-family="Oswald,Arial Narrow,sans-serif" font-size="30" font-weight="700" text-anchor="middle" letter-spacing="6">SPORTHAL DE KOLK</text>
      <rect x="350" y="250" width="100" height="80" fill="#0e1118" stroke="#4a5470" stroke-width="3"/>
      <rect x="180" y="255" width="120" height="40" fill="#1a1f2b"/><rect x="500" y="255" width="120" height="40" fill="#ffd98a" opacity=".25"/>
      <path d="M0 360 H800" stroke="#F5C518" stroke-width="10" stroke-dasharray="40 22"/>
      <text x="400" y="366" fill="#111" font-family="Arial" font-size="11" font-weight="700" text-anchor="middle">POLITIE · NIET BETREDEN · POLITIE · NIET BETREDEN</text>
      <rect x="600" y="372" width="170" height="52" rx="10" fill="#e9edf5"/><rect x="600" y="392" width="170" height="10" fill="#1e40af"/><rect x="600" y="402" width="170" height="6" fill="#f97316"/>
      <rect x="650" y="362" width="70" height="12" rx="4" fill="#1e3a8a"/><circle cx="660" cy="366" r="70" fill="url(#blue)" class="blink"/>
      <circle cx="630" cy="428" r="12" fill="#111"/><circle cx="745" cy="428" r="12" fill="#111"/>
      <path d="M120 330 V250" stroke="#555" stroke-width="5"/><circle cx="120" cy="248" r="7" fill="#ffd98a"/><path d="M60 330 L120 250 L180 330 Z" fill="url(#lamp)"/>
    </svg>`,
    krachthonk: `<svg viewBox="0 0 800 450" role="img" aria-label="De krachthonk, afgezet door de politie, met bewijsnummers op de vloer">
      <rect width="800" height="450" fill="#1d2129"/>
      <rect x="0" y="300" width="800" height="150" fill="#2c313b"/>
      <path d="M0 300 L800 300" stroke="#3a404c" stroke-width="3"/>
      ${[0, 1, 2, 3, 4].map(i => `<rect x="${60 + i * 34}" y="${160 - i * 6}" width="22" height="${140 + i * 6}" rx="3" fill="#3b4250"/>`).join("")}
      <rect x="40" y="290" width="200" height="12" fill="#4a5262"/>
      <rect x="520" y="120" width="230" height="16" fill="#4a5262"/><rect x="530" y="136" width="10" height="164" fill="#4a5262"/><rect x="730" y="136" width="10" height="164" fill="#4a5262"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${548 + i * 30}" y="${200}" width="18" height="${30 + i * 4}" rx="4" fill="#6b7384"/>`).join("")}
      <rect x="548" y="250" width="200" height="8" fill="#4a5262"/>
      <ellipse cx="430" cy="385" rx="150" ry="28" fill="#000" opacity=".25"/>
      <g transform="translate(400 360) rotate(-12)"><rect x="-46" y="-9" width="92" height="18" rx="4" fill="#111"/><rect x="-70" y="-22" width="28" height="44" rx="6" fill="#0b0b0b"/><rect x="42" y="-22" width="28" height="44" rx="6" fill="#0b0b0b"/></g>
      ${[[330, 400, 1], [480, 345, 2], [260, 345, 3]].map(([x, y, n]) => `<g transform="translate(${x} ${y})"><path d="M-14 12 L0 -14 L14 12 Z" fill="#F5C518" stroke="#111" stroke-width="2"/><text y="8" text-anchor="middle" font-family="Arial" font-size="13" font-weight="700" fill="#111">${n}</text></g>`).join("")}
      <path d="M0 70 L800 30" stroke="#F5C518" stroke-width="14"/><text x="400" y="56" fill="#111" font-family="Arial" font-size="12" font-weight="700" text-anchor="middle" transform="rotate(-2.9 400 56)">POLITIE · NIET BETREDEN · POLITIE · NIET BETREDEN · POLITIE</text>
      <rect x="300" y="30" width="200" height="34" rx="6" fill="#000" opacity=".5"/><text x="400" y="53" fill="#fff" font-family="IBM Plex Mono,monospace" font-size="15" text-anchor="middle">KRACHTHONK · PD 03-12</text>
    </svg>`,
    dumbbell: `<svg viewBox="0 0 800 450" role="img" aria-label="Het moordwapen: een dumbbell van 16 kilo met een sticker Iron Core, naast een meetlat">
      <rect width="800" height="450" fill="#d9d4c7"/>
      <rect x="0" y="0" width="800" height="450" fill="url(#grain)" opacity=".2"/>
      <g transform="translate(400 215)"><rect x="-150" y="-20" width="300" height="40" rx="8" fill="#1a1a1a"/><rect x="-250" y="-80" width="110" height="160" rx="18" fill="#111"/><rect x="140" y="-80" width="110" height="160" rx="18" fill="#111"/>
        <text x="-195" y="10" fill="#e5e5e5" font-family="Oswald,Arial Narrow,sans-serif" font-size="44" font-weight="700" text-anchor="middle">16</text><text x="-195" y="40" fill="#e5e5e5" font-family="Arial" font-size="16" text-anchor="middle">KG</text>
        <rect x="-60" y="-16" width="120" height="32" rx="4" fill="#F5C518"/><text x="0" y="6" fill="#111" font-family="Oswald,Arial Narrow,sans-serif" font-size="18" font-weight="700" text-anchor="middle" letter-spacing="2">IRON CORE</text></g>
      <rect x="150" y="360" width="500" height="34" fill="#f5f0e1" stroke="#555"/>${Array.from({length: 26}, (_, i) => `<path d="M${150 + i * 20} 360 v${i % 5 ? 10 : 18}" stroke="#333"/>`).join("")}
      <rect x="40" y="30" width="200" height="60" fill="#fff" stroke="#111" stroke-width="2"/><text x="56" y="56" font-family="IBM Plex Mono,monospace" font-size="15" fill="#111">BEWIJS #1</text><text x="56" y="78" font-family="IBM Plex Mono,monospace" font-size="13" fill="#b91c1c">MOORDWAPEN</text>
    </svg>`,
    contract: `<svg viewBox="0 0 800 450" role="img" aria-label="Een onofficieel huurcontract op naam van R. Dekker, Iron Core Bootcamp">
      <rect width="800" height="450" fill="#2b2f36"/>
      <g transform="rotate(-3 400 225)"><rect x="200" y="30" width="400" height="390" fill="#f4efe2"/>
        <text x="400" y="80" font-family="Special Elite,Courier New,monospace" font-size="22" text-anchor="middle" fill="#222">HUUROVEREENKOMST</text>
        ${["Huurder: R. Dekker", "Iron Core Bootcamp", "Ruimte: krachthonk De Kolk", "Dinsdag 21:00 – 22:30", "€ 250,- contant", "", "Getekend:"].map((l, i) => `<text x="235" y="${130 + i * 32}" font-family="Special Elite,Courier New,monospace" font-size="18" fill="#333">${l}</text>`).join("")}
        <path d="M330 345 c20 -30 40 20 60 -6 s30 -20 50 4" stroke="#1e3a8a" stroke-width="3" fill="none"/>
        <g transform="translate(470 300) rotate(-14)"><rect x="-90" y="-28" width="180" height="56" rx="6" fill="none" stroke="#b91c1c" stroke-width="5"/><text y="10" text-anchor="middle" font-family="Oswald,Arial Narrow,sans-serif" font-size="28" font-weight="700" fill="#b91c1c" letter-spacing="2">VALSE NAAM</text></g></g>
    </svg>`,
  };
  // storybook portraits for the Sprookjesbos suspects (original characters)
  const SBP = {
    ZJ: `<path d="M8 80 C10 64 16 58 24 58 C32 58 38 64 40 80 Z M40 80 C42 64 48 58 56 58 C64 58 70 64 72 80 Z" fill="#c0392b"/><path d="M24 80 C26 60 32 52 40 52 C48 52 54 60 56 80 Z" fill="#e3342f"/><circle cx="24" cy="46" r="9" fill="#f0c4a0"/><circle cx="56" cy="46" r="9" fill="#f0c4a0"/><circle cx="40" cy="38" r="11" fill="#f0c4a0"/><path d="M14 40 h20 M46 40 h20 M28 32 h24" stroke-width="3"/><text x="40" y="22" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="14" fill="#111" stroke="none">3x</text>`,
    ZM: `<path d="M40 8 L46 30 L68 30 L50 44 L57 66 L40 52 L23 66 L30 44 L12 30 L34 30 Z" fill="#6c3fa0"/><path d="M54 14 a12 12 0 1 0 10 18 a9 9 0 1 1 -10 -18 Z" fill="#ffd400"/><path d="M26 70 L60 62" stroke-width="4"/><circle cx="62" cy="61" r="4" fill="#ffd400"/>`,
    GG: `<g fill="#2e9e4f"><circle cx="30" cy="30" r="13"/><circle cx="50" cy="30" r="13"/><circle cx="30" cy="50" r="13"/><circle cx="50" cy="50" r="13"/></g><path d="M40 52 Q44 66 52 74" fill="none" stroke="#2e9e4f" stroke-width="5"/><path d="M40 52 Q44 66 52 74" fill="none"/>`,
    DB: `<g fill="#ffd400"><ellipse cx="40" cy="62" rx="22" ry="7"/><ellipse cx="40" cy="52" rx="22" ry="7"/><ellipse cx="40" cy="42" rx="22" ry="7"/><ellipse cx="40" cy="32" rx="22" ry="7"/></g><text x="40" y="37" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="14" fill="#111" stroke="none">¢</text>`,
    DD: `<path d="M8 50 Q8 14 40 14 Q72 14 72 50 Q72 64 58 64 H34 L22 76 L24 64 Q8 62 8 50 Z" fill="#fff"/><text x="40" y="50" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="26" fill="#1f6fd1" stroke="none">WAK!</text>`,
    OL: `<path d="M14 80 C16 60 26 54 40 54 C54 54 64 60 66 80 Z" fill="#7fb0c9"/><path d="M26 60 l6 8 M44 62 l8 6 M54 72 l-6 6 M20 72 l6 4" stroke="#e86a3a" stroke-width="3"/><circle cx="40" cy="37" r="15" fill="#e6b590"/><path d="M25 33 Q26 18 40 18 Q54 18 55 33 Q50 24 40 25 Q30 24 25 33 Z" fill="#c9c9c9"/><circle cx="34" cy="37" r="5" fill="none" stroke-width="2.6"/><circle cx="46" cy="37" r="5" fill="none" stroke-width="2.6"/><path d="M39 37 h2"/><path d="M34 46 Q40 50 46 46" stroke-width="1.8"/>`,
    LE: `<path d="M14 80 C16 60 26 54 40 54 C54 54 64 60 66 80 Z" fill="#3a2e2a"/><path d="M34 54 L40 70 L46 54 Z" fill="#f3f3f3"/><circle cx="40" cy="38" r="15" fill="#efc6a2"/><path d="M24 36 Q22 16 42 17 Q58 18 56 34 Q50 22 36 26 Q28 28 24 36 Z" fill="#e2c26a"/><circle cx="34" cy="38" r="5" fill="none" stroke-width="1.6"/><circle cx="46" cy="38" r="5" fill="none" stroke-width="1.6"/><path d="M39 38 h2"/><path d="M34 45 Q40 43 46 45" stroke="#c9a24a" stroke-width="2.6"/><path d="M35 49 Q40 53 45 49" stroke-width="1.6"/>`,
    CH: `<path d="M14 80 C16 60 26 54 40 54 C54 54 64 60 66 80 Z" fill="#3f9a6a"/><circle cx="30" cy="66" r="5" fill="#a33fa0" stroke="none"/><circle cx="50" cy="70" r="6" fill="#e86aa0" stroke="none"/><circle cx="42" cy="62" r="3" fill="#3a5ac9" stroke="none"/><path d="M22 44 Q16 20 40 18 Q64 20 58 44 Q62 56 56 60 Q52 46 52 40 L28 40 Q28 50 24 60 Q18 54 22 44 Z" fill="#4a2e22"/><circle cx="40" cy="38" r="14" fill="#f0c4a0"/><path d="M26 34 Q32 22 48 24 Q54 28 54 34 Q44 26 26 34 Z" fill="#4a2e22"/><circle cx="34" cy="38" r="5" fill="none" stroke-width="1.6"/><circle cx="46" cy="38" r="5" fill="none" stroke-width="1.6"/><path d="M39 38 h2"/><path d="M34 46 Q40 51 46 46" stroke-width="1.8"/>`,
    MA: `<path d="M14 80 C16 60 26 54 40 54 C54 54 64 60 66 80 Z" fill="#c9d6dc"/><path d="M34 54 L40 66 L46 54 Z" fill="#6b6a3a"/><path d="M22 40 Q20 18 40 18 Q60 18 58 40 L60 70 Q54 72 52 60 L52 40 L28 40 L28 60 Q26 72 20 70 Z" fill="#d9bb7a"/><circle cx="40" cy="38" r="14" fill="#efc09a"/><path d="M26 34 Q34 22 52 28 Q54 30 54 34 Q42 26 26 34 Z" fill="#d9bb7a"/><circle cx="35" cy="37" r="1.7" fill="#3a2716"/><circle cx="45" cy="37" r="1.7" fill="#3a2716"/><path d="M33 45 Q40 52 47 45 Z" fill="#fff"/>`,
    GS: `<path d="M14 80 C16 60 26 54 40 54 C54 54 64 60 66 80 Z" fill="#3f6b4a"/><circle cx="40" cy="36" r="15" fill="#f0c9a4"/><path d="M26 40 Q28 64 40 66 Q52 64 54 40 Q48 48 40 47 Q32 48 26 40 Z" fill="#f3f0ea"/><path d="M24 28 Q40 8 56 28 L60 30 H20 Z" fill="#6b3d2a"/><circle cx="34" cy="35" r="4" fill="none"/><circle cx="46" cy="35" r="4" fill="none"/><path d="M38 35 h4"/>`,
    BB: `<path d="M14 80 C16 60 26 54 40 54 C54 54 64 60 66 80 Z" fill="#4f7a3a"/><path d="M30 56 V80 M50 56 V80" stroke-width="2"/><circle cx="40" cy="37" r="15" fill="#e6b089"/><circle cx="40" cy="41" r="4" fill="#d9776a"/><path d="M31 46 Q40 42 49 46" stroke-width="3"/><circle cx="34" cy="34" r="1.6" fill="#3a2716"/><circle cx="46" cy="34" r="1.6" fill="#3a2716"/><path d="M23 30 Q40 14 57 30 L62 32 Q40 28 22 32 Z" fill="#8a6a4a"/><path d="M31 29 l6 -2 M43 27 l6 2" stroke-width="1.4"/>`,
    FK: `<path d="M14 80 C16 60 26 54 40 54 C54 54 64 60 66 80 Z" fill="#e7a9c4"/><path d="M28 56 Q40 64 52 56 L50 62 Q40 68 30 62 Z" fill="#c2367a"/><path d="M24 40 Q22 18 40 18 Q58 18 56 40 Q60 52 64 58 Q56 56 54 46" fill="#e8c35a"/><circle cx="40" cy="37" r="14" fill="#f3cfb0"/><path d="M26 32 Q36 20 54 30 Q50 22 40 21 Q28 22 26 32 Z" fill="#e8c35a"/><circle cx="35" cy="37" r="1.6" fill="#3a2716"/><circle cx="45" cy="37" r="1.6" fill="#3a2716"/><path d="M35 44 Q40 48 45 44" stroke-width="1.6"/><rect x="54" y="60" width="10" height="16" rx="2" fill="#a78bfa"/>`,
    IH: `<path d="M14 80 C16 60 26 54 40 54 C54 54 64 60 66 80 Z" fill="#2f4f7a"/><path d="M34 54 L40 66 L46 54" fill="#f3f0ea"/><path d="M24 44 Q20 18 40 18 Q60 18 56 44 Z" fill="#4a3226"/><circle cx="40" cy="37" r="14" fill="#efc6a2"/><path d="M26 34 Q30 20 44 22 Q54 24 55 34 Q46 26 26 34 Z" fill="#4a3226"/><rect x="31" y="33" width="8" height="6" rx="2" fill="none"/><rect x="41" y="33" width="8" height="6" rx="2" fill="none"/><path d="M39 36 h2"/><path d="M36 45 h8" stroke-width="1.6"/>`,
  };
  const COMIC = ["ZJ", "ZM", "GG", "DB", "DD"];
  const portrait = (initials, color) => COMIC.includes(initials)
    ? `<svg viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" rx="16" fill="#fff8d6"/><circle cx="40" cy="40" r="36" fill="${color}" opacity=".22"/><g stroke="#111" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${SBP[initials]}</g><rect x="2" y="2" width="76" height="76" rx="15" fill="none" stroke="#111" stroke-width="4"/></svg>`
    : SBP[initials]
    ? `<svg viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" rx="16" fill="#f1e3c3"/><circle cx="40" cy="40" r="34" fill="${color}" opacity=".18"/><g stroke="#3a2716" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${SBP[initials]}</g><rect x="2" y="2" width="76" height="76" rx="15" fill="none" stroke="#3a2716" stroke-width="2.5"/></svg>`
    : `<svg viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" rx="16" fill="${color}"/><circle cx="40" cy="31" r="15" fill="rgba(0,0,0,.35)"/><path d="M12 80 C14 58 26 50 40 50 C54 50 66 58 68 80 Z" fill="rgba(0,0,0,.35)"/><text x="40" y="37" text-anchor="middle" font-family="Oswald,Arial Narrow,sans-serif" font-size="15" font-weight="700" fill="#fff">${initials}</text></svg>`;

  // ---------- CCTV clip: the argument at the exit, then the car leaving ----------
  function cctv(canvas, variant) {
    if (variant === "atrium") return cctvAtrium(canvas);
    if (variant === "deck") return cctvDeck(canvas);
    if (variant === "bos") return cctvBos(canvas);
    if (variant === "camping") return cctvCamping(canvas);
    if (variant === "toren") return cctvToren(canvas);
    const ctx = canvas.getContext("2d"), W = canvas.width = 640, H = canvas.height = 360;
    let raf = 0, t0 = performance.now();
    const LOOP = 14000;
    function person(x, y, color, arm) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y - 58, 11, 0, 7); ctx.fill();
      ctx.fillRect(x - 10, y - 46, 20, 40);
      ctx.fillRect(x - 9, y - 6, 7, 32); ctx.fillRect(x + 2, y - 6, 7, 32);
      ctx.save(); ctx.translate(x + 10, y - 40); ctx.rotate(arm); ctx.fillRect(0, -3, 26, 6); ctx.restore();
    }
    function frame(now) {
      const t = (now - t0) % LOOP, s = t / 1000;
      ctx.fillStyle = "#3d4440"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#545c57"; ctx.fillRect(0, 230, W, 130);
      ctx.fillStyle = "#2a2f2c"; ctx.fillRect(250, 70, 140, 165); ctx.fillStyle = "#6f7a73"; ctx.fillRect(262, 82, 116, 150);
      ctx.fillStyle = "#c9d1cc"; ctx.font = "bold 16px IBM Plex Mono, monospace"; ctx.fillText("UITGANG", 285, 62);
      let clock;
      if (s < 9) {
        const wob = Math.sin(s * 9) * 0.6;
        person(250, 290, "#1d2321", -0.4 + wob);                  // Peter, gesturing
        person(360, 290, "#26302c", 0.9 + Math.sin(s * 4) * 0.2);  // Monique
        if (s > 7.4) person(360 + (s - 7.4) * 40, 290, "#26302c", 1.2);
        const sec = 7 + Math.floor(s * 50);
        clock = `02-12-2026 20:${String(41 + Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
        ctx.fillStyle = "#c9d1cc"; ctx.font = "14px IBM Plex Mono, monospace"; ctx.fillText("CAM 2", 16, 52);
      } else {
        ctx.fillStyle = "#454c48"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#5c645f"; ctx.fillRect(0, 200, W, 160);
        for (let i = 0; i < 6; i++) { ctx.fillStyle = "#c9d1cc"; ctx.fillRect(i * 120 + 20, 270, 60, 4); }
        const x = -160 + (s - 9) * 190;
        ctx.fillStyle = "#1c2220"; ctx.fillRect(x, 232, 150, 40); ctx.fillRect(x + 25, 210, 90, 28);
        ctx.fillStyle = "#0b0d0c"; ctx.beginPath(); ctx.arc(x + 30, 274, 13, 0, 7); ctx.arc(x + 120, 274, 13, 0, 7); ctx.fill();
        ctx.fillStyle = "#e8e2b0"; ctx.fillRect(x + 146, 240, 8, 10);
        clock = `02-12-2026 20:52:${String(14 + Math.floor((s - 9) * 2)).padStart(2, "0")}`;
        ctx.fillStyle = "#c9d1cc"; ctx.font = "14px IBM Plex Mono, monospace"; ctx.fillText("CAM 4 · PARKEERPLAATS", 16, 52);
      }
      // grain, scanlines, timestamp
      const img = ctx.getImageData(0, 0, W, H), d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 38; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      ctx.putImageData(img, 0, 0);
      ctx.fillStyle = "rgba(0,0,0,.18)"; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
      ctx.fillStyle = "#fff"; ctx.font = "bold 18px IBM Plex Mono, monospace"; ctx.fillText(clock, 16, 30);
      if (Math.floor(s * 2) % 2) { ctx.fillStyle = "#e11d48"; ctx.beginPath(); ctx.arc(W - 30, 26, 7, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#fff"; ctx.fillText("REC", W - 76, 32);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }


  // CCTV clip for the Kerstpiek case: the Atrium tree, someone on the lift at the top
  function cctvAtrium(canvas) {
    const ctx = canvas.getContext("2d"), W = canvas.width = 640, H = canvas.height = 360;
    let raf = 0; const t0 = performance.now(), LOOP = 12000;
    function frame(now) {
      const s = ((now - t0) % LOOP) / 1000;
      ctx.fillStyle = "#363b38"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#4b514d"; ctx.fillRect(0, 300, W, 60);
      ctx.fillStyle = "#24402f"; ctx.beginPath(); ctx.moveTo(300, 30); ctx.lineTo(420, 300); ctx.lineTo(180, 300); ctx.closePath(); ctx.fill();
      const lightsOff = s > 3 && s < 9;
      for (let i = 0; i < 40; i++) { const y = 50 + i * 6.2, x = 300 + Math.sin(i * 1.9) * (i * 2.9); if (lightsOff && y < 120) continue; ctx.fillStyle = "#e8e2b0"; ctx.fillRect(x, y, 3, 3); }
      const lift = Math.min(1, s / 2.5), ly = 290 - lift * 210;
      ctx.fillStyle = "#1f2422"; ctx.fillRect(430, 290, 70, 14); ctx.strokeStyle = "#1f2422"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(465, 290); ctx.lineTo(380 + (1 - lift) * 70, ly + 20); ctx.stroke();
      ctx.fillRect(360 + (1 - lift) * 70, ly + 10, 44, 14);
      const px = 382 + (1 - lift) * 70; ctx.fillStyle = "#121514"; ctx.beginPath(); ctx.arc(px, ly - 18, 7, 0, 7); ctx.fill(); ctx.fillRect(px - 7, ly - 11, 14, 22);
      if (s > 3.5 && s < 8.5) { ctx.save(); ctx.translate(px - 7, ly - 6); ctx.rotate(-1.2 + Math.sin(s * 5) * .2); ctx.fillRect(0, -2, 22, 4); ctx.restore(); }
      const img = ctx.getImageData(0, 0, W, H), d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 40; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      ctx.putImageData(img, 0, 0);
      ctx.fillStyle = "rgba(0,0,0,.18)"; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
      const sec = 5 + Math.floor(s * 38);
      ctx.fillStyle = "#fff"; ctx.font = "bold 18px IBM Plex Mono, monospace"; ctx.fillText(`23-12-2026 02:${String(31 + Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`, 16, 30);
      ctx.font = "14px IBM Plex Mono, monospace"; ctx.fillText("CAM A3 · ATRIUM", 16, 52);
      if (Math.floor(s * 2) % 2) { ctx.fillStyle = "#e11d48"; ctx.beginPath(); ctx.arc(W - 30, 26, 7, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#fff"; ctx.font = "bold 18px IBM Plex Mono, monospace"; ctx.fillText("REC", W - 76, 32);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }


  // CCTV clip for the cruise case: a lady with a poodle throws something overboard
  function cctvDeck(canvas) {
    const ctx = canvas.getContext("2d"), W = canvas.width = 640, H = canvas.height = 360;
    let raf = 0; const t0 = performance.now(), LOOP = 11000;
    function frame(now) {
      const s = ((now - t0) % LOOP) / 1000;
      ctx.fillStyle = "#2f3436"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#454b4d"; ctx.fillRect(0, 220, W, 140);
      ctx.fillStyle = "#1d2224"; ctx.fillRect(0, 205, W, 8); for (let x = 10; x < W; x += 40) ctx.fillRect(x, 205, 5, 40);
      ctx.fillStyle = "#3a4042"; ctx.fillRect(0, 0, W, 205);
      const walk = Math.min(1, s / 3.5), x = 80 + walk * 380, back = s > 7 ? Math.min(1, (s - 7) / 3) : 0, px = x - back * 380;
      ctx.fillStyle = "#151819"; ctx.beginPath(); ctx.moveTo(px - 26, 330); ctx.lineTo(px + 26, 330); ctx.lineTo(px + 10, 250); ctx.lineTo(px - 10, 250); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#cfd4d6"; ctx.beginPath(); ctx.ellipse(px, 248, 22, 10, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#151819"; ctx.beginPath(); ctx.arc(px, 232, 11, 0, 7); ctx.fill();
      ctx.fillStyle = "#e8ecee"; ctx.beginPath(); ctx.arc(px - 22, 268, 9, 0, 7); ctx.arc(px - 30, 262, 6, 0, 7); ctx.fill();
      if (s > 3.6 && s < 5.5) { const k = (s - 3.6) / 1.9; ctx.fillStyle = "#fffbe0"; ctx.beginPath(); ctx.arc(px + 20 + k * 90, 250 - Math.sin(k * 3.1) * 60 + k * 30, 4, 0, 7); ctx.fill(); }
      if (s > 4 && s < 6 && Math.floor(s * 6) % 2) { ctx.fillStyle = "#fff"; ctx.font = "bold 16px IBM Plex Mono, monospace"; ctx.fillText("WAF!", px - 60, 250); }
      const img = ctx.getImageData(0, 0, W, H), d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 42; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      ctx.putImageData(img, 0, 0);
      ctx.fillStyle = "rgba(0,0,0,.18)"; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
      const sec = 12 + Math.floor(s * 14);
      ctx.fillStyle = "#fff"; ctx.font = "bold 18px IBM Plex Mono, monospace"; ctx.fillText(`19-12-2026 21:${String(43 + Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`, 16, 30);
      ctx.font = "14px IBM Plex Mono, monospace"; ctx.fillText("CAM 8-A · ACHTERDEK", 16, 52);
      if (Math.floor(s * 2) % 2) { ctx.fillStyle = "#e11d48"; ctx.beginPath(); ctx.arc(W - 30, 26, 7, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#fff"; ctx.font = "bold 18px IBM Plex Mono, monospace"; ctx.fillText("REC", W - 76, 32);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }


  // CCTV clip for the Sprookjesbos case: infrared, a red-caped figure with a ring light pushes a bed along the path
  function cctvBos(canvas) {
    const ctx = canvas.getContext("2d"), W = canvas.width = 640, H = canvas.height = 360;
    let raf = 0; const t0 = performance.now(), LOOP = 12000;
    function frame(now) {
      const s = ((now - t0) % LOOP) / 1000;
      ctx.fillStyle = "#1c2420"; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 7; i++) { ctx.fillStyle = "#121915"; ctx.fillRect(30 + i * 95, 40, 16 + (i % 2) * 8, 230); ctx.beginPath(); ctx.arc(38 + i * 95, 50, 50, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#4d5a50"; ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(320, 250, 640, 290); ctx.lineTo(640, 340); ctx.quadraticCurveTo(320, 300, 0, 350); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#3b4540"; ctx.fillRect(520, 150, 90, 120); ctx.beginPath(); ctx.moveTo(510, 150); ctx.lineTo(565, 100); ctx.lineTo(620, 150); ctx.fill();
      const x = -120 + (s / LOOP * 1000) * 820, y = 300 - Math.sin(x / 640 * 3.1) * 20;
      ctx.fillStyle = "#8f9b94"; ctx.fillRect(x - 70, y - 22, 66, 12); ctx.beginPath(); ctx.arc(x - 64, y - 26, 6, 0, 7); ctx.fill();
      ctx.fillStyle = "#0b0f0d"; ctx.beginPath(); ctx.arc(x - 66, y - 6, 5, 0, 7); ctx.arc(x - 10, y - 6, 5, 0, 7); ctx.fill();
      ctx.fillStyle = "#606d66"; ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.lineTo(x + 18, y); ctx.lineTo(x - 14, y); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 2, y - 62, 9, 0, 7); ctx.fill();
      ctx.strokeStyle = "#606d66"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 8, y - 40); ctx.lineTo(x + 30, y - 72); ctx.stroke();
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 34, y - 78, 8, 0, 7); ctx.stroke();
      const g = ctx.createRadialGradient(x + 34, y - 78, 2, x + 34, y - 78, 60); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g; ctx.fillRect(x - 30, y - 140, 130, 130);
      if (Math.floor(s * 1.5) % 4 === 0) { ctx.fillStyle = "#e6f0ea"; ctx.beginPath(); ctx.arc(300, 120, 3, 0, 7); ctx.arc(312, 120, 3, 0, 7); ctx.fill(); }
      const img = ctx.getImageData(0, 0, W, H), d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 46; d[i] += n * .8; d[i + 1] += n; d[i + 2] += n * .8; }
      ctx.putImageData(img, 0, 0);
      ctx.fillStyle = "rgba(0,0,0,.2)"; for (let yy = 0; yy < H; yy += 3) ctx.fillRect(0, yy, W, 1);
      const sec = 10 + Math.floor(s * 17);
      ctx.fillStyle = "#e6f0ea"; ctx.font = "bold 18px IBM Plex Mono, monospace"; ctx.fillText(`29-12-2026 03:${String(2 + Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`, 16, 30);
      ctx.font = "14px IBM Plex Mono, monospace"; ctx.fillText("CAM SB-4 · IR · SPROOKJESBOS", 16, 52);
      if (Math.floor(s * 2) % 2) { ctx.fillStyle = "#e11d48"; ctx.beginPath(); ctx.arc(W - 30, 26, 7, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#e6f0ea"; ctx.font = "bold 18px IBM Plex Mono, monospace"; ctx.fillText("REC", W - 76, 32);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }


  // CCTV clip for the family case: barrier camera of a sunny campsite, a white van with a lady in a red coat
  function cctvCamping(canvas) {
    const ctx = canvas.getContext("2d"), W = canvas.width = 640, H = canvas.height = 360;
    let raf = 0; const t0 = performance.now(), LOOP = 12000;
    function frame(now) {
      const s = ((now - t0) % LOOP) / 1000;
      ctx.fillStyle = "#b9d3e0"; ctx.fillRect(0, 0, W, 140); ctx.fillStyle = "#d8c49a"; ctx.fillRect(0, 140, W, H);
      ctx.fillStyle = "#9a9a8a"; ctx.fillRect(0, 210, W, 90);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = "#7a5a3a"; ctx.fillRect(60 + i * 170, 40, 8, 110); ctx.fillStyle = "#3f7a3a"; ctx.beginPath(); ctx.arc(64 + i * 170, 40, 34, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#f2f2ee"; ctx.fillRect(470, 120, 130, 70); ctx.fillStyle = "#555"; ctx.font = "bold 16px IBM Plex Mono, monospace"; ctx.fillText("RECEPCIÓN", 486, 160);
      const open = s > 2 && s < 9; ctx.save(); ctx.translate(430, 230); ctx.rotate(open ? -1.3 : 0); ctx.fillStyle = "#e33"; ctx.fillRect(0, -4, 160, 8); ctx.fillStyle = "#fff"; for (let k = 0; k < 160; k += 40) ctx.fillRect(k + 20, -4, 20, 8); ctx.restore();
      const stop = 280, x = s < 4 ? -200 + s / 4 * (stop + 200) : s < 7 ? stop : stop + (s - 7) * 140;
      ctx.fillStyle = "#f4f4f4"; ctx.fillRect(x, 200, 190, 80); ctx.fillRect(x + 150, 214, 60, 66); ctx.fillStyle = "#9cc4dc"; ctx.fillRect(x + 160, 222, 40, 26);
      ctx.fillStyle = "#c8c8c8"; ctx.font = "12px IBM Plex Sans, sans-serif"; ctx.fillText("…to Mo…", x + 60, 246);
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(x + 40, 282, 14, 0, 7); ctx.arc(x + 165, 282, 14, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffd200"; ctx.fillRect(x + 175, 262, 32, 10); ctx.fillStyle = "#111"; ctx.font = "bold 8px monospace"; ctx.fillText("..-VK-..", x + 177, 270);
      if (s > 4.2 && s < 6.8) { const px = x + 100, py = 250 - Math.min(1, (s - 4.2)) * 6; ctx.fillStyle = "#d93a2a"; ctx.fillRect(px - 8, py - 20, 16, 26); ctx.fillStyle = "#eee"; ctx.beginPath(); ctx.arc(px, py - 28, 8, 0, 7); ctx.fill();
        ctx.strokeStyle = "#d93a2a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px + 6, py - 14); ctx.lineTo(px + 22 + Math.sin(s * 12) * 3, py - 24); ctx.stroke(); }
      const img = ctx.getImageData(0, 0, W, H), d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 30; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      ctx.putImageData(img, 0, 0);
      const sec = 48 * 60 + Math.floor(s * 30);
      ctx.fillStyle = "#fff"; ctx.font = "bold 18px IBM Plex Mono, monospace"; ctx.fillText(`SÁB 07:${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`, 16, 30);
      ctx.font = "14px IBM Plex Mono, monospace"; ctx.fillText("CAM 1 · BARRERA · LOS NARANJOS", 16, 52);
      if (Math.floor(s * 2) % 2) { ctx.fillStyle = "#e11d48"; ctx.beginPath(); ctx.arc(W - 30, 26, 7, 0, 7); ctx.fill(); }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }


  // CCTV clip for the Duckstad case: the colour hall; three burly silhouettes with a pot, then a hose snakes in and the colours drain
  function cctvToren(canvas) {
    const ctx = canvas.getContext("2d"), W = canvas.width = 640, H = canvas.height = 360;
    let raf = 0; const t0 = performance.now(), LOOP = 14000;
    const cols = ["#e3342f", "#ffd400", "#1f6fd1"];
    function frame(now) {
      const s = ((now - t0) % LOOP) / 1000;
      const drain = Math.max(0, Math.min(1, (s - 9) / 3));
      ctx.fillStyle = "#d8d2c4"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#b8b2a4"; ctx.fillRect(0, 280, W, 80);
      cols.forEach((c, i) => { const x = 160 + i * 160; ctx.fillStyle = "#555"; ctx.fillRect(x - 24, 40, 48, 240); ctx.fillStyle = c; ctx.globalAlpha = 1 - drain; ctx.fillRect(x - 18, 46 + 228 * drain, 36, 228 * (1 - drain)); ctx.globalAlpha = 1; });
      if (s > 1 && s < 5.5) { const x = s < 3.5 ? -60 + (s - 1) * 120 : 240 - (s - 3.5) * 200; for (let k = 0; k < 3; k++) { const px = x - k * 46; ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(px, 214, 16, 0, 7); ctx.fill(); ctx.fillRect(px - 20, 230, 40, 56); }
        ctx.fillStyle = "#d4a017"; ctx.fillRect(x + 20, 236, 34, 30); ctx.fillStyle = "#111"; ctx.font = "bold 10px monospace"; ctx.fillText("GOUD", x + 22, 254); }
      if (s > 7) { const len = Math.min(1, (s - 7) / 2); ctx.strokeStyle = "#444"; ctx.lineWidth = 18; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(W + 10, 300);
        for (let t = 0; t <= len; t += .05) ctx.lineTo(W + 10 - t * 340, 300 - Math.sin(t * 9 + s * 3) * 30 - t * 60); ctx.stroke(); }
      const img = ctx.getImageData(0, 0, W, H), d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 34; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      ctx.putImageData(img, 0, 0);
      const t = Math.floor(s < 6 ? 2 * 3600 + 10 * 60 + s * 140 : 3 * 3600 + (s - 6) * 30);
      ctx.fillStyle = "#fff"; ctx.font = "bold 18px IBM Plex Mono, monospace"; ctx.fillText(`0${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`, 16, 30);
      ctx.font = "14px IBM Plex Mono, monospace"; ctx.fillText("KLEURENTOREN · ZAAL 1", 16, 52);
      if (Math.floor(s * 2) % 2) { ctx.fillStyle = "#e11d48"; ctx.beginPath(); ctx.arc(W - 30, 26, 7, 0, 7); ctx.fill(); }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }

  // ---------- sound (Web Audio, made on the fly) ----------
  let ac = null, muted = false;
  const audio = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (ac.state === "suspended") ac.resume(); return ac; };
  function tone(freq, start, dur, type = "sine", vol = .15, to) {
    const a = audio(); if (!a || muted) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + start;
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.linearRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol = .05) {
    const a = audio(); if (!a || muted) return;
    const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = 1800; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start();
  }
  let theme = "";
  const slide = (f1, f2, start, dur, vol = .12) => tone(f1, start, dur, "sine", vol, f2);
  const quack = (start = 0) => { tone(420, start, .16, "sawtooth", .09, 260); tone(840, start, .12, "square", .03, 500); };
  const boing = (start = 0) => { tone(180, start, .5, "sine", .2, 520); tone(520, start + .12, .4, "triangle", .06, 260); };
  const comic = {
    siren() { slide(300, 1400, 0, .7); slide(1400, 300, .75, .7); boing(1.6); quack(2.3); quack(2.55); },
    ping() { boing(); },
    message() { [quack, boing, () => slide(500, 1200, 0, .25, .08), () => slide(1000, 300, 0, .3, .08)][Math.floor(Math.random() * 4)](0); },
    breakthrough() { noise(.25, .1); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .2 + i * .07, .9, "square", .05)); slide(400, 1600, .2, .6, .08); },
    alarm() { for (let i = 0; i < 4; i++) quack(i * .22); },
    static() { noise(.8, .06); slide(1200, 200, .1, .8, .06); },
    solved() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * .12, .5, "square", .06)); boing(1); quack(1.4); quack(1.6); },
    failed() { slide(600, 120, 0, 1.4, .1); quack(1.5); },
  };
  const sfx = {
    get theme() { return theme; }, set theme(v) { theme = v; },
    unlock() { audio(); },
    siren() { if (theme === "comic") return comic.siren(); for (let i = 0; i < 4; i++) { tone(660, i * .9, .45, "sawtooth", .05, 880); tone(880, i * .9 + .45, .45, "sawtooth", .05, 660); } },
    ping() { if (theme === "comic") return comic.ping(); tone(988, 0, .25, "sine", .14); tone(1319, .09, .35, "sine", .1); },
    message() { if (theme === "comic") return comic.message(); tone(520, 0, .09, "triangle", .07); },
    breakthrough() { if (theme === "comic") return comic.breakthrough(); [392, 494, 587, 784].forEach((f, i) => tone(f, i * .08, 1.4, "triangle", .1)); tone(98, 0, 1.6, "sine", .2); },
    alarm() { if (theme === "comic") return comic.alarm(); for (let i = 0; i < 3; i++) tone(440, i * .35, .25, "square", .06); },
    heartbeat() { tone(60, 0, .18, "sine", .35); tone(55, .22, .2, "sine", .28); },
    static() { if (theme === "comic") return comic.static(); noise(1.2, .06); },
    solved() { if (theme === "comic") return comic.solved(); [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .14, 1.2, "triangle", .12)); },
    failed() { if (theme === "comic") return comic.failed(); [392, 370, 349, 262].forEach((f, i) => tone(f, i * .3, .9, "sawtooth", .05)); },
    get muted() { return muted; }, set muted(v) { muted = v; },
  };
  return {scenes, portrait, cctv, sfx};
})();
