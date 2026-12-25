// Detective — pictures, the CCTV "video" and sound, all drawn in the browser (no files needed).
"use strict";
window.DTMedia = (() => {
  // ---------- pictures ----------
  const scenes = {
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
  function cctv(canvas) {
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
