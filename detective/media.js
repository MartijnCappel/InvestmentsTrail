// Detective — pictures, the CCTV "video" and sound, all drawn in the browser (no files needed).
"use strict";
window.DTMedia = (() => {
  // ---------- pictures ----------
  const scenes = {
    sprookjesbos: `<svg viewBox="0 0 800 450" role="img" aria-label="Een mistig sprookjesbos bij dageraad, met paddenstoelen en een kronkelpad">
      <defs><linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2338"/><stop offset=".7" stop-color="#4b4a6b"/><stop offset="1" stop-color="#8d7a8f"/></linearGradient></defs>
      <rect width="800" height="450" fill="url(#fsky)"/>
      ${Array.from({length: 9}, (_, i) => `<path d="M${i * 100 - 20} 360 L${i * 100 + 40} ${90 + (i % 3) * 30} L${i * 100 + 100} 360 Z" fill="#1d2b25" opacity="${.55 + (i % 2) * .2}"/>`).join("")}
      ${Array.from({length: 7}, (_, i) => `<rect x="${30 + i * 120}" y="150" width="${14 + (i % 2) * 8}" height="230" fill="#22191a"/>`).join("")}
      <path d="M330 450 C380 400 300 360 400 330 C480 305 430 290 470 270" stroke="#c8b79a" stroke-width="44" fill="none" opacity=".75"/>
      <rect y="300" width="800" height="70" fill="#e5e7eb" opacity=".22"/><rect y="260" width="800" height="40" fill="#e5e7eb" opacity=".12"/>
      ${[[140, 380, 1], [210, 395, .7], [640, 385, 1.2], [700, 400, .8]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-6" y="-4" width="12" height="22" rx="4" fill="#f5f0e6"/><path d="M-26 -2 C-24 -28 24 -28 26 -2 Z" fill="#c2312f"/><circle cx="-10" cy="-12" r="3.5" fill="#fff"/><circle cx="8" cy="-16" r="3" fill="#fff"/><circle cx="14" cy="-6" r="2.5" fill="#fff"/></g>`).join("")}
      <g transform="translate(560 180)"><circle r="10" fill="#e8d9b5"/><circle cx="-4" cy="-2" r="3" fill="#1f2937"/><circle cx="4" cy="-2" r="3" fill="#1f2937"/><path d="M-12 -8 L-6 -14 M12 -8 L6 -14" stroke="#e8d9b5" stroke-width="3"/></g>
      <text x="400" y="70" fill="#f3e9d2" font-family="Special Elite,Courier New,monospace" font-size="30" text-anchor="middle">Sprookjesbos · 06:40</text>
    </svg>`,
    briefje: `<svg viewBox="0 0 800 450" role="img" aria-label="Het briefje bij de Wensput, met paarse inkt en de afdruk van een glitterhoesje">
      <rect width="800" height="450" fill="#3a4a3f"/>
      <ellipse cx="160" cy="380" rx="140" ry="40" fill="#5b6b5f"/><rect x="40" y="250" width="240" height="130" fill="#7d6f63"/>${Array.from({length: 6}, (_, i) => `<rect x="${44 + i * 40}" y="${255 + (i % 2) * 30}" width="36" height="26" fill="#9a8b7d" stroke="#5a4e44"/>`).join("")}
      <path d="M60 250 V150 H260 V250" stroke="#4a3c30" stroke-width="10" fill="none"/><path d="M40 150 L160 90 L280 150 Z" fill="#7a2e2a"/>
      <g transform="translate(520 220) rotate(-6)"><rect x="-190" y="-130" width="380" height="250" fill="#f6efdc"/>
        <text x="-160" y="-60" font-family="Special Elite,Courier New,monospace" font-size="27" fill="#6b21a8">Om twaalf uur</text>
        <text x="-160" y="-15" font-family="Special Elite,Courier New,monospace" font-size="27" fill="#6b21a8"><tspan text-decoration="line-through">verdwijd</tspan> verdwijnt</text>
        <text x="-160" y="30" font-family="Special Elite,Courier New,monospace" font-size="27" fill="#6b21a8">het hele sprookje.</text>
        <rect x="70" y="50" width="90" height="56" rx="12" fill="none" stroke="#c4b5fd" stroke-width="3" stroke-dasharray="3 4"/>${Array.from({length: 16}, (_, i) => `<circle cx="${82 + (i % 4) * 22}" cy="${60 + Math.floor(i / 4) * 12}" r="2" fill="#a78bfa"/>`).join("")}
        <path d="M115 92 c-6 -8 -16 0 0 10 c16 -10 6 -18 0 -10" fill="#f472b6"/></g>
      <rect x="560" y="370" width="210" height="54" fill="#fff" stroke="#111" stroke-width="2"/><text x="574" y="394" font-family="IBM Plex Mono,monospace" font-size="15" fill="#111">BEWIJS #2 · WENSPUT</text><text x="574" y="414" font-family="IBM Plex Mono,monospace" font-size="13" fill="#6b21a8">paarse vulpeninkt</text>
    </svg>`,
    peperkoek: `<svg viewBox="0 0 800 450" role="img" aria-label="Een peperkoekhuisje in het bos; onder een dekentje binnen steken een mandje en een spinnewiel uit">
      <rect width="800" height="450" fill="#2b2433"/><rect y="370" width="800" height="80" fill="#3d3328"/>
      <path d="M220 370 V220 L400 110 L580 220 V370 Z" fill="#b5713b"/><path d="M200 230 L400 100 L600 230" stroke="#f8fafc" stroke-width="18" fill="none" stroke-linejoin="round"/>
      ${Array.from({length: 9}, (_, i) => `<circle cx="${250 + i * 38}" cy="${235 + (i % 2) * 6}" r="9" fill="${["#ef4444", "#22c55e", "#facc15"][i % 3]}"/>`).join("")}
      <path d="M350 370 V320 A50 50 0 0 1 450 320 V370 Z" fill="#5b3a1e"/><rect x="250" y="270" width="70" height="56" fill="#fde68a" opacity=".85"/><rect x="480" y="270" width="70" height="56" fill="#fde68a" opacity=".85"/>
      <path d="M262 312 q22 -22 46 0 Z" fill="#94a3b8"/><circle cx="515" cy="300" r="20" fill="none" stroke="#7c4a24" stroke-width="5"/><path d="M515 280 V320 M495 300 H535" stroke="#7c4a24" stroke-width="3"/>
      <path d="M278 300 q8 -14 16 0" stroke="#7c4a24" stroke-width="3" fill="none"/><rect x="270" y="300" width="32" height="14" rx="4" fill="#a16207"/>
      ${Array.from({length: 14}, (_, i) => `<rect x="${230 + i * 25}" y="${360 - (i % 3) * 4}" width="16" height="10" rx="3" fill="#f8fafc" opacity=".9"/>`).join("")}
      <text x="400" y="70" fill="#F5C518" font-family="Oswald,Arial Narrow,sans-serif" font-size="32" font-weight="700" text-anchor="middle" letter-spacing="3">GEVONDEN!</text>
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
  const portrait = (initials, color) => `<svg viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" rx="16" fill="${color}"/><circle cx="40" cy="31" r="15" fill="rgba(0,0,0,.35)"/><path d="M12 80 C14 58 26 50 40 50 C54 50 66 58 68 80 Z" fill="rgba(0,0,0,.35)"/><text x="40" y="37" text-anchor="middle" font-family="Oswald,Arial Narrow,sans-serif" font-size="15" font-weight="700" fill="#fff">${initials}</text></svg>`;

  // ---------- CCTV clip: the argument at the exit, then the car leaving ----------
  function cctv(canvas, variant) {
    if (variant === "atrium") return cctvAtrium(canvas);
    if (variant === "deck") return cctvDeck(canvas);
    if (variant === "bos") return cctvBos(canvas);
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
  const sfx = {
    unlock() { audio(); },
    siren() { for (let i = 0; i < 4; i++) { tone(660, i * .9, .45, "sawtooth", .05, 880); tone(880, i * .9 + .45, .45, "sawtooth", .05, 660); } },
    ping() { tone(988, 0, .25, "sine", .14); tone(1319, .09, .35, "sine", .1); },
    message() { tone(520, 0, .09, "triangle", .07); },
    breakthrough() { [392, 494, 587, 784].forEach((f, i) => tone(f, i * .08, 1.4, "triangle", .1)); tone(98, 0, 1.6, "sine", .2); },
    alarm() { for (let i = 0; i < 3; i++) tone(440, i * .35, .25, "square", .06); },
    heartbeat() { tone(60, 0, .18, "sine", .35); tone(55, .22, .2, "sine", .28); },
    static() { noise(1.2, .06); },
    solved() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .14, 1.2, "triangle", .12)); },
    failed() { [392, 370, 349, 262].forEach((f, i) => tone(f, i * .3, .9, "sawtooth", .05)); },
    get muted() { return muted; }, set muted(v) { muted = v; },
  };
  return {scenes, portrait, cctv, sfx};
})();
