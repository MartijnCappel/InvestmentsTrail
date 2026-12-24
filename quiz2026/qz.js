// Quiz van 2026 — the quizmaster's big screen and every player's phone, in one page.
// Correct answers stay in the database until the reveal; the qz_* functions decide what each screen sees.
"use strict";
const CFG = window.QZ_CONFIG || {};
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const app = $("#app");
let sb = null;
try { sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {auth:{persistSession:false}}); } catch (e) { sb = null; }

const SHAPE = [
  '<svg class="shape" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5 L36 34 H4 Z" fill="currentColor"/></svg>',
  '<svg class="shape" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 L37 20 L20 37 L3 20 Z" fill="currentColor"/></svg>',
  '<svg class="shape" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="currentColor"/></svg>',
  '<svg class="shape" viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="5" width="30" height="30" rx="4" fill="currentColor"/></svg>',
];
const TOPIC_ICON = {Sport:"⚽", Nieuws:"📰", Muziek:"🎵", Zandvoort:"🏁", Suriname:"🇸🇷", Hoofddorp:"🏙️"};
const REASON = {code:"Die spelcode bestaat niet.", ended:"Deze quiz is al afgelopen.", name:"Vul je naam in.", full:"De quiz zit vol.",
  few:"Er doet nog niemand mee.", topics:"Kies minstens één onderwerp.", late:"Te laat! De tijd was al om.", already:"Je had al geantwoord.",
  choice:"Dat antwoord kan niet.", closed:"Deze vraag is al gesloten.", host:"Je bent niet de quizmaster van dit spel."};

