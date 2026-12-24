// Weerwolven — the narrator's big screen and every player's phone, in one page.
// Everything secret (who has which role) stays in the database: the ww_* functions only
// return what the person asking may see. The screens listen to ww_ticks and poll as a fallback.
"use strict";
const CFG = window.WW_CONFIG || {};
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const app = $("#app");
let sb = null;
try { sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {auth:{persistSession:false}}); } catch (e) { sb = null; }

// ---------- roles ----------
const ICON = {
  weerwolf:'<svg viewBox="0 0 64 64" width="64" height="64" fill="none"><path d="M10 54 L14 18 L24 30 L32 24 L40 30 L50 18 L54 54 C44 61 20 61 10 54 Z" fill="#D2404A" stroke="#F3E9C6" stroke-width="2.5" stroke-linejoin="round"/><path d="M21 40 l6 2.5 M43 40 l-6 2.5" stroke="#F3E9C6" stroke-width="3.5" stroke-linecap="round"/><path d="M27 50 L32 54 L37 50" stroke="#F3E9C6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  burger:'<svg viewBox="0 0 64 64" width="64" height="64" fill="none"><circle cx="32" cy="22" r="10" fill="#F3E9C6"/><path d="M14 56 C14 40 22 34 32 34 C42 34 50 40 50 56 Z" fill="#F2B544"/><path d="M24 14 h16 l-3 -6 h-10 z" fill="#8B6A2B"/></svg>',
  ziener:'<svg viewBox="0 0 64 64" width="64" height="64" fill="none"><path d="M6 32 C16 16 48 16 58 32 C48 48 16 48 6 32 Z" fill="#F3E9C6"/><circle cx="32" cy="32" r="10" fill="#5B3FA8"/><circle cx="32" cy="32" r="4" fill="#14112A"/><circle cx="35" cy="29" r="2" fill="#fff"/></svg>',
  heks:'<svg viewBox="0 0 64 64" width="64" height="64" fill="none"><path d="M26 10 h12 v12 l10 18 C52 50 46 58 32 58 C18 58 12 50 16 40 l10 -18 Z" fill="#5ED39A" stroke="#F3E9C6" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 10 h16" stroke="#F3E9C6" stroke-width="4" stroke-linecap="round"/><circle cx="28" cy="44" r="3" fill="#F3E9C6"/><circle cx="37" cy="49" r="2" fill="#F3E9C6"/></svg>',
  jager:'<svg viewBox="0 0 64 64" width="64" height="64" fill="none"><circle cx="32" cy="32" r="20" stroke="#F2B544" stroke-width="4"/><circle cx="32" cy="32" r="8" stroke="#F3E9C6" stroke-width="3"/><path d="M32 4v14M32 46v14M4 32h14M46 32h14" stroke="#F3E9C6" stroke-width="3.5" stroke-linecap="round"/></svg>',
};
const ROLE = {
  weerwolf:{name:"Weerwolf", team:"wolven", text:"Elke nacht kies je samen met de andere weerwolven een slachtoffer. Overdag doe je alsof je een gewone burger bent. Laat je niet ontmaskeren!"},
  burger:{name:"Burger", team:"dorp", text:"Je hebt geen speciale kracht, wel je verstand. Let goed op, praat mee en stem de weerwolven weg."},
  ziener:{name:"Ziener", team:"dorp", text:"Elke nacht mag je van één speler zien welke rol die heeft. Gebruik die kennis slim, zonder jezelf te verraden."},
  heks:{name:"Heks", team:"dorp", text:"Je hebt twee drankjes, elk één keer te gebruiken: een levensdrank om het slachtoffer van de weerwolven te redden, en een gifdrank om iemand te doden."},
  jager:{name:"Jager", team:"dorp", text:"Ga je dood, dan neem je met je laatste schot iemand anders mee. Kies goed!"},
};
const icon = (r, size) => ICON[r].replace('width="64" height="64"', `width="${size}" height="${size}"`);
const roleName = r => (ROLE[r] || {}).name || "?";
const CAUSE = {wolf:"door de weerwolven", witch:"door het gif van de heks", vote:"door het dorp weggestemd", hunter:"neergeschoten door de jager"};
const REASON = {code:"Die spelcode bestaat niet.", started:"Dit spel is al begonnen.", name:"Vul je naam in.", full:"Het spel zit vol.", few:"Je hebt minstens 4 spelers nodig.",
  wolves:"Er moeten minder weerwolven zijn dan de helft van de spelers.", roles:"Te veel speciale rollen voor dit aantal spelers.", not_allowed:"Dat kan nu niet.", dead:"Je bent dood: je kunt niets meer doen.", target:"Die speler kan niet gekozen worden.", host:"Je bent niet de verteller van dit spel."};

// ---------- session ----------
const KEY = "ww-session";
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

