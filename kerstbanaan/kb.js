/* Operatie Kerstbanaan — laptop (regiekamer) + 4 team phones, synced through Supabase */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const app = $("#app");
const K = window.KB, T = K.teams;

const CFG = window.KB_CONFIG || {};
if (!CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY) { app.innerHTML = `<div class="center"><div><h2>Nog niet gekoppeld</h2><p class="muted">Vul de Supabase-gegevens in kerstbanaan/config.js in.</p></div></div>`; return; }
const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {auth:{persistSession:false}});

/* ---------- session ---------- */
let session = null;
try { session = JSON.parse(localStorage.getItem("kb-session")); } catch (e) {}
const saveSession = s => { session = s; try { s ? localStorage.setItem("kb-session", JSON.stringify(s)) : localStorage.removeItem("kb-session"); } catch (e) {} };
const urlCode = norm(new URLSearchParams(location.search).get("code") || "");
if (urlCode && (!session || session.code !== urlCode || session.role !== "team")) session = {role:"team", code:urlCode, team:null};

/* ---------- helpers ---------- */
let toastT;
function toast(msg) { let t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); } t.textContent = msg; clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 3800); }
const fmt = s => { const neg = s < 0; s = Math.abs(Math.floor(s)); return (neg ? "+" : "") + String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
function elapsed(g) { if (!g || !g.started_at) return 0; const end = g.finished_at ? new Date(g.finished_at) : new Date(); return (end - new Date(g.started_at)) / 1000; }
function rpc(fn, args) { return sb.rpc(fn, args).then(({data, error}) => { if (error) throw error; return data; }); }
const join = (url, code) => `${url}?code=${code}`;
const baseUrl = () => location.origin + location.pathname;

/* ---------- sound (laptop) ---------- */
let ac = null;
function audioOn() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume && ac.resume(); } catch (e) {} }
function tone(freq, start, dur, type = "sine", vol = .18) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, ac.currentTime + start); g.gain.linearRampToValueAtTime(vol, ac.currentTime + start + .02); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + start + dur);
  o.connect(g).connect(ac.destination); o.start(ac.currentTime + start); o.stop(ac.currentTime + start + dur + .05);
}
const SND = {
  siren: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 620 : 880, i * .45, .42, "sawtooth", .08); },
  chime: () => { [659, 784, 1047].forEach((f, i) => tone(f, i * .12, .5, "triangle", .2)); },
  ping:  () => { tone(1175, 0, .25, "sine", .15); tone(1568, .12, .3, "sine", .12); },
  wrong: () => { tone(220, 0, .25, "square", .08); tone(165, .2, .35, "square", .08); },
  jingle: () => { // Jingle Bells (public domain)
    const N = {E:659, G:784, C:523, D:587, F:698}; const seq = "E E E . E E E . E G C D E . . . F F F F F E E E E D D E D . G .";
    let t = 0; seq.split(" ").forEach(n => { if (n !== ".") tone(N[n], t, .3, "triangle", .16); t += .24; });
  },
  plane: () => { if (!ac) return; const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.min(1, i / 30000) * Math.max(0, 1 - i / d.length);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = "lowpass"; f.frequency.value = 500; g.gain.value = .35; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(); },
};
function speak(text) {
  if (!text || !("speechSynthesis" in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = "nl-NL"; u.rate = 1; const v = speechSynthesis.getVoices().find(v => /^nl/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {}
}

/* ---------- live game state ---------- */
let G = null, channel = null, poll = null, lastEventAt = null, firstLoad = true;
async function load() {
  if (!session || !session.code) return;
  const {data, error} = await sb.from("kb_games").select("*").eq("code", session.code).maybeSingle();
  if (error) return;
  if (!data) { toast("Dit spel bestaat niet meer."); saveSession(null); G = null; render(true); return; }
  onState(data);
}
function subscribe() {
  if (channel) sb.removeChannel(channel);
  channel = sb.channel("kb-" + session.code).on("postgres_changes", {event:"*", schema:"public", table:"kb_games", filter:`code=eq.${session.code}`}, p => { if (p.new && p.new.code) onState(p.new); }).subscribe();
  clearInterval(poll); poll = setInterval(() => document.visibilityState === "visible" && load(), 4000);
}
function onState(g) {
  const prev = G; G = g;
  const ev = g.last_event;
  if (ev && ev.at !== lastEventAt) { const isNew = !firstLoad && lastEventAt !== ev.at; lastEventAt = ev.at; if (isNew) onEvent(ev.kind, prev); }
  firstLoad = false;
  render();
}

/* ---------- start screen ---------- */
function renderStart() {
  app.innerHTML = `<div class="start wrap"><div class="start-card">
    <a class="back" href="../">← Alle games</a>
    <div class="logo"><span class="banana">🍌</span><span class="muted" style="font-weight:800;letter-spacing:.12em;text-transform:uppercase;font-size:13px">Coöperatieve escaperoom · ± 60 min</span></div>
    <h1 class="big-title">Operatie <em>Kerstbanaan</em></h1>
    <p class="muted" style="margin:0;font-size:18px">Ontsnapping uit Barabara. Eén laptop als regiekamer, vier teams met elk hun eigen telefoon. Niemand kan het alleen: praat, deel en kraak samen de vier sloten.</p>
    <div class="choice">
      <button data-act="new-hq"><span class="ic">💻</span><b>Regiekamer</b><span>Start een nieuw spel op de centrale laptop.</span></button>
      <button data-act="go-team"><span class="ic">📱</span><b>Teamtelefoon</b><span>Doe mee met de code van de regiekamer.</span></button>
    </div>
  </div></div>`;
}
function renderJoin(err = "") {
  const pre = session && session.code || "";
  let pick = session && session.team || null;
  app.innerHTML = `<div class="start wrap"><div class="start-card">
    <button class="btn ghost sm" data-act="home" style="justify-self:start;padding-left:0">← Terug</button>
    <h1 style="font-size:34px">Doe mee als team</h1>
    <form id="jf" class="start-card" style="gap:14px" autocomplete="off">
      <label style="display:grid;gap:6px;font-weight:800;color:var(--muted)">Spelcode van de regiekamer<input class="field" id="jcode" maxlength="4" value="${esc(pre)}" placeholder="ABCD" autocapitalize="characters" spellcheck="false"></label>
      <div class="teams">${K.order.map(k => `<button type="button" class="teambtn${pick === k ? " on" : ""}" data-team="${k}"><span class="ic" style="background:${T[k].color}">${T[k].icon}</span><span><b>${T[k].name}</b><small>${esc(T[k].who)}</small></span></button>`).join("")}</div>
      <div class="err" id="jerr">${esc(err)}</div>
      <button class="btn primary">Meedoen</button>
    </form></div></div>`;
  $$(".teambtn").forEach(b => b.onclick = () => { pick = b.dataset.team; $$(".teambtn").forEach(x => x.classList.toggle("on", x === b)); });
  $("#jf").onsubmit = async e => {
    e.preventDefault(); const code = norm($("#jcode").value);
    if (code.length !== 4) return ($("#jerr").textContent = "Vul de 4 letters van de regiekamer in.");
    if (!pick) return ($("#jerr").textContent = "Kies jullie team.");
    try { const r = await rpc("kb_join", {p_code:code, p_team:pick}); if (!r.ok) return ($("#jerr").textContent = "Die code bestaat niet. Kijk nog eens op de laptop.");
      saveSession({role:"team", code, team:pick}); history.replaceState(null, "", baseUrl()); start(); }
    catch (err) { $("#jerr").textContent = "Geen verbinding. Probeer het opnieuw."; }
  };
}

/* ================= LAPTOP ================= */
let hqPhaseShown = null;
function renderHQ(force) {
  const g = G; if (!g) return;
  if (g.phase === 0) { hqPhaseShown = 0; return renderLobby(); }
  if (!$(".hq") || force) { app.innerHTML = `<div class="hq">
      <div class="hq-top"><h1><small>Regiekamer · spel ${esc(g.code)}</small>Operatie Kerstbanaan</h1>
        <div class="stat"><b id="h-hints">0</b><span>hints</span></div><div class="stat"><b id="h-miss">0</b><span>fouten</span></div>
        <div class="clock" id="h-clock">60:00</div>
        <button class="btn sm ghost" data-act="hq-menu" aria-label="Menu">⋯</button></div>
      <div class="hq-body"><section class="panel mapbox"><div class="map" id="h-map"></div><div class="locks" id="h-locks"></div></section>
        <section class="panel phase" id="h-phase"></section></div></div>`; hqPhaseShown = null; }
  const hintsUsed = Object.values(g.hints || {}).reduce((a, b) => a + (+b || 0), 0);
  $("#h-hints").textContent = hintsUsed; $("#h-miss").textContent = g.mistakes;
  drawMap(); drawLocks();
  if (hqPhaseShown !== g.phase) { hqPhaseShown = g.phase; drawPhase(); }
  drawHints();
  if (g.phase === 6) showFinish();
}
function renderLobby() {
  const g = G, url = join(baseUrl(), g.code);
  if (!$(".lobby")) {
    app.innerHTML = `<div class="wrap" style="display:grid;gap:22px;max-width:1100px;margin:0 auto;width:100%">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><a class="back" href="../">← Alle games</a><button class="btn sm ghost" data-act="hq-menu">⋯ Menu</button></div>
      <div class="panel lobby"><div style="display:grid;gap:14px">
        <div class="muted" style="font-weight:800;letter-spacing:.12em;text-transform:uppercase;font-size:13px">🍌 Operatie Kerstbanaan · regiekamer</div>
        <h1 style="font-size:clamp(30px,4vw,44px)">Pak je telefoon en doe mee</h1>
        <p class="muted" style="margin:0;font-size:18px">Scan de QR-code of ga naar de game en kies <b>Teamtelefoon</b>. Vul deze code in:</p>
        <div class="roomcode">${esc(g.code)}</div>
        <p class="muted" style="margin:0;font-size:14px;word-break:break-all">${esc(url)}</p>
      </div><div class="qr" id="qr" aria-label="QR-code om mee te doen"></div></div>
      <div class="joined" id="joined"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;align-items:center"><span class="muted" id="ready"></span><button class="btn primary" data-act="hq-start" style="font-size:18px;min-height:56px;padding:.7em 1.6em">🚨 Start de missie</button></div>
    </div>`;
    try { new QRCode($("#qr"), {text:url, width:180, height:180, colorDark:"#0F1B2D", colorLight:"#ffffff"}); } catch (e) { $("#qr").hidden = true; }
  }
  const j = g.joined || {};
  $("#joined").innerHTML = K.order.map(k => `<div class="jslot${j[k] ? " on" : ""}"><span class="ic">${T[k].icon}</span><b>${T[k].name}</b><small>${j[k] ? "✔ is binnen" : "wacht op telefoon…"}</small></div>`).join("");
  const n = K.order.filter(k => j[k]).length;
  $("#ready").textContent = n === 4 ? "Alle teams zijn binnen!" : `${n} van 4 teams binnen`;
}
function drawMap() {
  const box = $("#h-map"); const p = G.phase;
  const key = "m" + p; if (box.dataset.k === key) return; box.dataset.k = key;
  box.innerHTML = `<svg viewBox="0 0 800 440" role="img" aria-label="Wereldkaart van Barabara naar Nederland">
    <defs><radialGradient id="sea" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#1B3150"/><stop offset="1" stop-color="#101E33"/></radialGradient></defs>
    <rect width="800" height="440" rx="18" fill="url(#sea)"/>
    <g stroke="#2F4669" stroke-width="1" opacity=".5">${Array.from({length:9}, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="440"/>`).join("")}${Array.from({length:5}, (_, i) => `<line x1="0" y1="${i * 110}" x2="800" y2="${i * 110}"/>`).join("")}</g>
    <path d="M70 60 C120 30 230 40 260 80 C290 120 250 170 200 180 C150 195 90 175 70 140 C55 110 50 80 70 60Z" fill="#2B4A39" stroke="#3E6B52" stroke-width="2"/>
    <text x="160" y="58" text-anchor="middle" fill="#9FD1B4" font-family="Fredoka,sans-serif" font-size="17" font-weight="700">NEDERLAND</text>
    ${[["Kipkol",150,110,true],["Rotsvast",92,150],["Nekstad",200,88],["Kalkwijk",128,172]].map(([n, x, y, big]) => `<circle cx="${x}" cy="${y}" r="${big ? 6 : 4}" fill="${big ? "#FFD23F" : "#F4F1EA"}"/><text x="${x + 9}" y="${y + 4}" fill="#F4F1EA" font-family="Nunito,sans-serif" font-size="${big ? 14 : 12}" font-weight="800">${n}${big ? " ✈" : ""}</text>`).join("")}
    <path d="M560 300 C600 270 720 280 740 330 C760 380 700 420 640 415 C580 410 530 380 535 345 C538 325 545 312 560 300Z" fill="#4A2B2E" stroke="#8C3A44" stroke-width="2"/>
    <text x="645" y="292" text-anchor="middle" fill="#FFB3BC" font-family="Fredoka,sans-serif" font-size="17" font-weight="700">BARABARA</text>
    <circle cx="650" cy="360" r="6" fill="#D7263D"/><text x="660" y="378" fill="#F4F1EA" font-family="Nunito,sans-serif" font-size="12" font-weight="800">vliegveld</text>
    <path id="route" d="M650 360 C560 330 470 300 400 250 C330 200 240 150 150 110" fill="none" stroke="#FFD23F" stroke-width="3" stroke-dasharray="8 9" opacity=".7"/>
  </svg>`;
  const svg = $("svg", box), path = $("#route", box), L = path.getTotalLength();
  const ns = "http://www.w3.org/2000/svg";
  [0.17, 0.35, 0.53, 0.71].forEach((t, i) => {
    const pt = path.getPointAtLength(L * t), open = p > i + 1, cur = p === i + 1;
    const g = document.createElementNS(ns, "g"); g.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
    g.innerHTML = `<circle r="19" fill="${open ? "#1F6E45" : cur ? "#5A4A12" : "#2A2F3D"}" stroke="${open ? "#3DDC84" : cur ? "#FFD23F" : "#56607A"}" stroke-width="3"/><text y="7" text-anchor="middle" font-size="18">${open ? "🔓" : "🔒"}</text>`;
    svg.appendChild(g);
  });
  const t = p >= 6 ? 1 : [0, 0, 0.26, 0.44, 0.62, 0.80][p] || 0;
  const pt = path.getPointAtLength(L * t), ahead = path.getPointAtLength(Math.min(L, L * t + 4));
  const ang = Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180 / Math.PI;
  const plane = document.createElementNS(ns, "g"); plane.setAttribute("transform", `translate(${pt.x} ${pt.y}) rotate(${ang + 90})`);
  plane.innerHTML = `<text text-anchor="middle" y="8" font-size="26" transform="rotate(-45)">✈️</text>`;
  svg.appendChild(plane);
}
function drawLocks() {
  const p = G.phase;
  $("#h-locks").innerHTML = [1, 2, 3, 4].map(i => `<div class="lockchip${p > i ? " open" : p === i ? " cur" : ""}"><span class="l">${p > i ? "🔓" : "🔒"}</span>Slot ${i}</div>`).join("");
}
function drawPhase() {
  const p = G.phase, ph = K.phases[p], box = $("#h-phase");
  if (!ph) { box.innerHTML = `<div class="eyebrow">Missie voltooid</div><h2>Vader is onderweg naar huis! 🎄</h2>`; return; }
  box.innerHTML = `<div class="eyebrow">Fase ${p} van 5 · ${esc(ph.lock)}</div><h2>${esc(ph.title)}</h2>
    <p style="margin:0;font-size:17px">${esc(ph.problem)}</p>
    <div class="focus"><span class="muted" style="font-weight:800;font-size:13px;align-self:center">Aan zet:</span>${ph.focus.map(k => `<span class="tchip"><i style="background:${T[k].color}"></i>${T[k].name}</span>`).join("")}</div>
    ${ph.input ? `<form class="lockform" id="lockf" autocomplete="off">${ph.input.fields.map((f, i) => `<label>${esc(f.label)}<input class="field" id="lf${i}" placeholder="${esc(f.placeholder || "")}" ${f.inputmode ? `inputmode="${f.inputmode}"` : ""}></label>`).join("")}
      <div class="err" id="lerr"></div><button class="btn primary">🔑 Ontgrendel</button></form>`
      : `<div class="lockform"><b>⏳ Wachten…</b><span class="muted">${esc(ph.waiting)}</span></div>`}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b>Hulplijn</b><button class="btn sm" data-act="hq-hint" id="hintbtn">💡 Hint opvragen</button></div>
    <div class="hints" id="h-hints-list"></div>`;
  const f = $("#lockf");
  if (f) f.onsubmit = async e => {
    e.preventDefault(); audioOn();
    const ans = ph.input.fields.map((_, i) => $("#lf" + i).value).join("|");
    if (!norm(ans)) return;
    const btn = $("button", f); btn.disabled = true;
    try { const r = await rpc("kb_try", {p_code:G.code, p_step:ph.input.step, p_answer:ans});
      if (!r.ok) { SND.wrong(); $("#lerr").textContent = r.reason === "wrong" ? "Dat klopt niet. Overleg nog eens: fouten kosten geen tijd." : "Dat kan nu niet."; f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake"); load(); }
      else load();
    } catch (err) { $("#lerr").textContent = "Geen verbinding. Probeer het opnieuw."; }
    btn.disabled = false;
  };
}
const TIERS = ["Waar moet je kijken?", "Wie moeten er overleggen?", "De oplossing"];
function drawHints() {
  const p = G.phase, ph = K.phases[p], list = $("#h-hints-list"); if (!ph || !list) return;
  const n = +((G.hints || {})[p] || 0);
  list.innerHTML = ph.hints.slice(0, n).map((h, i) => `<div class="hint"><b>Hint ${i + 1} · ${TIERS[i]}</b><br>${esc(h)}</div>`).join("");
  const b = $("#hintbtn"); if (b) { b.disabled = n >= 3; b.textContent = n >= 3 ? "Alle hints gebruikt" : `💡 Hint ${n + 1} van 3`; }
}
function showOverlay(html, opts = {}) {
  $(".overlay") && $(".overlay").remove();
  const o = document.createElement("div"); o.className = "overlay"; o.innerHTML = `<div class="card">${html}</div>`;
  if (!opts.sticky) o.addEventListener("click", e => { if (e.target === o || e.target.closest("[data-close]")) o.remove(); });
  document.body.appendChild(o); return o;
}
function showFinish() {
  if ($(".overlay.finish")) return;
  const g = G, hints = Object.values(g.hints || {}).reduce((a, b) => a + (+b || 0), 0), t = elapsed(g);
  const o = showOverlay(`<div style="font-size:54px;text-align:center">🎄✈️🍌</div>
    <h1 style="font-size:40px;text-align:center">Ontsnapt uit Barabara!</h1>
    <p style="text-align:center">“Zet de kerstboom maar vast aan, we landen over een uur op Kipkol!”</p>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center">
      <div class="lockchip open"><span class="l mono">${fmt(t)}</span>tijd</div><div class="lockchip"><span class="l mono">${hints}</span>hints</div><div class="lockchip"><span class="l mono">${g.mistakes}</span>fouten</div></div>
    <p class="muted" style="text-align:center;font-size:16px">${t <= K.minutes * 60 ? "Binnen het uur: het kerstdiner is gered!" : "Iets later dan gepland, maar Vader zit aan tafel!"}</p>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn" data-act="hq-replay">Opnieuw spelen</button><button class="btn primary" data-close>Sluiten</button></div>`);
  o.classList.add("finish");
}
function hqMenu() {
  showOverlay(`<h2>Regiekamer</h2><p class="muted" style="font-size:16px">Spelcode <b class="mono" style="color:var(--banana)">${esc(G.code)}</b>. Teams kunnen tussendoor opnieuw meedoen met deze code.</p>
    <div style="display:grid;gap:10px"><button class="btn" data-act="hq-replay">↺ Opnieuw beginnen met dezelfde teams</button><button class="btn" data-act="new-hq">＋ Nieuw spel (nieuwe code)</button><button class="btn ghost" data-act="leave">Regiekamer verlaten</button><button class="btn primary" data-close>Terug naar het spel</button></div>`);
}

/* events: sound + spoken line + short message on the laptop; a nudge on the phones */
function onEvent(kind, prev) {
  const e = K.events[kind] || {};
  if (session.role === "hq") {
    if (kind === "start") { SND.siren(); setTimeout(() => speak(e.say), 1200);
      showOverlay(`<span class="news">Breaking news</span><h1 style="font-size:34px">Staatsgreep in Barabara!</h1>${K.intro.map(p => `<p>${esc(p)}</p>`).join("")}<button class="btn primary" data-close>Start de klok — aan de slag!</button>`); }
    else if (kind === "escaped") { $(".overlay") && $(".overlay").remove(); SND.plane(); setTimeout(SND.jingle, 2200); setTimeout(() => speak(e.say), 1500); }
    else if (/^lock/.test(kind)) { SND.chime(); setTimeout(() => speak(e.say), 700); toast(`🔓 ${e.title}!`); }
    else { SND.ping(); }
  } else {
    if (navigator.vibrate) navigator.vibrate(/^lock|escaped/.test(kind) ? [90, 60, 90] : 60);
    const msg = {start:"De missie is begonnen!", lock1:"Slot 1 is open!", lock2:"Slot 2 is open!", lock3:"Slot 3 is open!", lock4:"Slot 4 is open!", escaped:"Ontsnapt! 🎄",
      police: session.team === "barabara" ? "📱 Nieuw bericht binnen!" : "Het opsporingsbevel is gewist.", intercom: session.team === "kalkwijk" ? "De intercom op 6-hoog gaat open…" : "", radar: session.team === "nekstad" ? "De radar staat aan." : ""}[kind];
    if (msg) toast(msg);
  }
}

/* ================= PHONE ================= */
let phKey = "", kalkTab = "schoonmaker", floor = null;
function renderPhone(force) {
  const g = G; if (!g) return;
  const t = session.team, tm = T[t];
  if (!t || !tm) return renderJoin();
  const key = [g.phase, JSON.stringify(g.flags || {}), t].join("|");
  if (!$(".phone") || force) phKey = "";
  if (key !== phKey) {
    phKey = key;
    const open = new Set($$("details.earlier[open]").map(d => d.dataset.p));
    app.innerHTML = `<div class="wrap"><div class="phone">
      <div class="ph-head"><span class="ic" style="background:${tm.color}">${tm.icon}</span><div class="t"><small>Team</small><h2>${esc(tm.name)}</h2><small>${esc(tm.who)}</small></div><button class="btn sm ghost" data-act="leave" aria-label="Team verlaten">⋯</button></div>
      <div class="ph-meta"><span class="steps">${[1, 2, 3, 4, 5].map(i => `<i class="${g.phase > i ? "done" : g.phase === i ? "cur" : ""}"></i>`).join("")}</span><span>${g.phase >= 1 && g.phase <= 5 ? `Fase ${g.phase} van 5` : ""}</span><span class="clock" id="p-clock"></span></div>
      <div id="p-now" style="display:grid;gap:14px"></div>
      <div id="p-earlier"></div>
    </div></div>`;
    const now = $("#p-now");
    if (g.phase === 0) now.innerHTML = card("Welkom bij de missie", `<p><b>${esc(tm.who)}</b> — ${esc(tm.place)}.</p><p class="muted">Op deze telefoon zien jullie alleen jullie eigen bronnen. Laat je scherm niet zomaar aan andere teams zien: vertel en vraag wat je nodig hebt!</p><p>⏳ Wacht tot de regiekamer de missie start…</p>`, "", "task");
    else if (g.phase >= 6) now.innerHTML = card("Ontsnapt! 🎄✈️", `<p>Vader en zijn vriendin zitten in het vliegtuig naar Kipkol. Kijk op de laptop voor jullie eindtijd!</p>`, "", "task");
    else { now.innerHTML = clues(t, g.phase, false).join(""); mountClues(now, t, g.phase); }
    if (g.phase > 1) {
      $("#p-earlier").innerHTML = Array.from({length:Math.min(g.phase, 6) - 1}, (_, i) => i + 1).reverse().map(p => `<details class="earlier" data-p="${p}"${open.has(String(p)) ? " open" : ""}><summary>Fase ${p} · ${esc(K.phases[p].title)}</summary>${clues(t, p, true).join("")}</details>`).join("");
    }
  }
}
const card = (title, body, src = "", cls = "") => `<div class="clue ${cls}">${src ? `<span class="src">${esc(src)}</span>` : ""}<h3>${title}</h3>${body}</div>`;
const task = text => card("🎯 Jullie opdracht", `<p>${text}</p>`, "", "task");
const support = text => card("🤝 Meedenken", `<p>${text}</p>`, "", "");
const quarter = pos => `<div class="quarter">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<span class="${i === pos || i === pos + 1 ? "mine" : ""}">${i === pos || i === pos + 1 ? "?" : "·"}</span>`).join("")}</div>`;

/* the clues per team per phase */
function clues(t, p, past) {
  const f = G.flags || {}, out = [];
  const C = (...a) => out.push(card(...a));
  if (t === "barabara") {
    if (p === 1) {
      C("📢 Omroep vliegveld (live)", `<div class="announce">*ding-dong* Wegens de noodtoestand zijn alle vluchten geannuleerd. Passagiers voor <b>MORIA</b>, <b>BETHEL</b> en <b>SION</b>: meld u direct bij balie 9.<br>*ding-dong* Herhaling: MORIA … BETHEL … SION.</div>`, "Wat jullie horen");
      C("📄 Poster naast de bezemkast", `<div class="poster">NOODHULP? BEL DE GIDS<br><span class="faded">06 – 4 7 ▒ ▒ ▒ ▒</span><br><small>Hij opent alleen voor wie het juiste adres én klopsignaal kent.</small></div>`, "Wat jullie zien");
      C("📹 Camerabeeld terminal 2", `<p>Soldaten van Wouterse controleren gate B, deur voor deur. Over een paar minuten staan ze bij jullie bezemkast.</p>`, "Camera");
      if (!past) out.push(task("Vertel team <b>Rotsvast</b> precies wat de omroep zegt — de plaatsnamen én de volgorde. Zij weten wat het betekent. De code gaat naar de regiekamer."));
    }
    if (p === 2) {
      C("🚨 Opsporingsbevel", `<div class="poster" style="transform:rotate(1deg)">OPSPORINGSBEVEL <b>nr. W-1225</b><br>GEZOCHT: Vader Banaan en vriendin<br><small>Op last van generaal Wouterse</small></div>`, "Op elk scherm in de terminal");
      if (f.police) C("📱 Nieuw bericht · onbekend nummer", `<div class="chat"><div class="bubble"><small>Vrienden van de politie</small>Het opsporingsbevel is gewist. Jullie oude paspoorten zijn ongeldig. Jullie nieuwe digitale paspoortnummer: <b class="mono" style="color:var(--banana)">NL-7309</b>.</div></div>`, "Berichten", "new");
      else C("📱 Berichten", `<p class="muted">Nog geen nieuwe berichten. Team Kalkwijk probeert de politie te bereiken — misschien hebben ze iets van jullie nodig.</p>`, "Berichten");
      if (!past) out.push(task(f.police ? "Geef het nieuwe paspoortnummer door aan de regiekamer." : "Houd team <b>Kalkwijk</b> op de hoogte. Ze zullen naar iets vragen dat alleen jullie kunnen zien."));
    }
    if (p === 3) {
      C("📋 Bewakingsrooster ambassade (gefotografeerd)", `<div class="scroll"><table><tr><th>Poort</th><th>Tijd</th><th>Wacht</th></tr><tr><td>Oost</td><td>18:00–24:00</td><td>Commandant <b>R. Doelman</b><br><small class="muted">laat niemand zonder persoonlijk wachtwoord binnen</small></td></tr><tr><td>West</td><td>—</td><td>gesloten</td></tr><tr><td>Noord</td><td>06:00–18:00</td><td>Sergeant K. Stok</td></tr></table></div>`, "Wat jullie zien");
      if (past) C("🛂 Poortwachter", `<p class="okmsg">✔ Binnen — stempel gezet.</p>`);
      else C("🛂 Poortwachter bij poort Oost", `<p>“Halt! Wat komen jullie doen? En wat is het wachtwoord van de commandant?”</p>
        <form class="inline-form" data-step="p3_gate" autocomplete="off"><input class="field" name="a" placeholder="Bestelnummer bezorging"><input class="field" name="b" placeholder="Wachtwoord commandant" inputmode="numeric"><div class="err"></div><button class="btn primary">Bij de poort melden</button></form>`, "Intercom poort");
      if (!past) out.push(task("Vertel <b>Nekstad</b> wie de poort bewaakt. Vraag <b>Kalkwijk</b> waarvoor jullie bij de ambassade mogen komen. Vul daarna allebei in bij de poortwachter."));
    }
    if (p === 4) {
      C("📦 Barcodescanner vrachtplatform", `<div class="scroll"><table><tr><th>Krat</th><th>Zegel</th><th>Inhoud</th></tr>
        <tr><td>1A</td><td class="mono">ZK-3307</td><td>medische goederen (vol)</td></tr><tr><td>2C</td><td class="mono">ZK-1180</td><td>post</td></tr>
        <tr><td>3B</td><td class="mono">ZK-4410</td><td>leeg · retour</td></tr><tr><td>4D</td><td class="mono">ZK-4401</td><td>leeg · retour</td></tr>
        <tr><td>5A</td><td class="mono">ZK-4140</td><td>reserveonderdelen</td></tr></table></div>`, "Gescand op het platform");
      if (!past) out.push(task("In welke krat kunnen jullie meeliften? Alleen de krat met het zegel van de juiste vlucht wordt niet gecontroleerd. Vraag <b>Kalkwijk</b> om het zegel en geef de krat door aan de regiekamer."));
    }
    if (p === 5) {
      C("🎥 Camera startbaan", `<svg viewBox="0 0 300 150" style="width:100%;height:auto"><rect width="300" height="150" rx="12" fill="#0A1320"/><rect x="0" y="110" width="300" height="40" fill="#1E2A3A"/>${Array.from({length:10}, (_, i) => `<rect x="${i * 32 + 6}" y="127" width="18" height="4" fill="#2F4669"/>`).join("")}<line x1="70" y1="112" x2="70" y2="30" stroke="#9FB0C8" stroke-width="4"/><path d="M72 32 L190 44 L190 70 L72 62Z" fill="#FF8C42"/><path d="M110 36 v30 M150 40 v28" stroke="#fff" stroke-width="6"/><text x="128" y="62" fill="#fff" font-family="JetBrains Mono,monospace" font-size="20" font-weight="700" text-anchor="middle">27</text><circle cx="230" cy="40" r="3" fill="#FFD23F"/><text x="12" y="20" fill="#9EF0B8" font-family="JetBrains Mono,monospace" font-size="11">CAM 04 · BAAN 27 · VERLICHTING UIT</text></svg>`, "Wat jullie zien");
      if (!past) out.push(card("🔢 Jullie kwart van de override-code", `<p>Jullie cijfers: <b>de twee cijfers op de verlichte windzak</b> naast de baan.</p>${quarter(1)}<p class="muted">Jullie cijfers zijn nummer 1 en 2 van de code. Roep ze naar de regiekamer!</p>`, "", "task"));
    }
  }
  if (t === "rotsvast") {
    if (p === 1) {
      C("✉️ Bericht van Broeder Joost", `<div class="chat"><div class="bubble"><small>Oud-zendeling, woonde 20 jaar in Barabara</small>In Barabara gebruiken we kerkgezangen als geheimtaal. Hoort Vader plaatsnamen via de omroep? Zoek ze op in ons liedboek. De gezangnummers, <b>in de volgorde waarin ze worden omgeroepen</b>, vormen de code van het onderduikadres. Bij de deur kloppen ze het klopsignaal van het laatste gezang.</div></div>`, "Kerkennetwerk");
      C("📖 Digitaal liedboek", `<div class="scroll"><table><tr><th>Gezang</th><th>Titel</th><th>Klopsignaal</th></tr>
        ${[[1,"Sion, stad van vrede","●● ●●●"],[2,"Jericho's muren","●●●●"],[3,"Naar Nazareth","● ●"],[4,"Op de berg Moria","●●● ●"],[5,"Golgotha","●"],[6,"Bruiloft te Kana","●● ●"],[7,"Bethel, huis van God","● ●●●"],[8,"Op weg naar Emmaüs","●●● ●●"]].map(([n, ti, k]) => `<tr><td class="mono">${n}</td><td>${ti}</td><td>${k}</td></tr>`).join("")}</table></div>`, "Kerk van Rotsvast");
      if (!past) out.push(task("Vraag <b>Barabara</b> wat er wordt omgeroepen. Zoek de plaatsnamen op en geef de code door aan de regiekamer. Vertel Vader ook het klopsignaal!"));
    }
    if (p === 2) out.push(support("Team <b>Kalkwijk</b> is aan zet. Luister mee en help ze puzzelen — maar hun scherm is van hen!"));
    if (p === 3) out.push(support("De ambassade is aan de beurt. Help <b>Nekstad</b> en <b>Barabara</b> mee denken. Jullie vrachtsysteem van Kipkol is straks keihard nodig."));
    if (p === 4) {
      C("🛫 Vracht- & logistieksysteem Kipkol (intern)", `<div class="scroll"><table><tr><th>Vlucht</th><th>Route</th><th>Soort</th><th>Terugvlucht</th></tr>
        <tr><td class="mono">KC71</td><td>Kipkol → Barabara</td><td>commercieel</td><td>geannuleerd</td></tr>
        <tr><td class="mono">KC74</td><td>Kipkol → Nekstad</td><td>vracht</td><td>—</td></tr>
        <tr><td class="mono">KC77</td><td>Kipkol → Barabara</td><td>humanitair (medisch)</td><td>leeg, direct naar Kipkol</td></tr>
        <tr><td class="mono">KC79</td><td>Kipkol → Barabara</td><td>humanitair</td><td>via hoofdstad Barabara (controle)</td></tr>
        <tr><td class="mono">KC83</td><td>Barabara → Kipkol</td><td>militair</td><td>geblokkeerd</td></tr></table></div>
        <p class="muted" style="font-size:14px">Interne notitie: alleen een vlucht die <b>leeg en zonder tussenstop</b> terugvliegt, wordt door Wouterse niet gecontroleerd.</p>`, "Werk-app luchthaven Kipkol");
      if (!past) out.push(task("Zoek de vlucht waarmee Vader kan meeliften. <b>Nekstad</b>, <b>Kalkwijk</b> en <b>Barabara</b> hebben het vluchtnummer nodig — en de regiekamer ook."));
    }
    if (p === 5) {
      C("🔔 De kerkklok van Rotsvast slaat…", `<svg viewBox="0 0 160 160" style="width:150px;height:150px;display:block;margin:0 auto"><circle cx="80" cy="80" r="72" fill="#F4F1EA" stroke="#B08D57" stroke-width="8"/>${Array.from({length:12}, (_, i) => { const a = i * Math.PI / 6; return `<line x1="${80 + Math.sin(a) * 56}" y1="${80 - Math.cos(a) * 56}" x2="${80 + Math.sin(a) * 64}" y2="${80 - Math.cos(a) * 64}" stroke="#333" stroke-width="${i % 3 ? 2 : 4}"/>`; }).join("")}<line x1="80" y1="80" x2="80" y2="26" stroke="#222" stroke-width="4" stroke-linecap="round"/><line x1="80" y1="80" x2="42" y2="80" stroke="#222" stroke-width="6" stroke-linecap="round"/><circle cx="80" cy="80" r="5" fill="#B08D57"/></svg><p class="muted" style="text-align:center">BONG… BONG… BONG…</p>`, "Wat jullie horen");
      if (!past) out.push(card("🔢 Jullie kwart van de override-code", `<p>Jullie cijfers: <b>het vluchtnummer van de vrachtvlucht min het uur dat de kerkklok slaat</b>.</p>${quarter(3)}<p class="muted">Jullie cijfers zijn nummer 3 en 4 van de code.</p>`, "", "task"));
    }
  }
  if (t === "nekstad") {
    const players = `<div class="scroll"><table><tr><th>#</th><th>Speler</th><th>Land</th><th>Positie</th><th>Rug</th></tr>
      <tr><td>1</td><td><b>Sem Werpstra</b></td><td>Nekstad</td><td>aanvaller</td><td class="mono">10</td></tr>
      <tr><td>2</td><td>Ilse Vangers</td><td>Kalkwijk</td><td>spelmaker</td><td class="mono">8</td></tr>
      <tr><td>3</td><td>Omar Ballouk</td><td>Barabara</td><td>aanvaller</td><td class="mono">9</td></tr>
      <tr><td>4</td><td>Tess de Boog</td><td>Rotsvast</td><td>verdediger</td><td class="mono">4</td></tr>
      <tr><td>—</td><td>R. Doelman <small class="muted">(gestopt 2001)</small></td><td>Barabara</td><td>keeper · finale 1998</td><td class="mono">1</td></tr></table></div>`;
    if (p === 1 || p === 2) out.push(support(p === 1 ? "Jullie Landbal-netwerk is straks keihard nodig. Help nu <b>Barabara</b> en <b>Rotsvast</b> mee denken." : "Team <b>Kalkwijk</b> is aan zet. Luister mee en help ze puzzelen."));
    if (p === 3) {
      C("🏐 Landbal Wereld · spelers", players + `<p class="muted" style="font-size:14px">Tip: oud-spelers staan onderaan, met hun bekendste wedstrijd.</p>`, "Landbal-app");
      C("🏆 Archief WK-finales", `<div class="scroll"><table><tr><th>Jaar</th><th>Finale</th><th>Eindstand</th><th>Winnende worp</th></tr>
        <tr><td>1994</td><td>Rotsvast – Barabara</td><td class="mono">18–17</td><td>rugnummer 9</td></tr>
        <tr><td>1998</td><td>Barabara – Nekstad</td><td class="mono">21–19</td><td>rugnummer 7</td></tr>
        <tr><td>2002</td><td>Nekstad – Kalkwijk</td><td class="mono">23–20</td><td>rugnummer 11</td></tr></table></div>`, "Landbal-app");
      C("💬 Teamchat · Henk (Nekstad Lions, oud-teamgenoot)", `<div class="chat"><div class="bubble"><small>Henk</small>Wie bewaakt die poort? Geef me een naam, dan zoek ik hem op!</div>
        <div class="bubble"><small>Henk</small>O, als het een oud-keeper is: die jongens komen nooit over hun grote finale heen. Ze gebruiken altijd hetzelfde wachtwoord: <b>de eindstand van die finale, gevolgd door het rugnummer van de winnende worp</b>. Alleen cijfers, geen streepjes.</div></div>`, "Landbal-app");
      if (!past) out.push(task("Vraag <b>Barabara</b> wie de poort bewaakt, zoek hem op en vertel Barabara het wachtwoord van de commandant."));
    }
    if (p === 4) {
      if (!f.radar && !past) C("📡 Luchtverkeersradar Nekstad", `<p>Voer een vluchtnummer in om de route en de luchtafweer te zien.</p><form class="inline-form" data-step="p4_radar" autocomplete="off"><input class="field" name="a" placeholder="Vluchtnummer"><div class="err"></div><button class="btn primary">Toon op radar</button></form>`, "Radar-app");
      if (f.radar) C("📡 Radar · vlucht KC77", `<svg viewBox="0 0 320 240" style="width:100%;height:auto"><rect width="320" height="240" rx="14" fill="#06140E"/>${[40, 80, 120].map(r => `<circle cx="60" cy="200" r="${r}" fill="none" stroke="#1F5A3A" stroke-width="1"/>`).join("")}
        <circle cx="170" cy="70" r="38" fill="rgba(255,80,80,.25)" stroke="#FF6B6B"/><circle cx="70" cy="175" r="34" fill="rgba(255,80,80,.25)" stroke="#FF6B6B"/><circle cx="260" cy="70" r="30" fill="rgba(255,80,80,.25)" stroke="#FF6B6B"/>
        <g stroke-width="3" stroke-dasharray="6 5" fill="none"><line x1="260" y1="200" x2="280" y2="30" stroke="#9FB0C8"/><line x1="260" y1="200" x2="20" y2="30" stroke="#9FB0C8"/><line x1="260" y1="200" x2="20" y2="190" stroke="#9FB0C8"/></g>
        <g font-family="JetBrains Mono,monospace" font-size="12" font-weight="700" fill="#D8FFE8"><text x="266" y="24">340°</text><text x="10" y="24">315°</text><text x="10" y="212">290°</text></g>
        <text x="300" y="16" text-anchor="end" fill="#6FA88A" font-family="Nunito,sans-serif" font-size="11" font-weight="800">N ↑</text>
        <circle cx="260" cy="200" r="5" fill="#FFD23F"/><text x="306" y="226" text-anchor="end" fill="#D8FFE8" font-family="Nunito,sans-serif" font-size="12" font-weight="800">vertrek Barabara</text></svg>
        <p class="muted" style="font-size:14px">Rode zones = luchtafweer van Wouterse. Alleen een corridor die buiten <b>alle</b> rode zones blijft is veilig.</p>`, "Radar-app", past ? "" : "new");
      if (!past) out.push(task(f.radar ? "Welke koers is veilig? Geef hem door aan de regiekamer." : "Vraag <b>Rotsvast</b> welke vlucht Vader kan nemen en zet de radar aan."));
    }
    if (p === 5) {
      C("🏐 Landbal Wereld · wereldranglijst", players, "Landbal-app");
      if (!past) out.push(card("🔢 Jullie kwart van de override-code", `<p>Jullie cijfers: <b>het rugnummer van de beste Landbal-speler ter wereld</b>.</p>${quarter(5)}<p class="muted">Jullie cijfers zijn nummer 5 en 6 van de code.</p>`, "", "task"));
    }
  }
  if (t === "kalkwijk") {
    const residents = `<div class="scroll"><table><tr><th>Bewoner</th><th>Verdieping</th><th>Huisnr.</th><th>Leeftijd</th></tr>
      <tr><td>Mevrouw Bakker</td><td>2-hoog</td><td class="mono">21</td><td>79</td></tr><tr><td>Meneer Vermeer</td><td>4-hoog</td><td class="mono">42</td><td>88</td></tr>
      <tr><td>Mevrouw De Wit</td><td>6-hoog</td><td class="mono">64</td><td>91</td></tr><tr><td>Meneer Kok</td><td>8-hoog</td><td class="mono">85</td><td>90</td></tr></table></div>`;
    if (p === 1) out.push(support("Jullie flat-app staat klaar: in fase 2 zijn jullie aan zet! Help nu <b>Barabara</b> en <b>Rotsvast</b> mee denken."));
    if (p === 2) {
      if (past) { C("🏢 Flat-app", `<p class="okmsg">✔ De buurvrouw op 6-hoog heeft de vrienden van de politie ingeschakeld.</p>`); }
      else {
        out.push(`<div class="tabs" id="ktabs">${[["schoonmaker", "🧹 Schoonmaker"], ["kok", "👩‍🍳 Kok"], ["student", "🎓 Student"], ["intercom", "🔔 Intercom"]].map(([k, l]) => `<button data-ktab="${k}" class="${kalkTab === k ? "on" : ""}">${l}</button>`).join("")}</div>`);
        const tab = kalkTab;
        if (tab === "schoonmaker") C("📌 Digitaal prikbord · versnipperd dienstrooster", `<div><span class="strip">Wo · ochtend 3 · middag 7 · nacht 6</span><span class="strip">Ma · ochtend 4 · middag 1 · nacht 2</span><span class="strip">Do · (afgescheurd)</span><span class="strip">Di · ochtend 8 · middag 5 · nacht 9</span></div>
          <div class="poster" style="font-size:15px">Geheugensteuntje: de kluiscode is de nachtploeg, van maandag t/m woensdag.</div>`, "Schoonmaak-app");
        if (tab === "kok") C("🍽️ Onderschepte menukaart · staatsbanket van Wouterse", `<div class="menu"><b>Kerstbanket voor de Generaal</b>
          <span>Bouillon met <i>Kervel</i></span><span>Gerookte forel met <i>Oregano</i></span><span>Lamsrug met <i>Engelwortel</i></span><span>Ovenaardappels met <i>Rozemarijn</i></span><span>Salade met <i>IJzerkruid</i></span><span>Sorbet met <i>Ereprijs</i></span><span>Kerststol met <i>Rozenwater</i></span></div>
          <p class="muted" style="font-size:14px">Collega-chef: “De kok van Wouterse verstopt wachtwoorden in zijn kruiden. Lees de beginletters.”</p>`, "Recepten-logboek");
        if (tab === "student") C("🗄️ Archief- en vertaalmodule", `<p>Zoek een oud dossier op nummer.</p><form class="inline-form" id="archive" autocomplete="off"><input class="field" name="a" placeholder="Dossiernummer" inputmode="numeric"><button class="btn">Zoeken</button></form><div id="archive-out"></div>`, "Studie-app");
        if (tab === "intercom") {
          if (!f.intercom) C("🔔 Intercom flatgebouw", `<p>Kies een verdieping en zeg het wachtwoord.</p>
            <div class="floorgrid">${[2, 3, 4, 5, 6, 7, 8].map(n => `<button type="button" data-floor="${n}" class="${floor === n ? "on" : ""}">${n}-hoog</button>`).join("")}</div>
            <form class="inline-form" id="intercom" autocomplete="off"><input class="field" name="a" placeholder="Wachtwoord"><div class="err"></div><button class="btn primary">Aanbellen</button></form><div id="ic-out"></div>`, "Flat-app");
          else C("🔔 Intercom · 6-hoog · Mevrouw De Wit", `<div class="chat"><div class="bubble"><small>Mevrouw De Wit (91)</small>Koerier… dat woord heb ik in geen veertig jaar gehoord! Mijn oude vrienden bij de politie in Nederland helpen jullie zeker. Maar ze moeten weten <b>wélk opsporingsbevel</b> ze moeten laten verdwijnen. Wat is het nummer?</div></div>
            ${f.police ? `<p class="okmsg">✔ “Geregeld, lieverd. Het nieuwe paspoortnummer gaat naar Barabara.”</p>` : `<form class="inline-form" data-step="p2_bevel" autocomplete="off"><input class="field" name="a" placeholder="Nummer opsporingsbevel"><div class="err"></div><button class="btn primary">Doorgeven</button></form>`}`, "Flat-app", "new");
        }
        out.push(task(f.police ? "Klaar! Het nieuwe paspoortnummer is naar <b>Barabara</b> gestuurd." : "Werk samen: schoonmaker → student → kok → intercom. Bij de intercom hebben jullie misschien iets nodig van <b>Barabara</b>."));
      }
    }
    if (p === 3) {
      C("📞 Cateringcontacten · Chef Gerrit", `<div class="chat"><div class="bubble"><small>Chef Gerrit (catering ambassade)</small>Geregeld! Ik heb jullie op de leverlijst gezet als <b>bezorging van het kerstbanket voor de ambassadeur</b>. Bestelnummer <b class="mono" style="color:var(--banana)">KB-88</b>. Dat moeten ze bij de poort noemen.</div></div>`, "Recepten-logboek");
      if (!past) out.push(task("Geef het bestelnummer aan <b>Barabara</b>: daarmee mogen ze bij de poort melden dat ze komen bezorgen."));
    }
    if (p === 4) {
      C("🪪 Schoonmaak-toegangspassen · vrachthal Kipkol", `<div class="scroll"><table><tr><th>Pas</th><th>Vlucht</th><th>Zegelcode container</th></tr>
        <tr><td>Hal 1</td><td class="mono">KC71</td><td class="mono">ZK-1180</td></tr><tr><td>Hal 2</td><td class="mono">KC77</td><td class="mono">ZK-4410</td></tr>
        <tr><td>Hal 2</td><td class="mono">KC79</td><td class="mono">ZK-3307</td></tr><tr><td>Hal 3</td><td class="mono">KC74</td><td class="mono">ZK-4140</td></tr></table></div>
        <p class="muted" style="font-size:14px">Elke container krijgt bij vertrek het zegel van de schoonmaakploeg van zijn vlucht.</p>`, "Schoonmaak-app");
      if (!past) out.push(task("Vraag <b>Rotsvast</b> welke vlucht het wordt en geef de juiste zegelcode aan <b>Barabara</b>."));
    }
    if (p === 5) {
      C("🏢 Bewonerslijst flat", residents, "Flat-app");
      if (!past) out.push(card("🔢 Jullie kwart van de override-code", `<p>Jullie cijfers: <b>het huisnummer van de oudste bewoner van de flat</b>.</p>${quarter(7)}<p class="muted">Jullie cijfers zijn nummer 7 en 8 van de code.</p>`, "", "task"));
    }
  }
  return out;
}

/* wire up the interactive bits of the current phase */
function mountClues(root, t, p) {
  $$("form[data-step]", root).forEach(f => f.onsubmit = async e => {
    e.preventDefault(); const vals = $$("input", f).map(i => i.value); if (!norm(vals.join(""))) return;
    const btn = $("button", f), err = $(".err", f); btn.disabled = true; err.textContent = "";
    try { const r = await rpc("kb_try", {p_code:G.code, p_step:f.dataset.step, p_answer:vals.join("|")});
      if (!r.ok) { err.textContent = r.reason === "wrong" ? ({p3_gate:"“Ingang geweigerd!” Klopt het bestelnummer én het wachtwoord?", p4_radar:"Onbekend vluchtnummer.", p2_bevel:"“Dat nummer ken ik niet, lieverd.”"}[f.dataset.step] || "Dat klopt niet.") : "Dat kan nu niet."; f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake"); }
      else load();
    } catch (x) { err.textContent = "Geen verbinding. Probeer het opnieuw."; }
    btn.disabled = false;
  });
  $$("[data-ktab]", root).forEach(b => b.onclick = () => { kalkTab = b.dataset.ktab; renderPhone(true); });
  $$("[data-floor]", root).forEach(b => b.onclick = () => { floor = +b.dataset.floor; $$("[data-floor]", root).forEach(x => x.classList.toggle("on", x === b)); });
  const ar = $("#archive", root);
  if (ar) ar.onsubmit = e => { e.preventDefault(); const v = norm($("input", ar).value);
    $("#archive-out").innerHTML = v === "296" ? `<div class="chat" style="margin-top:8px"><div class="bubble"><small>Dossier 296 · 1987 · vertaald uit het Barabaraans</small>Koeriersnetwerk <b>“Kerstster”</b>. De laatste bekende koerier woont nog altijd in jullie flat, op <b>6-hoog</b>. Zij doet alleen open voor wie het wachtwoord uit de keuken van Wouterse kent.</div></div>`
      : `<p class="muted">Geen dossier gevonden onder dat nummer.</p>`; };
  const ic = $("#intercom", root);
  if (ic) ic.onsubmit = async e => {
    e.preventDefault(); const pw = norm($("input", ic).value), err = $(".err", ic), out = $("#ic-out");
    if (!floor) return (err.textContent = "Kies eerst een verdieping.");
    if (!pw) return;
    const local = {2:"Mevrouw Bakker: “Wie? Ik hoor niks, ik kijk naar de kerstshow!”", 3:"(Geen antwoord — deze flat staat leeg.)", 5:"(Geen antwoord — deze flat staat leeg.)", 7:"(Geen antwoord — deze flat staat leeg.)", 8:"Meneer Kok: “Een wachtwoord? Ik heb alleen een wachtwoord voor de bingo.”"};
    if (floor === 4 && pw === "KOERIER") { out.innerHTML = `<div class="chat"><div class="bubble"><small>Meneer Vermeer (88)</small>Koerier? Ik heb veertig jaar bij de bakker gewerkt, jongen. Probeer het eens bij de buurvrouw.</div></div>`; err.textContent = ""; return; }
    try { const r = await rpc("kb_try", {p_code:G.code, p_step:"p2_intercom", p_answer:floor + pw});
      if (r.ok) { load(); return; }
      err.textContent = ""; out.innerHTML = `<div class="chat"><div class="bubble">${esc(local[floor] || (floor === 4 ? "Meneer Vermeer: “Watte? Verkeerd wachtwoord, denk ik.”" : floor === 6 ? "Mevrouw De Wit: “Ik doe niet open voor vreemden. Wat is het wachtwoord?”" : "…"))}</div></div>`;
    } catch (x) { err.textContent = "Geen verbinding."; }
  };
}

/* ---------- clock ---------- */
setInterval(() => {
  if (!G || !G.started_at) return;
  const left = K.minutes * 60 - elapsed(G);
  const el = $("#h-clock") || $("#p-clock"); if (!el) return;
  el.textContent = fmt(left); el.classList.toggle("over", left < 0);
}, 500);

/* ---------- actions ---------- */
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  const a = el.dataset.act;
  if (a === "new-hq") { audioOn(); el.disabled = true; try { const code = await rpc("kb_new", {}); $(".overlay") && $(".overlay").remove(); saveSession({role:"hq", code}); G = null; firstLoad = true; start(); } catch (x) { toast("Geen verbinding met de database."); el.disabled = false; } }
  if (a === "go-team") { saveSession({role:"team", code:"", team:null}); renderJoin(); }
  if (a === "home") { saveSession(null); render(true); }
  if (a === "hq-start") { audioOn(); el.disabled = true; try { await rpc("kb_start", {p_code:G.code}); load(); } catch (x) { toast("Starten lukte niet. Probeer het opnieuw."); el.disabled = false; } }
  if (a === "hq-hint") { audioOn(); try { await rpc("kb_hint", {p_code:G.code}); load(); } catch (x) { toast("Geen verbinding."); } }
  if (a === "hq-menu") hqMenu();
  if (a === "hq-replay") { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = "Zeker weten? Klik nogmaals"; return; } $(".overlay") && $(".overlay").remove(); await rpc("kb_reset", {p_code:G.code}); hqPhaseShown = null; load(); }
  if (a === "leave") { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = session.role === "hq" ? "Zeker? Klik nogmaals" : "Verlaten?"; return; } $(".overlay") && $(".overlay").remove(); if (channel) sb.removeChannel(channel); clearInterval(poll); saveSession(null); G = null; render(true); }
});

/* ---------- render ---------- */
function render(force) {
  if (!session || !session.role) return renderStart();
  if (session.role === "team" && (!session.code || !session.team)) return renderJoin();
  if (!G) { app.innerHTML = `<div class="center muted">Verbinden met spel ${esc(session.code)}…</div>`; return; }
  session.role === "hq" ? renderHQ(force) : renderPhone(force);
}
function start() { render(true); if (session && session.code && (session.role === "hq" || session.team)) { subscribe(); load(); } }
start();
})();