// ---------- session ----------
const KEY = "qz-session";
let session = null;
try { session = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { session = null; }
function saveSession(s) { session = s; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch (e) {} }
function toast(msg) {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const t = document.createElement("div"); t.className = "toast"; t.role = "alert"; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
async function rpc(fn, args) {
  if (!sb) throw new Error("Geen verbinding met de database.");
  const {data, error} = await sb.rpc(fn, args);
  if (error) throw new Error("Geen verbinding met de database.");
  return data;
}

// ---------- live state ----------
let S = null, lastKey = "", channel = null, poll = null, busy = false, offset = 0, revealing = false;
function connect() {
  if (channel && sb) sb.removeChannel(channel);
  if (sb) channel = sb.channel("qz-" + session.code)
    .on("postgres_changes", {event:"*", schema:"public", table:"qz_ticks", filter:`code=eq.${session.code}`}, () => load())
    .subscribe();
  clearInterval(poll); poll = setInterval(() => document.visibilityState === "visible" && load(), 2500);
  load();
}
function stop() { clearInterval(poll); if (channel && sb) sb.removeChannel(channel); channel = null; }
async function load() {
  if (!session) return;
  try {
    const t0 = Date.now();
    const s = await rpc("qz_state", {p_code: session.code, p_token: session.token});
    if (!s) { saveSession(null); S = null; stop(); toast("Deze quiz bestaat niet meer."); return render(true); }
    offset = new Date(s.now).getTime() - (t0 + Date.now()) / 2;   // server clock minus ours
    S = s;
    const {now, ...rest} = s;
    const k = JSON.stringify(rest);
    if (k !== lastKey) { lastKey = k; render(); }
  } catch (e) { /* keep the screen; the next poll tries again */ }
}
const remaining = () => S && S.q_ends ? Math.max(0, (new Date(S.q_ends).getTime() - (Date.now() + offset)) / 1000) : 0;

// timers tick without re-rendering; the quizmaster closes the question when time is up or everyone answered
setInterval(() => {
  if (!S || S.phase !== "question") return;
  const r = remaining(), frac = S.seconds ? r / S.seconds : 0;
  document.querySelectorAll("[data-num]").forEach(el => el.textContent = Math.ceil(r));
  document.querySelectorAll("[data-bar]").forEach(el => el.style.width = (100 * frac) + "%");
  if (session && session.role === "host" && !revealing && (r <= 0 || (S.players.length && S.answered >= S.players.length))) {
    revealing = true;
    rpc("qz_reveal", {p_code: session.code, p_host: session.token}).then(load).catch(() => {}).finally(() => setTimeout(() => revealing = false, 800));
  }
}, 200);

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
    <div class="hero"><div class="badge26">26</div><h1>Quiz van <span>2026</span></h1>
      <p class="muted" style="font-size:18px;margin:12px 0 0">Gekke, verrassende en leerzame vragen over het afgelopen jaar: sport, nieuws, muziek, Zandvoort, Suriname en Hoofddorp.</p></div>
    <button class="choice" data-a="host"><span class="ic">🖥️</span><span><b>Ik ben de quizmaster</b><span class="muted">Open dit op een laptop of groot scherm. Hier verschijnen de vragen en de tussenstand.</span></span></button>
    <button class="choice" data-a="join"><span class="ic">📱</span><span><b>Ik doe mee</b><span class="muted">Open dit op je telefoon en vul de code van het grote scherm in.</span></span></button>
    <details class="card"><summary style="cursor:pointer;font-weight:700">Hoe werkt het?</summary>
      <div class="muted" style="margin-top:10px">
      <p>Iedereen scant de QR-code op het grote scherm en vult zijn naam in. Bij elke vraag tik je op je telefoon het antwoord aan. Hoe sneller je het goed hebt, hoe meer punten: tot 1000 per vraag.</p>
      <p>Is de tijd om, of heeft iedereen geantwoord? Dan zie je het goede antwoord, een leuk weetje en de tussenstand.</p>
      <p><b>Sta je onderaan?</b> Dan krijg je een hulpje: bij de volgende vraag zie je maar twee antwoorden in plaats van vier. Wie op één na laatste staat, krijgt er drie.</p></div></details>
  </div>`;
}

function joinScreen(code) {
  app.innerHTML = `<div class="wrap stack">
    <a class="back" href="./">← Terug</a>
    <h1 style="font-size:42px;margin-top:10px">Meedoen</h1>
    <form class="card stack" id="join">
      <div><label class="lbl" for="jc">Code van het grote scherm</label><input class="field code" id="jc" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(code || "")}" required></div>
      <div><label class="lbl" for="jn">Je naam</label><input class="field" id="jn" maxlength="20" autocomplete="nickname" required></div>
      <button class="btn hot big block" type="submit">Doe mee</button>
    </form>
  </div>`;
  (code ? $("#jn") : $("#jc")).focus();
  $("#join").onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector("button"); btn.disabled = true;
    try {
      const r = await rpc("qz_join", {p_code: $("#jc").value, p_name: $("#jn").value, p_token: null});
      if (!r || !r.ok) { toast(REASON[r && r.reason] || "Dat lukte niet."); btn.disabled = false; return; }
      saveSession({role:"player", code: $("#jc").value.toUpperCase().replace(/[^A-Z]/g, ""), token: r.token});
      history.replaceState(null, "", location.pathname);
      S = null; render(true); connect();
    } catch (err) { toast(err.message); btn.disabled = false; }
  };
}

// ===== quizmaster =====
let cfg = {count: 15, seconds: 20, topics: null};
let topicList = null;
async function loadTopics() { try { topicList = await rpc("qz_topics", {}); if (!cfg.topics) cfg.topics = topicList.map(t => t.topic); render(true); } catch (e) {} }

function host() {
  const s = S;
  const pill = {lobby:"Wachtkamer", question:`Vraag ${s.idx + 1} van ${s.total}`, reveal:`Vraag ${s.idx + 1} van ${s.total}`, end:"Einduitslag"}[s.phase];
  let body = s.phase === "lobby" ? hostLobby() : s.phase === "question" ? hostQuestion() : s.phase === "reveal" ? hostReveal() : hostEnd();
  app.innerHTML = `<div class="wrap wide">
    <div class="top">
      <div class="brand"><span class="mini">26</span><h2 style="font-size:28px">Quiz van 2026</h2><span class="pill">${esc(pill)}</span></div>
      <div class="row">
        ${s.phase !== "lobby" ? `<span class="pill">${s.players.length} spelers</span>` : ""}
        <span class="pill">Meedoen met code <b style="letter-spacing:.12em;color:var(--pink)">${esc(s.code)}</b></span>
        <button class="btn small ghost" data-a="leave">Stoppen</button>
      </div>
    </div>
    ${body}
  </div>`;
  if (s.phase === "lobby") {
    const url = location.origin + location.pathname + "?code=" + s.code;
    try { new QRCode($("#qr"), {text:url, width:180, height:180, colorDark:"#1C1940", colorLight:"#ffffff"}); } catch (e) { $("#qr") && ($("#qr").hidden = true); }
    if (!topicList) loadTopics();
  }
}

function hostLobby() {
  const s = S, n = s.players.length;
  const total = topicList ? topicList.filter(t => (cfg.topics || []).includes(t.topic)).reduce((a, t) => a + t.count, 0) : 0;
  const seg = (key, vals, label) => `<div class="seg" role="group" aria-label="${label}">${vals.map(([v, l]) => `<button data-a="set" data-k="${key}" data-v="${v}" aria-pressed="${cfg[key] === v}">${l}</button>`).join("")}</div>`;
  return `<div class="grid2">
    <div class="card stack">
      <div class="spread" style="align-items:flex-start">
        <div><p class="muted" style="margin:0;font-size:19px">Scan de QR-code met je telefoon, of ga naar deze pagina, kies <b>Ik doe mee</b> en vul in:</p>
          <div class="joincode" style="margin-top:10px">${esc(s.code)}</div></div>
        <div class="qr" id="qr" aria-label="QR-code om mee te doen"></div>
      </div>
      <h3 style="font-size:24px;margin-top:4px">Spelers (${n})</h3>
      <div class="chips">${n ? s.players.map(p => `<span class="chip">${esc(p.name)}<button data-a="kick" data-id="${p.id}" aria-label="${esc(p.name)} verwijderen" title="Verwijderen">×</button></span>`).join("") : `<span class="muted">Nog niemand. Namen verschijnen hier zodra spelers meedoen.</span>`}</div>
    </div>
    <div class="card stack">
      <h3 style="font-size:24px">Instellingen</h3>
      <div><p class="kicker" style="margin:0 0 8px">Aantal vragen</p>${seg("count", [[10, "10"], [15, "15"], [20, "20"], [100, `Alles${total ? " (" + total + ")" : ""}`]], "Aantal vragen")}</div>
      <div><p class="kicker" style="margin:0 0 8px">Tijd per vraag</p>${seg("seconds", [[15, "15 sec"], [20, "20 sec"], [30, "30 sec"]], "Tijd per vraag")}</div>
      <div><p class="kicker" style="margin:0 0 8px">Onderwerpen</p>
        <div class="chips">${topicList ? topicList.map(t => `<button class="tgl" data-a="topic" data-t="${esc(t.topic)}" aria-pressed="${(cfg.topics || []).includes(t.topic)}">${TOPIC_ICON[t.topic] || ""} ${esc(t.topic)} <small>${t.count}</small></button>`).join("") : `<span class="muted">Laden…</span>`}</div></div>
      ${n ? "" : `<p class="muted" style="margin:0">Wacht tot er minstens één speler meedoet.</p>`}
      <button class="btn hot big block" data-a="start" ${n && (cfg.topics || []).length ? "" : "disabled"}>Start de quiz</button>
    </div>
  </div>`;
}

function optTiles(q, opts) {
  return `<div class="opts">${q.options.map((o, i) => {
    const cls = opts && opts.correct != null ? (i === opts.correct ? "right" : "dim") : "";
    return `<div class="opt o${i} ${cls}">${SHAPE[i]}<span>${esc(o)}</span>${opts && opts.dist ? `<span class="count">${opts.dist[i]}</span>` : ""}</div>`;
  }).join("")}</div>`;
}

function hostQuestion() {
  const s = S, q = s.question, r = remaining();
  return `<div class="stack" style="gap:22px">
    <div class="row"><span class="topic">${TOPIC_ICON[q.topic] || ""} ${esc(q.topic)}</span></div>
    <div class="qtext">${esc(q.q)}</div>
    ${optTiles(q)}
    <div class="card"><div class="timer"><span class="num" data-num>${Math.ceil(r)}</span><div class="tbar"><i data-bar style="width:${100 * r / s.seconds}%"></i></div>
      <div style="text-align:right"><div style="font-family:var(--f-display);font-weight:800;font-size:34px">${s.answered}/${s.players.length}</div><div class="muted">geantwoord</div></div></div>
      ${s.helped ? `<p class="muted" style="margin:10px 0 0">💡 ${s.helped === 1 ? "1 speler krijgt" : s.helped + " spelers krijgen"} een hulpje met minder keuzes.</p>` : ""}</div>
  </div>`;
}

function board(players, limit) {
  const list = players.slice(0, limit);
  return `<div class="board">${list.map(p => {
    const mv = p.prev ? p.prev - p.rank : 0;
    return `<div class="r ${p.rank === 1 ? "top1" : ""}"><span class="pos">${p.rank}</span><span style="overflow-wrap:anywhere">${esc(p.name)}</span>
      <span class="move ${mv > 0 ? "up" : mv < 0 ? "down" : ""}">${mv > 0 ? "▲" + mv : mv < 0 ? "▼" + (-mv) : ""}</span>
      <span class="sc">${p.score}${p.gain ? ` <span class="gain">+${p.gain}</span>` : ""}</span></div>`;
  }).join("")}${players.length > limit ? `<p class="muted" style="margin:4px 0 0;text-align:center">en nog ${players.length - limit} spelers</p>` : ""}</div>`;
}

function hostReveal() {
  const s = S, q = s.question, last = s.idx + 1 >= s.total, good = s.dist[s.correct], total = s.dist.reduce((a, b) => a + b, 0);
  return `<div class="grid2" style="grid-template-columns:1.35fr 1fr">
    <div class="stack" style="gap:18px">
      <div class="row"><span class="topic">${TOPIC_ICON[q.topic] || ""} ${esc(q.topic)}</span><span class="muted" style="font-weight:700">${good} van ${s.players.length} goed${total < s.players.length ? ` · ${s.players.length - total} te laat` : ""}</span></div>
      <div class="qtext" style="font-size:clamp(26px,2.6vw,38px)">${esc(q.q)}</div>
      ${optTiles(q, {correct: s.correct, dist: s.dist})}
      ${s.fact ? `<div class="fact"><b>Wist je dat?</b>${esc(s.fact)}</div>` : ""}
    </div>
    <div class="card stack">
      <h3 style="font-size:26px">Tussenstand</h3>
      ${board(s.players, 8)}
      <button class="btn hot big block" data-a="next" style="margin-top:auto">${last ? "Naar de einduitslag 🏆" : "Volgende vraag →"}</button>
    </div>
  </div>`;
}

function hostEnd() {
  const s = S, p = s.players, at = i => p[i] || null;
  const col = (pl, cls, place) => `<div class="p ${cls}">${pl ? `<div class="nm">${esc(pl.name)}</div><div class="pt">${pl.score} punten</div>` : `<div class="nm">&nbsp;</div><div class="pt">&nbsp;</div>`}<div class="blk">${place}</div></div>`;
  return `<div class="stack" style="gap:24px">
    <h1 style="text-align:center;font-size:clamp(40px,5vw,64px)">${at(0) ? `🏆 ${esc(at(0).name)} wint de Quiz van 2026!` : "Einde van de quiz"}</h1>
    <div class="podium">${col(at(1), "p2", 2)}${col(at(0), "p1", 1)}${col(at(2), "p3", 3)}</div>
    ${p.length > 3 ? `<div class="card" style="max-width:820px;margin:0 auto;width:100%">${board(p.slice(3).map(x => ({...x, gain:0, prev:null})), 30)}</div>` : ""}
    <div class="row" style="justify-content:center"><button class="btn hot big" data-a="restart">Nog een ronde met dezelfde spelers</button></div>
  </div>`;
}

// ===== player =====
function player() {
  const s = S, me = s.me, mine = s.mine, rankOf = (s.players.find(p => p.id === me.id) || {}).rank;
  let main = "";
  if (s.phase === "lobby") {
    main = `<div class="card stack" style="text-align:center;padding:28px"><div class="badge26" style="margin:0 auto">26</div>
      <h2 style="font-size:32px">Je doet mee, ${esc(me.name)}!</h2>
      <p class="muted" style="margin:0">Kijk naar het grote scherm. De quiz begint zodra de quizmaster op start drukt.</p></div>
      <div class="card"><p class="kicker" style="margin:0 0 10px">Al binnen (${s.players.length})</p><div class="chips">${s.players.map(p => `<span class="chip">${esc(p.name)}</span>`).join("")}</div></div>`;
  } else if (s.phase === "question") {
    const q = s.question, hidden = s.hidden || [];
    if (mine) {
      main = `<div class="card stack" style="text-align:center;padding:28px"><p class="kicker" style="margin:0">Vraag ${s.idx + 1} van ${s.total}</p>
        <div class="opt o${mine.choice}" style="justify-content:center;min-height:70px">${SHAPE[mine.choice]}<span>${esc(q.options[mine.choice])}</span></div>
        <h2 style="font-size:28px">Antwoord binnen!</h2><p class="muted" style="margin:0">Even wachten tot de tijd om is…</p>
        <div class="ptimer"><i data-bar style="width:${100 * remaining() / s.seconds}%"></i></div></div>`;
    } else {
      main = `<div class="stack">
        <div class="spread"><span class="topic">${TOPIC_ICON[q.topic] || ""} ${esc(q.topic)}</span><span style="font-family:var(--f-display);font-weight:800;font-size:28px" data-num>${Math.ceil(remaining())}</span></div>
        <div class="ptimer"><i data-bar style="width:${100 * remaining() / s.seconds}%"></i></div>
        <h2 style="font-size:24px;line-height:1.2">${esc(q.q)}</h2>
        ${hidden.length ? `<div class="help">💡 Hulpje! Je staat ${hidden.length === 2 ? "onderaan" : "bijna onderaan"}, dus je krijgt ${4 - hidden.length} keuzes in plaats van 4.</div>` : ""}
        <div class="pbtns">${q.options.map((o, i) => hidden.includes(i) ? "" : `<button class="pbtn o${i}" data-a="answer" data-c="${i}">${SHAPE[i]}<span>${esc(o)}</span></button>`).join("")}</div>
      </div>`;
    }
  } else if (s.phase === "reveal") {
    const q = s.question, good = mine && mine.correct;
    main = `<div class="verdict ${mine ? (good ? "good" : "bad") : "none"}">
        <h2>${mine ? (good ? "Goed! 🎉" : "Helaas…") : "Te laat!"}</h2>
        <div class="pts">${good ? "+" + mine.points + " punten" : "0 punten"}</div></div>
      <div class="card stack">
        <p class="kicker" style="margin:0">Het goede antwoord</p>
        <div class="opt o${s.correct}" style="min-height:64px">${SHAPE[s.correct]}<span>${esc(q.options[s.correct])}</span></div>
        ${s.fact ? `<p class="muted" style="margin:0">${esc(s.fact)}</p>` : ""}</div>
      <div class="card spread"><div><p class="kicker" style="margin:0">Jouw plek</p><div class="rankbig">${rankOf}<span style="font-size:24px;color:var(--muted)">/${s.players.length}</span></div></div>
        <div style="text-align:right"><p class="kicker" style="margin:0">Score</p><div style="font-family:var(--f-display);font-weight:800;font-size:36px">${me.score}</div></div></div>`;
  } else if (s.phase === "end") {
    const medal = ["🥇", "🥈", "🥉"][rankOf - 1] || "🎉";
    main = `<div class="card stack" style="text-align:center;padding:28px"><div style="font-size:64px;line-height:1">${medal}</div>
      <p class="kicker" style="margin:0">Einduitslag</p><div class="rankbig">${rankOf}e plek</div>
      <p style="margin:0;font-weight:700">${me.score} punten · van de ${s.players.length} spelers</p>
      <p class="muted" style="margin:0">Bedankt voor het meespelen! Kijk op het grote scherm voor het podium.</p></div>
      <div class="card"><p class="kicker" style="margin:0 0 10px">Top 3</p>${board(s.players.slice(0, 3).map(x => ({...x, gain:0, prev:null})), 3)}</div>`;
  }
  app.innerHTML = `<div class="wrap">
    <div class="pbar"><span class="kicker">${esc(me.name)} · ${me.score} punten</span><button class="btn small ghost" data-a="leave">Verlaten</button></div>
    <div class="stack">${main}</div>
  </div>`;
}

// ---------- input ----------
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-a]"); if (!el) return;
  const a = el.dataset.a;
  if (a === "host") {
    el.disabled = true;
    try { const r = await rpc("qz_new", {}); saveSession({role:"host", code:r.code, token:r.host_token}); S = null; render(true); connect(); }
    catch (err) { toast(err.message); el.disabled = false; }
    return;
  }
  if (a === "join") return joinScreen("");
  if (a === "leave") {
    if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = "Zeker? Tik nogmaals"; setTimeout(() => { el.dataset.sure = ""; el.textContent = session && session.role === "host" ? "Stoppen" : "Verlaten"; }, 3000); return; }
    stop(); saveSession(null); S = null; return render(true);
  }
  if (a === "set") { cfg[el.dataset.k] = Number(el.dataset.v); return render(true); }
  if (a === "topic") {
    const t = el.dataset.t, cur = new Set(cfg.topics || []);
    cur.has(t) ? cur.delete(t) : cur.add(t); cfg.topics = [...cur]; return render(true);
  }
  if (busy) return;
  busy = true;
  try {
    let r;
    if (a === "kick") r = await rpc("qz_kick", {p_code: session.code, p_host: session.token, p_player: el.dataset.id});
    else if (a === "start") r = await rpc("qz_start", {p_code: session.code, p_host: session.token, p_settings: {count: cfg.count, seconds: cfg.seconds, topics: cfg.topics}});
    else if (a === "next") r = await rpc("qz_next", {p_code: session.code, p_host: session.token});
    else if (a === "restart") r = await rpc("qz_restart", {p_code: session.code, p_host: session.token});
    else if (a === "answer") {
      document.querySelectorAll(".pbtn").forEach(b => b.disabled = true);
      r = await rpc("qz_answer", {p_code: session.code, p_token: session.token, p_choice: Number(el.dataset.c)});
    }
    if (r && r.ok === false) toast(REASON[r.reason] || "Dat lukte niet.");
    await load();
    if (r && r.ok === false) render(true);
  } catch (err) { toast(err.message); render(true); }
  busy = false;
});

// ---------- start ----------
if (!sb) { app.innerHTML = `<div class="center"><div class="card"><h2>Geen verbinding</h2><p class="muted">De database is niet ingesteld (config.js).</p></div></div>`; }
else { render(true); if (session) connect(); }