// ---------- live state ----------
let S = null, lastKey = "", channel = null, poll = null, busy = false;
function connect() {
  if (channel && sb) sb.removeChannel(channel);
  if (sb) channel = sb.channel("ww-" + session.code)
    .on("postgres_changes", {event:"*", schema:"public", table:"ww_ticks", filter:`code=eq.${session.code}`}, () => load())
    .subscribe();
  clearInterval(poll); poll = setInterval(() => document.visibilityState === "visible" && load(), 3000);
  load();
}
async function load() {
  if (!session) return;
  try {
    const s = await rpc("ww_state", {p_code: session.code, p_token: session.token});
    if (!s) { saveSession(null); S = null; stop(); toast("Dit spel bestaat niet meer."); return render(true); }
    S = s;
    const k = JSON.stringify(s);
    if (k !== lastKey) { lastKey = k; render(); }
  } catch (e) { /* keep the last screen; the next poll tries again */ }
}
function stop() { clearInterval(poll); if (channel && sb) sb.removeChannel(channel); channel = null; }
setInterval(() => document.querySelectorAll("[data-since]").forEach(el => el.textContent = since(el.dataset.since)), 1000);
function since(t) { const s = Math.max(0, Math.floor((Date.now() - new Date(t).getTime()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }

// ---------- screens ----------
function render(force) {
  if (force) lastKey = "";
  if (!session) return home();
  if (!S) { app.innerHTML = `<div class="center muted">Verbinden…</div>`; return; }
  if (session.role === "host") host(); else player();
}

function home() {
  const code = (new URLSearchParams(location.search).get("code") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  if (code) return joinScreen(code);
  app.innerHTML = `<div class="wrap stack">
    <a class="back" href="../">← Alle games</a>
    <div class="hero"><div class="moon"></div><h1>Weerwolven</h1>
      <p class="muted" style="font-size:18px;margin:10px 0 0">Ergens in het dorp verstoppen zich weerwolven. Elke nacht slaan ze toe, elke dag probeert het dorp ze te ontmaskeren.</p></div>
    <button class="choice" data-a="host"><span class="ic">${icon("ziener", 36)}</span><span><b>Ik ben de verteller</b><span class="muted">Open dit op een laptop of groot scherm. Jij leest voor en leidt het spel; je speelt zelf niet mee.</span></span></button>
    <button class="choice" data-a="join"><span class="ic">${icon("burger", 36)}</span><span><b>Ik speel mee</b><span class="muted">Open dit op je eigen telefoon en vul de spelcode in.</span></span></button>
    <details class="card"><summary style="cursor:pointer;font-weight:800">Hoe werkt het?</summary>
      <div class="muted" style="margin-top:10px">
      <p>Iedereen krijgt op zijn telefoon in het geheim een rol. De <b>weerwolven</b> weten van elkaar wie ze zijn; de rest van het dorp weet niets.</p>
      <p><b>'s Nachts</b> kiezen de weerwolven op hun telefoon een slachtoffer. De ziener bekijkt iemands rol, de heks mag een drankje gebruiken. Alle andere spelers tikken ook iemand aan, zodat niemand kan zien wie er echt iets doet.</p>
      <p><b>Overdag</b> hoort het dorp wie er is gestorven. Jullie overleggen en stemmen op de telefoon wie het dorp moet verlaten.</p>
      <p>Het <b>dorp</b> wint als alle weerwolven weg zijn. De <b>weerwolven</b> winnen zodra ze even groot zijn als de rest.</p></div></details>
  </div>`;
}

function joinScreen(code) {
  app.innerHTML = `<div class="wrap stack">
    <a class="back" href="./">← Terug</a>
    <h1 style="font-size:40px;margin-top:10px">Meedoen</h1>
    <form class="card stack" id="join">
      <div><label class="lbl" for="jc">Spelcode</label><input class="field code" id="jc" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(code || "")}" required></div>
      <div><label class="lbl" for="jn">Je naam</label><input class="field" id="jn" maxlength="24" autocomplete="nickname" required></div>
      <button class="btn primary big block" type="submit">Doe mee</button>
    </form>
  </div>`;
  (code ? $("#jn") : $("#jc")).focus();
  $("#join").onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector("button"); btn.disabled = true;
    try {
      const r = await rpc("ww_join", {p_code: $("#jc").value, p_name: $("#jn").value, p_token: null});
      if (!r || !r.ok) { toast(REASON[r && r.reason] || "Dat lukte niet."); btn.disabled = false; return; }
      saveSession({role:"player", code: $("#jc").value.toUpperCase().replace(/[^A-Z]/g, ""), token: r.token});
      history.replaceState(null, "", location.pathname);
      S = null; render(true); connect();
    } catch (err) { toast(err.message); btn.disabled = false; }
  };
}

// ===== narrator =====
let cfg = {weerwolf: null, ziener: true, heks: true, jager: true};
let showRoles = false;
function suggestedWolves(n) { return Math.max(1, Math.min(Math.ceil(n / 2) - 1, Math.round(n / 4))); }

function host() {
  const s = S, alive = s.players.filter(p => p.alive);
  const phasePill = {lobby:"Wachtkamer", night:`Nacht ${s.round}`, witch:`Nacht ${s.round}`, day:`Dag ${s.round}`, vote:`Dag ${s.round} · stemming`, verdict:`Dag ${s.round} · uitslag`, hunter:"De jager", end:"Einde"}[s.phase];
  const isNight = s.phase === "night" || s.phase === "witch";
  let body = "";
  if (s.phase === "lobby") body = hostLobby();
  else if (s.phase === "end") body = hostEnd();
  else body = hostRound();
  app.innerHTML = `<div class="wrap wide">
    <div class="top">
      <div class="brand"><span class="mini"></span><h2 style="font-size:28px">Weerwolven</h2>
        <span class="pill ${isNight ? "night" : (s.phase === "lobby" || s.phase === "end" ? "" : "day")}">${esc(phasePill)}</span></div>
      <div class="row">
        ${s.phase !== "lobby" ? `<span class="pill">${alive.length} van ${s.players.length} in leven</span>` : ""}
        ${s.phase !== "lobby" ? `<button class="btn small ghost" data-a="roles">Rollen (alleen verteller)</button>` : ""}
        <span class="pill">Code <b style="letter-spacing:.12em;color:var(--amber)">${esc(s.code)}</b></span>
        <button class="btn small ghost" data-a="leave">Stoppen</button>
      </div>
    </div>
    ${body}
  </div>${showRoles ? rolesOverlay() : ""}`;
  if (s.phase === "lobby") {
    const url = location.origin + location.pathname + "?code=" + s.code;
    try { new QRCode($("#qr"), {text:url, width:170, height:170, colorDark:"#14112A", colorLight:"#ffffff"}); } catch (e) { $("#qr") && ($("#qr").hidden = true); }
  }
}

function hostLobby() {
  const s = S, n = s.players.length;
  if (cfg.weerwolf == null || cfg._auto) { cfg.weerwolf = suggestedWolves(n); cfg._auto = true; }
  const specials = (cfg.ziener ? 1 : 0) + (cfg.heks ? 1 : 0) + (cfg.jager ? 1 : 0);
  const burgers = n - cfg.weerwolf - specials;
  let problem = "";
  if (n < 4) problem = `Nog ${4 - n} speler${4 - n === 1 ? "" : "s"} nodig (minimaal 4, het leukst vanaf 7).`;
  else if (cfg.weerwolf * 2 >= n) problem = REASON.wolves;
  else if (burgers < 0) problem = REASON.roles;
  const sw = k => `<button class="switch" role="switch" aria-checked="${!!cfg[k]}" aria-label="${roleName(k)} meedoen" data-a="toggle" data-k="${k}"></button>`;
  return `<div class="grid2">
    <div class="card stack">
      <div class="spread" style="align-items:flex-start">
        <div><p class="muted" style="margin:0;font-size:18px">Pak je telefoon, scan de QR-code of ga naar deze pagina, kies <b>Ik speel mee</b> en vul in:</p>
          <div class="joincode" style="margin-top:8px">${esc(s.code)}</div></div>
        <div class="qr" id="qr" aria-label="QR-code om mee te doen"></div>
      </div>
      <h3 style="font-size:22px;margin-top:6px">Spelers (${n})</h3>
      <div class="players">${n ? s.players.map(p => `<span class="chip">${esc(p.name)}<button data-a="kick" data-id="${p.id}" aria-label="${esc(p.name)} verwijderen" title="Verwijderen">×</button></span>`).join("") : `<span class="muted">Nog niemand. Spelers verschijnen hier zodra ze meedoen.</span>`}</div>
    </div>
    <div class="card stack">
      <h3 style="font-size:22px">Rollen</h3>
      <div>
        <div class="rolerow"><span class="name">${icon("weerwolf", 30)}<span>Weerwolven<small>Aanbevolen: ${suggestedWolves(Math.max(n, 4))}</small></span></span>
          <span class="stepper"><button data-a="wolves" data-d="-1" aria-label="Eén weerwolf minder">−</button><output>${cfg.weerwolf}</output><button data-a="wolves" data-d="1" aria-label="Eén weerwolf meer">+</button></span></div>
        <div class="rolerow"><span class="name">${icon("ziener", 30)}<span>Ziener<small>Bekijkt elke nacht één rol</small></span></span>${sw("ziener")}</div>
        <div class="rolerow"><span class="name">${icon("heks", 30)}<span>Heks<small>Eén levensdrank, één gifdrank</small></span></span>${sw("heks")}</div>
        <div class="rolerow"><span class="name">${icon("jager", 30)}<span>Jager<small>Schiet iemand neer als hij sterft</small></span></span>${sw("jager")}</div>
        <div class="rolerow"><span class="name">${icon("burger", 30)}<span>Burgers<small>De rest van het dorp</small></span></span><b style="font-size:22px">${Math.max(0, burgers)}</b></div>
      </div>
      ${problem ? `<p class="muted" style="margin:0">${esc(problem)}</p>` : ""}
      <button class="btn primary big block" data-a="start" ${problem ? "disabled" : ""}>Deel de rollen uit en start</button>
    </div>
  </div>`;
}

function deathsLine(list) {
  return list.map(d => `<span class="death">${esc(d.name)}</span> is ${CAUSE[d.cause] || "gestorven"}. ${esc(d.name)} was <em>${esc(roleName(d.role))}</em>.`).join("<br>");
}

function hostRound() {
  const s = S, p = s.progress || {};
  let script = "", side = "", next = "Volgende", ready = true;
  if (s.phase === "night") {
    script = `${s.round === 1 ? "De zon gaat onder boven het dorp." : "Opnieuw valt de nacht."} Iedereen kijkt nu alleen nog naar zijn eigen telefoon, en houdt zijn gezicht in de plooi.<br><br>
      <em>Weerwolven</em>, kies samen een slachtoffer.${p.seer_alive ? " <em>Ziener</em>, kies wiens rol je wilt zien." : ""} Alle anderen: tik iemand aan die je verdenkt.`;
    const wolvesDone = p.wolves_done >= p.wolves_alive;
    ready = wolvesDone && (!p.seer_alive || p.seer_done);
    side = `<div class="checks">
      <div class="check ${wolvesDone ? "done" : ""}"><span class="dot">${wolvesDone ? "✓" : ""}</span>Weerwolven (${Math.min(p.wolves_done, p.wolves_alive)}/${p.wolves_alive})</div>
      ${p.seer_alive ? `<div class="check ${p.seer_done ? "done" : ""}"><span class="dot">${p.seer_done ? "✓" : ""}</span>Ziener</div>` : ""}
    </div>`;
    next = "De nacht is voorbij";
  } else if (s.phase === "witch") {
    script = `Het dorp slaapt… maar in een scheef huisje brandt nog een kaars.<br><br>De <em>heks</em> wordt wakker. Zij ziet wie de weerwolven hebben gekozen, en mag een drankje gebruiken.`;
    ready = p.witch_done;
    side = `<div class="checks"><div class="check ${p.witch_done ? "done" : ""}"><span class="dot">${p.witch_done ? "✓" : ""}</span>Heks</div></div>`;
    next = "Laat het dag worden";
  } else if (s.phase === "day") {
    script = `De hanen kraaien en het dorp wordt wakker.<br><br>` + (s.last_deaths.length ? deathsLine(s.last_deaths) : `Wonder boven wonder: vannacht is <em>niemand</em> gestorven.`) +
      `<br><br>Wie van jullie is een weerwolf? Overleg met elkaar.`;
    side = `<p class="hint" style="margin:0">Overleg loopt</p><div class="timer" style="font-size:48px" data-since="${esc(s.phase_at)}">${since(s.phase_at)}</div>`;
    next = "Naar de stemming";
  } else if (s.phase === "vote") {
    script = `Tijd om te stemmen. Kies op je telefoon wie het dorp moet verlaten.<br><br>Je kunt van gedachten veranderen tot de verteller de stemming sluit.`;
    ready = p.votes >= p.alive;
    side = `<p class="hint" style="margin:0 0 8px">${p.votes} van ${p.alive} gestemd</p><div class="bar"><i style="width:${p.alive ? Math.round(100 * p.votes / p.alive) : 0}%"></i></div>`;
    next = "Sluit de stemming";
  } else if (s.phase === "verdict") {
    const out = s.last_deaths.filter(d => d.cause === "vote");
    script = (out.length ? `Het dorp heeft gesproken. ` : `Het dorp is het niet eens geworden: vandaag vertrekt <em>niemand</em>.`) + (s.last_deaths.length ? "<br><br>" + deathsLine(s.last_deaths) : "");
    side = s.tally.length ? `<div class="tally">${s.tally.map(t => `<div class="t"><span>${esc(t.name)}</span><div class="bar"><i style="width:${Math.round(100 * t.votes / s.tally[0].votes)}%"></i></div><span>${t.votes}</span></div>`).join("")}</div>` : `<p class="hint">Er is niet gestemd.</p>`;
    next = "Laat het nacht worden";
  } else if (s.phase === "hunter") {
    script = (s.last_deaths.length ? deathsLine(s.last_deaths) + "<br><br>" : "") + `Maar de <em>jager</em> ${esc(s.hunter && s.hunter.name)} gaat niet zomaar. Met een laatste schot neemt hij iemand mee… Kies op je telefoon.`;
    ready = p.hunter_done;
    side = `<div class="checks"><div class="check ${p.hunter_done ? "done" : ""}"><span class="dot">${p.hunter_done ? "✓" : ""}</span>Jager heeft geschoten</div></div>`;
    next = "Verder";
  }
  return `<div class="grid2">
    <div class="card stack" style="padding:30px"><p class="hint" style="margin:0">Lees voor:</p><div class="script">${script}</div></div>
    <div class="card stack" style="justify-content:space-between">
      <div class="stack">${side}</div>
      <div class="stack">
        ${ready ? "" : `<p class="hint" style="margin:0">Nog niet iedereen is klaar. Je kunt wachten, of toch doorgaan.</p>`}
        <button class="btn ${ready ? "primary" : ""} big block" data-a="next" data-ready="${ready ? 1 : ""}">${esc(next)}</button>
      </div>
    </div>
  </div>
  <div class="card" style="margin-top:22px"><h3 style="font-size:18px;margin-bottom:10px">Het dorp</h3>
    <div class="players">${s.players.map(pl => `<span class="chip ${pl.alive ? "" : "dead"}">${esc(pl.name)}${pl.alive ? "" : ` <span class="r">${esc(roleName(pl.role))}</span>`}</span>`).join("")}</div></div>`;
}

function hostEnd() {
  const s = S, wolves = s.winner === "wolven";
  return `<div class="card stack" style="text-align:center;padding:40px">
    <div style="margin:0 auto">${wolves ? icon("weerwolf", 110) : icon("burger", 110)}</div>
    <h1 class="winner">${wolves ? "De weerwolven winnen!" : "Het dorp wint!"}</h1>
    <p class="script" style="font-size:26px;margin:0">${wolves ? "De weerwolven zijn even talrijk als de dorpelingen. Het dorp is gevallen." : "Alle weerwolven zijn ontmaskerd. Het dorp kan eindelijk weer rustig slapen."}</p>
    <div class="players" style="justify-content:center;margin-top:10px">${s.players.map(p => `<span class="chip ${p.role === "weerwolf" ? "wolf" : ""}">${esc(p.name)} <span class="r">${esc(roleName(p.role))}</span>${p.alive ? "" : " †"}</span>`).join("")}</div>
    <div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary big" data-a="restart">Nog een potje met dezelfde spelers</button></div>
  </div>`;
}

function rolesOverlay() {
  const s = S, order = ["weerwolf", "ziener", "heks", "jager", "burger"];
  return `<div class="overlay" data-a="closeroles"><div class="card stack" role="dialog" aria-label="Rollen">
    <div class="spread"><h2 style="font-size:28px">Rollen</h2><button class="btn small" data-a="closeroles">Sluiten</button></div>
    <p class="hint" style="margin:0">Alleen voor de verteller. Zorg dat niemand meekijkt.</p>
    ${order.map(r => { const ps = s.players.filter(p => p.role === r); return ps.length ? `<div><b>${esc(roleName(r))}</b><div class="players" style="margin-top:6px">${ps.map(p => `<span class="chip ${p.alive ? "" : "dead"}">${esc(p.name)}</span>`).join("")}</div></div>` : ""; }).join("")}
  </div></div>`;
}

// ===== player =====
function player() {
  const s = S, me = s.me;
  if (!me.role) {
    app.innerHTML = `<div class="wrap stack">
      <div class="spread"><span class="phase">Spel ${esc(s.code)}</span><button class="btn small ghost" data-a="leave">Verlaten</button></div>
      <div class="card stack" style="text-align:center;padding:28px"><div class="moon" style="width:70px;height:70px"></div>
        <h2 style="font-size:30px">Welkom, ${esc(me.name)}</h2>
        <p class="muted" style="margin:0">Je zit erin. Wacht tot de verteller de rollen uitdeelt. Houd je telefoon bij de hand, en verborgen voor je buren.</p></div>
      <div class="card"><h3 style="font-size:18px;margin-bottom:10px">Al in het dorp (${s.players.length})</h3>
        <div class="players">${s.players.map(p => `<span class="chip">${esc(p.name)}</span>`).join("")}</div></div>
    </div>`;
    return;
  }
  const role = ROLE[me.role];
  let main = "";
  const others = s.players.filter(p => p.alive && p.id !== me.id);
  const pick = (list, kind, sel, extra, cls) => `<div class="targets">${list.map(p => `<button class="target ${cls || ""}" data-a="act" data-kind="${kind}" data-target="${p.id}" ${extra ? `data-extra="${extra}"` : ""} aria-pressed="${sel === p.id}">${esc(p.name)}${p.role && p.id !== me.id && s.phase !== "end" && me.role === "weerwolf" && p.role === "weerwolf" ? "<small>weerwolf</small>" : ""}</button>`).join("")}</div>`;
  const mine = k => (s.mine[k] || {});

  if (s.phase === "hunter" && s.hunter && s.hunter.id === me.id) {
    main = `<div class="card stack"><span class="phase">Je laatste schot</span><h2 style="font-size:28px">Je bent geraakt… maar je hebt nog één kogel.</h2>
      <p class="muted" style="margin:0">Kies wie je meeneemt. Je kunt wisselen tot de verteller verdergaat.</p>${pick(others, "hunter", mine("hunter").target)}</div>`;
  } else if (s.phase === "end") {
    const won = (role.team === "wolven") === (s.winner === "wolven");
    main = `<div class="card stack" style="text-align:center"><div class="big-emoji">${won ? "🏆" : "🌑"}</div>
      <h2 style="font-size:32px">${s.winner === "wolven" ? "De weerwolven winnen!" : "Het dorp wint!"}</h2>
      <p style="margin:0;font-weight:800">${won ? "Jij hoort bij de winnaars." : "Helaas, jouw kant heeft verloren."}</p>
      <div class="stack" style="text-align:left">${rolesList(s.players)}</div>
      <p class="muted" style="margin:0">Wacht op de verteller voor een nieuw potje.</p></div>`;
  } else if (!me.alive) {
    main = `<div class="dead-banner">Je bent dood. Je mag blijven meekijken, maar zeg niets meer, ook niet met je gezicht!</div>
      <div class="card stack"><span class="phase">${esc(phaseLabel(s))}</span><h3 style="font-size:22px;margin:0">Wat bekend is</h3><p class="muted" style="margin:0">Je ziet alleen de rollen van wie al dood is. De rest blijft geheim, ook voor jou.</p>${rolesList(s.players)}</div>`;
  } else if (s.phase === "night") {
    if (me.role === "weerwolf") {
      const victims = others.filter(p => p.role !== "weerwolf");
      const pack = (s.wolves || []).filter(w => w.alive);
      const nameOf = id => (s.players.find(p => p.id === id) || {}).name;
      main = `<div class="card stack"><span class="phase">Nacht ${s.round} · Weerwolven</span><h2 style="font-size:28px">Wie wordt vannacht jullie slachtoffer?</h2>
        ${pack.length > 1 ? `<div class="muted">${pack.map(w => `${esc(w.name)}: <b style="color:var(--text)">${w.target ? esc(nameOf(w.target)) : "kiest nog…"}</b>`).join("<br>")}</div><p class="muted" style="margin:0">Kies samen hetzelfde slachtoffer. Bij verschil beslist het lot.</p>` : ""}
        ${pick(victims, "wolf", mine("wolf").target, "", "wolfpick")}</div>`;
    } else if (me.role === "ziener") {
      main = s.seer
        ? `<div class="card stack"><span class="phase">Nacht ${s.round} · Ziener</span><div class="result ${s.seer.role === "weerwolf" ? "wolf" : ""}"><p style="margin:0" class="muted">Je kijkt in de ziel van</p><h2 style="font-size:30px">${esc(s.seer.name)}</h2><p style="margin:6px 0 0;font-size:20px;font-weight:800">${esc(s.seer.name)} is ${s.seer.role === "weerwolf" ? "een <span style='color:#ffb3b8'>weerwolf</span>!" : "<span style='color:var(--amber)'>" + esc(roleName(s.seer.role).toLowerCase()) + "</span>."}</p></div><p class="muted" style="margin:0">Onthoud het goed: na deze nacht zie je dit niet meer.</p></div>`
        : `<div class="card stack"><span class="phase">Nacht ${s.round} · Ziener</span><h2 style="font-size:28px">Van wie wil je de rol zien?</h2><p class="muted" style="margin:0">Je mag één keer kiezen.</p>${pick(others, "seer", null)}</div>`;
    } else {
      main = `<div class="card stack"><span class="phase">Nacht ${s.round}</span><h2 style="font-size:28px">Wie vertrouw jij het minst?</h2>
        <p class="muted" style="margin:0">Iedereen tikt 's nachts iemand aan, zodat niemand kan zien wie er echt iets doet. Jouw keuze heeft geen gevolgen.</p>${pick(others, "dummy", mine("dummy").target)}</div>`;
    }
  } else if (s.phase === "witch") {
    if (me.role === "heks" && s.witch) {
      const w = s.witch, choice = mine("witch");
      main = `<div class="card stack"><span class="phase">Nacht ${s.round} · Heks</span>
        <h2 style="font-size:26px">${w.victim ? `De weerwolven hebben <span style="color:#ffb3b8">${esc(w.victim.name)}</span> gekozen.` : "De weerwolven hebben vannacht niemand gekozen."}</h2>
        ${w.victim && w.save ? `<button class="btn ${choice.extra === "save" ? "primary" : ""} big block" data-a="act" data-kind="witch" data-extra="save">Red ${esc(w.victim.name)} met je levensdrank</button>` : ""}
        ${!w.save ? `<p class="muted" style="margin:0">Je levensdrank is op.</p>` : ""}
        ${w.kill ? `<p style="margin:6px 0 0;font-weight:800">Of vergiftig iemand:</p>${pick(others, "witch", choice.extra === "kill" ? choice.target : null, "kill", "wolfpick")}` : `<p class="muted" style="margin:0">Je gifdrank is op.</p>`}
        <button class="btn ${choice.extra === "skip" ? "primary" : "ghost"} block" data-a="act" data-kind="witch" data-extra="skip">Niets doen</button>
        ${choice.extra ? `<p class="muted" style="margin:0">Je keuze is doorgegeven. Je kunt nog wisselen tot de verteller verdergaat.</p>` : ""}</div>`;
    } else {
      main = `<div class="card stack"><span class="phase">Nacht ${s.round}</span><h2 style="font-size:28px">Wie vind jij verdacht?</h2>
        <p class="muted" style="margin:0">De heks is aan het werk. Tik ook nu iemand aan, zodat niemand kan zien wie de heks is. Jouw keuze heeft geen gevolgen.</p>${pick(others, "wdummy", mine("wdummy").target)}</div>`;
    }
  } else if (s.phase === "day") {
    main = `<div class="card stack"><span class="phase">Dag ${s.round}</span><h2 style="font-size:28px">Het dorp wordt wakker</h2>
      ${s.last_deaths.length ? s.last_deaths.map(d => `<p style="margin:0;font-size:18px"><b style="color:#ffb3b8">${esc(d.name)}</b> is ${CAUSE[d.cause]}. ${esc(d.name)} was <b>${esc(roleName(d.role))}</b>.</p>`).join("") : `<p style="margin:0;font-size:18px">Vannacht is niemand gestorven.</p>`}
      <p class="muted" style="margin:0">Overleg met elkaar: wie is de weerwolf? Straks stem je hier.</p></div>`;
  } else if (s.phase === "vote") {
    const v = mine("vote").target, vn = v && (s.players.find(p => p.id === v) || {}).name;
    main = `<div class="card stack"><span class="phase">Dag ${s.round} · Stemming</span><h2 style="font-size:28px">Wie moet het dorp verlaten?</h2>
      ${vn ? `<p class="muted" style="margin:0">Je stemt op <b style="color:var(--text)">${esc(vn)}</b>. Je kunt nog wisselen.</p>` : ""}${pick(others, "vote", v)}</div>`;
  } else if (s.phase === "verdict" || s.phase === "hunter") {
    main = `<div class="card stack"><span class="phase">Dag ${s.round} · Uitslag</span>
      ${s.last_deaths.length ? s.last_deaths.map(d => `<p style="margin:0;font-size:18px"><b style="color:#ffb3b8">${esc(d.name)}</b> is ${CAUSE[d.cause]}. ${esc(d.name)} was <b>${esc(roleName(d.role))}</b>.</p>`).join("") : `<p style="margin:0;font-size:18px">Niemand vertrekt vandaag.</p>`}
      ${s.phase === "hunter" ? `<p class="muted" style="margin:0">De jager kiest zijn laatste doelwit…</p>` : `<p class="muted" style="margin:0">Straks valt de nacht weer.</p>`}</div>`;
  }

  app.innerHTML = `<div class="wrap stack">
    <div class="rolebar"><div class="spread" style="margin-bottom:8px"><span class="phase">${esc(me.name)} · spel ${esc(s.code)}</span><button class="btn small ghost" data-a="leave">Verlaten</button></div>
      <button class="peek" data-peek aria-label="Houd ingedrukt om je rol te zien">Houd ingedrukt om je rol te zien</button>
      <div id="rolecard" hidden style="margin-top:10px">${roleCard(me.role)}</div></div>
    ${main}
  </div>`;
}
function rolesList(players) {
  return ["weerwolf", "ziener", "heks", "jager", "burger"].map(r => {
    const ps = players.filter(p => p.role === r); if (!ps.length) return "";
    return `<div class="rolegroup ${r === "weerwolf" ? "wolf" : ""}"><span class="ricon">${icon(r, 34)}</span><div><b>${esc(ps.length > 1 ? ({weerwolf:"Weerwolven", burger:"Burgers"}[r] || roleName(r)) : roleName(r))}</b>
      <div class="rnames">${ps.map(p => `<span class="${p.alive ? "" : "gone"}">${esc(p.name)}${p.alive ? "" : " †"}</span>`).join("")}</div></div></div>`;
  }).join("") + (players.some(p => !p.role) ? `<div class="rolegroup"><span class="ricon" style="font-size:24px;font-weight:800;color:var(--muted)">?</span><div><b>Nog geheim</b>
      <div class="rnames">${players.filter(p => !p.role).map(p => `<span>${esc(p.name)}</span>`).join("")}</div></div></div>` : "");
}
function phaseLabel(s) { return {night:`Nacht ${s.round}`, witch:`Nacht ${s.round}`, day:`Dag ${s.round}`, vote:`Dag ${s.round} · stemming`, verdict:`Dag ${s.round} · uitslag`, hunter:"De jager"}[s.phase] || ""; }
function waitCard(phase, title, text) { return `<div class="card stack" style="text-align:center;padding:30px"><span class="phase">${esc(phase)}</span><div class="moon" style="width:60px;height:60px"></div><h2 style="font-size:26px">${esc(title)}</h2><p class="muted" style="margin:0">${esc(text)}</p></div>`; }
function roleCard(r) {
  const R = ROLE[r]; const mates = r === "weerwolf" ? S.players.filter(p => p.role === "weerwolf" && p.id !== S.me.id) : [];
  return `<div class="rolecard ${r === "weerwolf" ? "wolf" : ""}"><div class="art">${ICON[r]}</div><p class="phase" style="margin:0">Jouw rol</p><h2>${esc(R.name)}</h2><p>${esc(R.text)}</p>
    ${mates.length ? `<p style="font-weight:800">Je mede-weerwolven: ${mates.map(m => esc(m.name)).join(", ")}</p>` : ""}</div>`;
}

// ---------- input ----------
function showPeek(on) { const c = $("#rolecard"), b = $("[data-peek]"); if (!c) return; c.hidden = !on; b.textContent = on ? "Loslaten om te verbergen" : "Houd ingedrukt om je rol te zien"; }
document.addEventListener("pointerdown", e => { if (e.target.closest("[data-peek]")) { e.preventDefault(); showPeek(true); } });
["pointerup", "pointercancel", "pointerleave"].forEach(t => document.addEventListener(t, e => { if ($("#rolecard") && !$("#rolecard").hidden && (t !== "pointerleave" || e.target.closest && e.target.closest("[data-peek]"))) showPeek(false); }, true));
document.addEventListener("keydown", e => { if (e.target.matches && e.target.matches("[data-peek]") && (e.key === " " || e.key === "Enter")) { e.preventDefault(); showPeek(true); } });
document.addEventListener("keyup", e => { if (e.target.matches && e.target.matches("[data-peek]")) showPeek(false); });
document.addEventListener("contextmenu", e => { if (e.target.closest("[data-peek]")) e.preventDefault(); });

document.addEventListener("click", async e => {
  const el = e.target.closest("[data-a]"); if (!el) return;
  const a = el.dataset.a;
  if (a === "host") {
    el.disabled = true;
    try { const r = await rpc("ww_new", {}); saveSession({role:"host", code:r.code, token:r.host_token}); cfg = {weerwolf:null, ziener:true, heks:true, jager:true}; S = null; render(true); connect(); }
    catch (err) { toast(err.message); el.disabled = false; }
    return;
  }
  if (a === "join") return joinScreen("");
  if (a === "leave") {
    if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = "Zeker? Tik nogmaals"; setTimeout(() => { el.dataset.sure = ""; el.textContent = session && session.role === "host" ? "Stoppen" : "Verlaten"; }, 3000); return; }
    stop(); saveSession(null); S = null; showRoles = false; return render(true);
  }
  if (a === "roles") { showRoles = true; return render(true); }
  if (a === "closeroles") { if (el.classList.contains("overlay") && e.target !== el) return; showRoles = false; return render(true); }
  if (a === "toggle") { cfg[el.dataset.k] = !cfg[el.dataset.k]; return render(true); }
  if (a === "wolves") { cfg._auto = false; cfg.weerwolf = Math.max(1, cfg.weerwolf + Number(el.dataset.d)); return render(true); }
  if (busy) return;
  busy = true;
  try {
    let r;
    if (a === "kick") r = await rpc("ww_kick", {p_code: session.code, p_host: session.token, p_player: el.dataset.id});
    else if (a === "start") r = await rpc("ww_start", {p_code: session.code, p_host: session.token, p_roles: {weerwolf: cfg.weerwolf, ziener: cfg.ziener ? 1 : 0, heks: cfg.heks ? 1 : 0, jager: cfg.jager ? 1 : 0}});
    else if (a === "restart") { cfg._auto = true; r = await rpc("ww_restart", {p_code: session.code, p_host: session.token}); }
    else if (a === "next") {
      if (!el.dataset.ready && !el.dataset.sure) { el.dataset.sure = 1; el.textContent = "Toch doorgaan? Klik nogmaals"; busy = false; return; }
      r = await rpc("ww_advance", {p_code: session.code, p_host: session.token});
    }
    else if (a === "act") r = await rpc("ww_act", {p_code: session.code, p_token: session.token, p_kind: el.dataset.kind, p_target: el.dataset.target || null, p_extra: el.dataset.extra || null});
    if (r && r.ok === false) toast(REASON[r.reason] || "Dat lukte niet.");
    await load();
  } catch (err) { toast(err.message); }
  busy = false;
});

// ---------- start ----------
if (!sb) { app.innerHTML = `<div class="center"><div class="card"><h2>Geen verbinding</h2><p class="muted">De database is niet ingesteld (config.js).</p></div></div>`; }
else { render(true); if (session) connect(); }
