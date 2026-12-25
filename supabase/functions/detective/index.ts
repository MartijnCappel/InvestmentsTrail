// Supabase Edge Function "detective": Claude plays the suspects of "Moord in sporthal De Kolk".
//
// The database decides everything that matters (who may ask, which evidence a detective has,
// whether a question causes a breakthrough); this function only writes the suspect's words.
// Without the ANTHROPIC_API_KEY secret, or when Claude can't be reached, suspects answer with
// written lines, so the game stays playable.
//
// Secrets: ANTHROPIC_API_KEY (required for AI), DETECTIVE_MODEL (optional, default claude-haiku-5-5).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.

import { STYLE, INNOCENT, GUILTY, CASES, NOT_RELEVANT, TRUTH_SPORTHAL } from "./cases.ts";

const env = (k: string) => (globalThis as any).Deno?.env.get(k) ?? (globalThis as any).process?.env?.[k];
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];

async function db(fn: string, args: Record<string, unknown>) {
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: env("SUPABASE_SERVICE_ROLE_KEY"), Authorization: `Bearer ${env("SUPABASE_SERVICE_ROLE_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`db ${fn} ${r.status} ${await r.text()}`);
  return r.json();
}

async function claude(system: string, messages: { role: string; content: string }[], maxTokens = 300) {
  const key = env("ANTHROPIC_API_KEY");
  if (!key) return null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(`${env("ANTHROPIC_BASE_URL") || "https://api.anthropic.com"}/v1/messages`, {
      method: "POST", signal: ctl.signal,
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: env("DETECTIVE_MODEL") || "claude-haiku-5-5", max_tokens: maxTokens, system, messages }),
    });
    if (!r.ok) { console.log("claude error", r.status, await r.text()); return null; }
    const j = await r.json();
    const text = (j.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("").trim();
    return text || null;
  } catch (e) { console.log("claude failed", String(e)); return null; }
  finally { clearTimeout(timer); }
}

const ROLE_NAME: Record<string, string> = { A: "de Analist", B: "de Ondervrager" };

async function ask(body: any) {
  if (!Object.values(CASES).some((c) => c.suspects[body.suspect])) return { ok: false, reason: "suspect" };
  const msg = String(body.message || "").slice(0, 500);
  const begin = await db("dt_ask_begin", { p_code: body.code, p_token: body.token, p_suspect: body.suspect, p_body: msg, p_evidence: body.evidence || null });
  if (!begin.ok) return begin;
  const kase = CASES[begin.case] || CASES.sporthal;
  const s = kase.suspects[body.suspect];
  const br: string | null = begin.breakthrough;
  const unlocked: string[] = begin.unlocked || [];

  const admitted = unlocked.map((k) => s.confess[k]).filter(Boolean);
  const system = [
    kase.intro, s.persona, `Wat je verbergt:\n${s.hides}`,
    admitted.length ? `Wat je nu hebt toegegeven (hierover mag je open praten, de rest blijft geheim):\n${admitted.join("\n")}` : `Wat je nu hebt toegegeven: nog niets.`,
    br ? `NU GEBEURT HET: ${s.confess[br]}` : (begin.evidence ? `De rechercheur legt je een bewijsstuk voor, maar dat raakt niet aan wat je verbergt (of je hebt erover al toegegeven). Reageer passend: wuif het weg, of als je erover al hebt toegegeven, verwijs naar wat je al zei. Geef niets nieuws prijs.` : ""),
    STYLE + "\n" + (s.guilty ? GUILTY : INNOCENT),
  ].filter(Boolean).join("\n\n");

  // the conversation so far (newest last), merged so roles alternate
  const hist = (begin.history || []) as any[];
  const turns: { role: string; content: string }[] = [];
  for (const m of hist) {
    const role = m.author === "suspect" ? "assistant" : "user";
    const content = role === "user"
      ? `[${ROLE_NAME[m.author] || "Rechercheur"}]${m.evidence ? ` (legt bewijs voor: ${m.evidence})` : ""} ${m.body || "(zegt niets en wijst op het bewijs)"}`
      : m.body;
    if (turns.length && turns[turns.length - 1].role === role) turns[turns.length - 1].content += "\n" + content;
    else turns.push({ role, content });
  }
  while (turns.length && turns[0].role !== "user") turns.shift();

  let reply = turns.length ? await claude(system, turns, br ? 400 : 260) : null;
  const ai = !!reply;
  if (!reply) reply = br ? s.breakLine[br] : (begin.evidence ? pick(NOT_RELEVANT) : pick(s.lines));
  await db("dt_ask_finish", { p_game: begin.game, p_suspect: body.suspect, p_reply: reply, p_breakthrough: br });
  return { ok: true, ai, breakthrough: br };
}



async function report(body: any) {
  const d = await db("dt_report_data", { p_code: body.code, p_host: body.host });
  if (!d || !d.game) return { ok: false, reason: "host" };
  if (d.report) return { ok: true, report: d.report };
  if (!["solved", "failed"].includes(d.phase)) return { ok: false, reason: "phase" };
  const kase = CASES[d.case] || CASES.sporthal;
  const truth = kase.truth || TRUTH_SPORTHAL;
  const found = (d.unlocked || []).length;
  const names = (d.players || []).map((p: any) => `${p.name} (${p.role === "A" ? "Analist" : "Ondervrager"})`).join(" en ");
  const facts = `${truth}\n\nDit team: ${names}. Uitkomst: ${d.phase === "solved" ? "zaak opgelost" : "niet opgelost"} na ${d.attempts} poging(en) bij het dossier, ${found} van de 5 doorbraken gevonden, ongeveer ${d.minutes_used} minuten onderzoek. Gevonden doorbraken: ${(d.unlocked || []).join(", ") || "geen"}.`;
  let text = await claude(
    `Je schrijft het officiële eindrapport van de recherche over ${kase.title}, in het Nederlands, in de stijl van een spannend maar zakelijk politierapport. Gebruik precies deze opbouw met kopjes op een eigen regel: ${kase.heads}. Totaal 180 tot 260 woorden. Geen markdown-tekens behalve de kopjes. Noem het team bij naam en wees eerlijk over hun resultaat.`,
    [{ role: "user", content: facts }], 700);
  if (!text) {
    const conclusion = d.phase === "solved" ? kase.solvedLine : "Het team kwam niet tot de juiste conclusie.";
    text = d.case === "kerstpiek"
      ? `Conclusie\n${conclusion}\n\nHoe het gebeurde\n${truth}\n\nWaar de piek is\nDe echte Diamanten Kerstpiek zat in een doos met dennengroen in de top van de kerstboom in het Atrium, achter de ster. Hij is veiliggesteld.\n\nBeoordeling van het team\n${names}: ${found} van de 5 doorbraken, ${d.attempts} poging(en) bij het dossier.`
      : `Conclusie\n${conclusion}\n\nReconstructie\n${truth}\n\nRol van de zaalbeheerder\nHenk Brouwer zette elke dinsdag de camera's uit, verhuurde de krachthonk zwart en verborg na de moord de sporen van de huurder om zijn eigen fraude te verhullen.\n\nBeoordeling van het team\n${names}: ${found} van de 5 doorbraken, ${d.attempts} poging(en) bij het dossier.`;
  }
  await db("dt_report_save", { p_game: d.game, p_report: text });
  return { ok: true, report: text };
}

export async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let out: unknown;
  try {
    const body = await req.json();
    if (body.action === "ask") out = await ask(body);
    else if (body.action === "report") out = await report(body);
    else if (body.action === "status") out = { ok: true, ai: !!env("ANTHROPIC_API_KEY") };
    else out = { ok: false, reason: "action" };
  } catch (e) {
    console.log("detective error", String(e));
    out = { ok: false, reason: "error" };
  }
  return new Response(JSON.stringify(out), { headers: { ...CORS, "Content-Type": "application/json" } });
}

if ((globalThis as any).Deno?.serve) (globalThis as any).Deno.serve(handle);
