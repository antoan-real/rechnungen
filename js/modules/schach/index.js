// Schach: deine Partien von chess.com und Lichess laden, mit Stockfish 19 auswerten, aus Fehlern lernen.
// Ansichten: Partien · Analyse · Üben · Statistik · Einstellungen. Alles rechnet auf dem Gerät;
// gespeichert wird in Firebase (settings/schach, settings/schachState, chessGames/{id}), siehe schach-core.js.
import { esc, loadScript, toast, scrollRoot } from "../../core/ui.js";
import { watchDoc, put, merge } from "../../core/data.js";
import { today, isoDay } from "../../core/dates.js";
import { lineChart } from "../../core/chart.js";
import { cfgOf, dailyPuzzle, streakView, streakSolvedDaily, streakSolvedAny, settleStreak, BLOCK_EVERY, BLOCK_MAX } from "../schach-core.js";
import { createPool, createLive, MODES } from "./engine.js";
import { createAnalysis, reviewGame, slimAn } from "./analysis.js";
import { createBoard, playSound, THEMES } from "./board.js";
import { ccArchives, ccMonth, liGames, openingFamily } from "./sources.js";
import * as R from "./review.js";

const CHESS_JS = new URL("../../../vendor/chess/chess.js", import.meta.url).href;
const TC = { bullet: "Bullet", blitz: "Blitz", rapid: "Schnell", daily: "Täglich" };
const RES = { win: ["Sieg", "+"], draw: ["Remis", "½"], loss: ["Niederlage", "−"] };
const PUZZLE_MAX = 200;

function addCss() {
  if (document.getElementById("schach-css")) return;
  const l = document.createElement("link");
  l.id = "schach-css"; l.rel = "stylesheet"; l.href = new URL("./schach.css", import.meta.url).href;
  document.head.appendChild(l);
}
let bookP = null;
const loadBook = () => bookP ||= fetch(new URL("./openings.json", import.meta.url)).then(r => r.json()).catch(() => ({}));
// Ein Dokument einmal lesen: wartet auf die Antwort des Servers (offline nach 2,5 s der Stand aus dem Cache)
const once = (name, id) => new Promise(res => {
  let stop = null, last = null, done = false;
  const fin = d => { if (done) return; done = true; res(d); setTimeout(() => stop && stop(), 0); };
  stop = watchDoc(name, id, (d, meta) => { last = d; if (d || !meta?.fromCache) fin(d); }, { includeMeta: true });
  setTimeout(() => fin(last), 2500);
});
const dateTxt = ms => ms ? new Date(ms).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit" }) : "";
const pct = v => v == null ? "–" : Math.round(v) + " %";

/* ---------- Serie ---------- */
const WD = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const dayName = d => new Date(d + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short" });
function streakHtml(v, compact) {
  const tage = n => `${n} ${n === 1 ? "Tag" : "Tage"}`;
  let cls = "", status;
  if (v.rescue) {
    cls = "broken";
    status = `<div class="sch-sk-rescue"><b>Serie retten:</b> löse ${v.rescue.need} Puzzles bis ${esc(dayName(v.rescue.lastDay))}, 23:59 – dann sind deine ${tage(v.rescue.prev)} zurück.
      <span class="sch-sk-bar"><i style="--w:${100 * v.rescue.got / v.rescue.need}%"></i></span><small>${v.rescue.got} von ${v.rescue.need} gelöst</small></div>`;
  } else if (v.today) status = `<span class="sch-sk-st ok">Heute erledigt ✓</span>`;
  else if (v.onIce) { cls = "ice"; status = `<span class="sch-sk-st ice">${v.stock ? "Auf Eis. Verpasst du heute auch, rettet sie ein Eisblock." : "Auf Eis – heute lösen, sonst ist sie weg."}</span>`; }
  else status = `<span class="sch-sk-st">${v.cur ? "Heute noch offen – löse das Puzzle des Tages." : "Löse das Puzzle des Tages, um eine Serie zu starten."}</span>`;
  const dots = v.week.map((w, i) => `<span class="sch-sk-d ${w.state}" title="${WD[i]}: ${{ done: "gelöst", eis: "auf Eis", block: "Eisblock", open: "offen", miss: "verpasst", future: "" }[w.state]}"><i>${w.state === "done" ? "🔥" : w.state === "eis" || w.state === "block" ? "🧊" : ""}</i><small>${WD[i]}</small></span>`).join("");
  const blocks = Array.from({ length: BLOCK_MAX }, (_, i) => `<span class="sch-sk-b ${i < v.stock ? "on" : ""}">🧊</span>`).join("");
  if (compact) {
    const line = v.rescue ? `<span class="sch-sk-st">Serie retten: ${v.rescue.got} von ${v.rescue.need} Puzzles bis ${esc(dayName(v.rescue.lastDay))}</span><span class="sch-sk-bar"><i style="--w:${100 * v.rescue.got / v.rescue.need}%"></i></span>`
      : v.today ? `<span class="sch-sk-st ok">Heute erledigt ✓</span>` : v.onIce ? `<span class="sch-sk-st ice">Auf Eis${v.stock ? " – ein Eisblock schützt sie noch" : " – heute lösen, sonst ist sie weg"}</span>` : `<span class="sch-sk-st">${v.cur ? "Heute noch offen" : "Puzzle des Tages lösen und Serie starten"}</span>`;
    return `<div class="sch-sk compact ${cls}"><span class="sch-sk-ic">${v.onIce || v.rescue ? "🧊" : "🔥"}</span><span class="sch-sk-c"><span><b class="num">${tage(v.cur)}</b> Serie${v.stock ? ` · ${"🧊".repeat(v.stock)}` : ""}</span>${line}</span></div>`;
  }
  return `<div class="card sch-sk ${cls}">
    <div class="sch-sk-top"><span class="sch-sk-ic">${v.onIce || v.rescue ? "🧊" : "🔥"}</span><span class="sch-sk-n"><b class="num">${v.cur}</b><small>${v.cur === 1 ? "Tag" : "Tage"} Serie</small></span>
      <span class="sch-sk-blocks" title="Eisblöcke: retten je einen weiteren verpassten Tag">${blocks}<small>${v.stock >= BLOCK_MAX ? "Eisblöcke voll" : `nächster in ${BLOCK_EVERY - v.toward} ${BLOCK_EVERY - v.toward === 1 ? "Tag" : "Tagen"}`}</small></span></div>
    <div class="sch-sk-week">${dots}</div>
    ${status}
    <small class="muted">Rekord: ${tage(v.best)} · Ein verpasster Tag legt die Serie auf Eis, beim zweiten ist sie weg – außer ein Eisblock rettet sie. Alle ${BLOCK_EVERY} Tage gibt es einen neuen (höchstens ${BLOCK_MAX}).</small>
  </div>`;
}
const sameStreak = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);

/* ---------- Speichern nach einer Analyse ---------- */
async function saveAnalysis(meta, G, mode, st) {
  const S = G.sum || R.summary(G), my = meta.my || "w", op = my === "w" ? "b" : "w";
  const myMoves = G.moves.map((m, i) => ({ m, i: i + 1 })).filter(x => x.m.color === my);
  const mot = {}, errPh = { e: 0, m: 0, n: 0 };
  for (const { i } of myMoves) {
    if (!R.BAD.has(G.cls[i]) || G.cls[i] === "ungenau") continue;
    errPh[G.phase[i - 1] || "m"]++;
    const reply = G.an[i]?.pv?.[0], mo = reply ? R.motifs(G.fens[i], reply) : [];
    const id = mo[0]?.id || "positionell"; mot[id] = (mot[id] || 0) + 1;
  }
  const worst = myMoves.filter(x => R.BAD.has(G.cls[x.i])).sort((a, b) => G.loss[b.i] - G.loss[a.i])[0];
  const idx = {
    acc: S[my].acc ?? null, oppAcc: S[op].acc ?? null, elo: S[my].elo ?? null, my, end: meta.end || Date.now(), src: meta.src || "pgn",
    opp: my === "w" ? meta.black : meta.white, res: meta.res || null, open: G.opening?.name || meta.opening || "", tclass: meta.tclass || "",
    cnt: Object.fromEntries(["brillant", "stark", "ungenau", "fehler", "verpasst", "patzer"].map(k => [k, S[my].counts[k]])),
    ph: { e: S[my].phase.e ?? null, m: S[my].phase.m ?? null, n: S[my].phase.n ?? null }, errPh, mot,
    worst: worst ? { ply: worst.i, san: R.DE(G.moves[worst.i - 1].san), cls: G.cls[worst.i] } : null
  };
  await put("chessGames", meta.id, {
    id: meta.id, src: meta.src || "pgn", url: meta.url || "", pgn: meta.pgn, white: meta.white, black: meta.black,
    wElo: meta.wElo ?? null, bElo: meta.bElo ?? null, my, res: meta.res || null, end: meta.end || Date.now(), tclass: meta.tclass || "",
    opening: G.opening ? { eco: G.opening.eco, name: G.opening.name } : null, mode, an: slimAn(G.an), savedAt: Date.now()
  });
  // Puzzles aus eigenen Fehlern (Stellung vor dem Fehler, gesucht: der Engine-Zug)
  const fresh = myMoves.filter(x => ["fehler", "patzer", "verpasst"].includes(G.cls[x.i]) && G.an[x.i - 1]?.best).map(x => {
    const A = G.an[x.i - 1], wpB = R.WP({ cp: A.cp, mate: A.mate }), wp2 = A.cp2 != null ? R.WP({ cp: A.cp2, mate: A.mate2 }) : null;
    const altOk = wp2 != null && Math.abs(wpB - wp2) <= 3;
    return { id: `${meta.id}:${x.i}`, g: meta.id, ply: x.i, fen: G.fens[x.i - 1], best: A.best, alt: altOk ? A.b2 || null : null, played: R.uciOf(G.moves[x.i - 1]), cls: G.cls[x.i], opp: idx.opp || "", date: idx.end, solved: false };
  });
  const keep = (st.puzzles || []).filter(p => p.g !== meta.id);
  const puzzles = [...fresh, ...keep].sort((a, b) => (b.date || 0) - (a.date || 0)).slice(0, PUZZLE_MAX);
  await merge("settings", "schachState", { index: { [meta.id]: idx }, puzzles });
  return { idx, puzzles };
}

/* ---------- Bereich ---------- */
export function mount(el, ctx) {
  addCss();
  let cfg = cfgOf(null), st = null, view = "partien", alive = true, pool = null, live = null, analysis = null;
  let games = [], ccArch = null, ccNext = 0, liUntil = 0, loading = false, listErr = "", filter = "all", search = "";
  const bg = { queue: [], running: null, paused: false };
  const q = s => el.querySelector(s);

  el.innerHTML = `
    <div class="page-head sch-head"><div><h1>Schach</h1></div>
      <div class="seg sch-views" role="tablist" aria-label="Schach">
        <button type="button" role="tab" data-v="partien" aria-selected="true">Partien</button>
        <button type="button" role="tab" data-v="analyse" aria-selected="false">Analyse</button>
        <button type="button" role="tab" data-v="ueben" aria-selected="false">Üben</button>
        <button type="button" role="tab" data-v="statistik" aria-selected="false">Statistik</button>
        <button type="button" role="tab" data-v="einstellungen" aria-selected="false" aria-label="Einstellungen" title="Einstellungen">⚙︎</button>
      </div></div>
    <div id="v-partien"></div><div id="v-analyse" hidden></div><div id="v-ueben" hidden></div><div id="v-statistik" hidden></div><div id="v-einstellungen" hidden></div>
    <p class="note sch-foot">Engine: Stockfish 19 (GPLv3), läuft auf deinem Gerät · Schachlogik: chess.js (BSD) · Eröffnungen: Lichess (CC0) · Figuren: Colin M. L. Burnett (BSD/GPL/CC BY-SA). Nicht mit chess.com oder Lichess verbunden.</p>`;

  const getPool = () => pool ||= createPool();
  const getLive = () => live ||= createLive();
  const setCfg = patch => { cfg = cfgOf({ ...cfg, ...patch }); merge("settings", "schach", patch).catch(() => toast("Speichern fehlgeschlagen", { error: true })); analysis?.refresh(); };
  const setState = patch => { st = { ...(st || {}), ...patch }; };

  function setView(v) {
    view = v;
    el.querySelectorAll(".sch-views [data-v]").forEach(b => b.setAttribute("aria-selected", b.dataset.v === v));
    ["partien", "analyse", "ueben", "statistik", "einstellungen"].forEach(k => { q("#v-" + k).hidden = k !== v; });
    if (v !== "analyse") live?.stop();
    if (v === "partien") drawList();
    if (v === "analyse") { if (!analysis) drawAnalyseEmpty(); else analysis.refresh(); }
    if (v === "ueben") drawPractice();
    if (v === "statistik") drawStats();
    if (v === "einstellungen") drawSettings();
  }
  el.querySelectorAll(".sch-views [data-v]").forEach(b => b.onclick = () => setView(b.dataset.v));

  /* ----- Partien laden ----- */
  async function loadGames(more) {
    if (loading || (!cfg.cc && !cfg.li)) return;
    loading = true; listErr = ""; if (view === "partien") drawList();
    try {
      const add = [];
      if (cfg.cc) {
        if (!ccArch) { ccArch = await ccArchives(cfg.cc); ccNext = 0; }
        let got = 0;
        while (ccNext < ccArch.length && got < 20) { const g = await ccMonth(ccArch[ccNext++], cfg.cc); add.push(...g); got += g.length; }
      }
      if (cfg.li) { const g = await liGames(cfg.li, { max: 30, until: liUntil }); add.push(...g); if (g.length) liUntil = Math.min(...g.map(x => x.end)); }
      const known = new Set(games.map(g => g.id));
      games = [...games, ...add.filter(g => !known.has(g.id))].sort((a, b) => b.end - a.end);
    } catch (e) {
      listErr = e.message === "notfound" ? "Diesen Benutzernamen gibt es nicht. Prüfe ihn in den Einstellungen (⚙︎)." : "Partien konnten nicht geladen werden. Prüfe die Internetverbindung.";
    }
    loading = false;
    if (!alive) return;
    if (view === "partien") drawList();
    queueAuto();
    if (view === "statistik") drawStats();
  }
  const resetGames = () => { games = []; ccArch = null; ccNext = 0; liUntil = 0; loadGames(); };

  /* ----- Partienliste ----- */
  function drawList() {
    const box = q("#v-partien");
    if (!cfg.cc && !cfg.li) {
      box.innerHTML = `<div class="card sch-setup"><div class="sch-pz-h">Deine Partien</div><p>Gib einmal deinen Benutzernamen ein. Er wird gespeichert – ab dann erscheinen deine Partien hier automatisch.</p>
        <form class="stack" id="p-setup"><label class="field"><span>chess.com-Benutzername</span><input class="input" id="p-cc" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <label class="field"><span>Lichess-Benutzername (optional)</span><input class="input" id="p-li" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <button class="btn primary">Speichern und Partien laden</button></form>
        <details class="sch-pgn"><summary>Oder eine PGN einfügen</summary>${pgnForm()}</details></div>`;
      q("#p-setup").onsubmit = e => { e.preventDefault(); const cc = q("#p-cc").value.trim(), li = q("#p-li").value.trim(); if (!cc && !li) return; setCfg({ cc, li }); resetGames(); };
      bindPgn(box); return;
    }
    const idx = st?.index || {};
    const list = games.filter(g => (filter === "all" || g.tclass === filter) && (!search || (g.my === "w" ? g.black : g.white).toLowerCase().includes(search.toLowerCase())));
    const tcs = [...new Set(games.map(g => g.tclass))].filter(Boolean);
    const rows = list.map(g => {
      const opp = g.my === "w" ? g.black : g.white, oppElo = g.my === "w" ? g.bElo : g.wElo, a = idx[g.id];
      const status = bg.running === g.id ? `<span class="sch-acc-s run">läuft …</span>` : a && a.acc != null ? `<span class="sch-acc-s" title="Deine Genauigkeit">${pct(a.acc)}</span>` : `<span class="sch-acc-s none">neu</span>`;
      return `<li><button type="button" class="sch-grow" data-g="${esc(g.id)}">
        <span class="sch-res ${g.res}" title="${RES[g.res][0]}">${RES[g.res][1]}</span>
        <span class="sch-gm"><span class="sch-go"><span class="sch-av ${g.my === "w" ? "b" : "w"} mini"></span>${esc(opp)} <span class="muted">(${esc(oppElo ?? "?")})</span></span>
          <small>${esc(g.opening || "Eröffnung unbekannt")}</small>
          <small class="muted">${esc(dateTxt(g.end))} · ${esc(TC[g.tclass] || g.tclass || "")} · ${Math.ceil((g.plies || 0) / 2)} Züge${g.src === "li" ? " · Lichess" : ""}</small></span>
        ${status}</button></li>`;
    }).join("");
    box.innerHTML = `
      <div class="sch-lhead">
        <input class="input sch-search" id="p-search" placeholder="Gegner suchen" value="${esc(search)}" aria-label="Gegner suchen">
        <div class="chips" role="group" aria-label="Bedenkzeit"><button type="button" class="chip" data-f="all" aria-pressed="${filter === "all"}">Alle</button>${tcs.map(t => `<button type="button" class="chip" data-f="${esc(t)}" aria-pressed="${filter === t}">${esc(TC[t] || t)}</button>`).join("")}</div>
        <button type="button" class="btn small" id="p-reload">↻ Neu laden</button>
      </div>
      ${listErr ? `<p class="err">${esc(listErr)}</p>` : ""}
      <ul class="list sch-games">${rows || (loading ? "" : `<li class="sch-empty-li">Keine Partien gefunden.</li>`)}</ul>
      ${loading ? `<p class="note sch-loading">Lade Partien …</p>` : `<div class="sch-more"><button type="button" class="btn" id="p-more">Ältere Partien laden</button></div>`}
      <details class="sch-pgn card"><summary>PGN einfügen</summary>${pgnForm()}</details>`;
    q("#p-search").oninput = e => { search = e.target.value; const pos = e.target.selectionStart; drawList(); const i = q("#p-search"); i.focus(); i.setSelectionRange(pos, pos); };
    box.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { filter = b.dataset.f; drawList(); });
    q("#p-reload").onclick = () => resetGames();
    q("#p-more")?.addEventListener("click", () => loadGames(true));
    box.querySelectorAll("[data-g]").forEach(b => b.onclick = () => openGame(games.find(g => g.id === b.dataset.g)));
    bindPgn(box);
  }
  const pgnForm = () => `<div class="stack"><textarea class="input" id="p-pgn" rows="4" placeholder="chess.com: Partie öffnen → Teilen → PGN → Kopieren"></textarea><button type="button" class="btn" id="p-pgn-go">Analysieren</button><p class="err" id="p-pgn-err" hidden></p></div>`;
  function bindPgn(box) {
    const b = box.querySelector("#p-pgn-go"); if (!b) return;
    b.onclick = () => {
      const pgn = box.querySelector("#p-pgn").value, G = R.parseGame(pgn), err = box.querySelector("#p-pgn-err");
      if (!G) { err.hidden = false; err.textContent = "Diese PGN konnte nicht gelesen werden."; return; }
      const me = [cfg.cc, cfg.li].filter(Boolean).map(s => s.toLowerCase());
      const my = me.includes((G.h.Black || "").toLowerCase()) ? "b" : "w";
      const res = G.h.Result === "1/2-1/2" ? "draw" : (G.h.Result === "1-0") === (my === "w") ? "win" : "loss";
      openGame({ id: "pgn-" + hash(pgn), src: "pgn", pgn, white: G.h.White || "Weiß", black: G.h.Black || "Schwarz", wElo: +G.h.WhiteElo || null, bElo: +G.h.BlackElo || null, my, res, end: Date.now(), tclass: "", opening: "" });
    };
  }
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

  /* ----- Analyse ----- */
  function ensureAnalysis() {
    if (analysis) return analysis;
    const box = q("#v-analyse"); box.innerHTML = "";
    const inner = document.createElement("div"); box.appendChild(inner);
    analysis = createAnalysis(inner, {
      cfg: () => cfg, setCfg, theme: () => cfg.board, themeColors: () => THEMES[cfg.board] || THEMES.gruen,
      pool: getPool, live: getLive, book: loadBook,
      loadStored: id => once("chessGames", id),
      save: async (meta, G, mode) => { const r = await saveAnalysis(meta, G, mode, st || {}); setState({ index: { ...(st?.index || {}), [meta.id]: r.idx }, puzzles: r.puzzles }); },
      back: () => setView("partien"), bgPause: on => { bg.paused = on; }
    });
    return analysis;
  }
  function drawAnalyseEmpty() { q("#v-analyse").innerHTML = `<div class="card sch-empty"><p>Wähle unter <b>Partien</b> eine Partie aus – sie wird hier ausgewertet.</p></div>`; }
  function openGame(meta) {
    if (!meta) return;
    ensureAnalysis();
    setView("analyse");
    analysis.open(meta);
    scrollRoot().scrollTo({ top: 0 });
  }

  /* ----- Auswertung im Hintergrund ----- */
  function queueAuto() {
    if (!cfg.auto || !st) return;
    const idx = st.index || {};
    bg.queue = games.filter(g => !idx[g.id]).slice(0, 8).map(g => g.id);
    runQueue();
  }
  async function runQueue() {
    if (bg.running || !alive || !cfg.auto) return;
    const id = bg.queue.shift(); if (!id) return;
    const meta = games.find(g => g.id === id); if (!meta || st?.index?.[id]) { runQueue(); return; }
    bg.running = id; if (view === "partien") drawList();
    try {
      const book = await loadBook();
      const G = await reviewGame(meta.pgn, { pool: getPool(), book, mode: "fast", stop: () => !alive || !cfg.auto, paused: () => bg.paused });
      if (G && alive) {
        G.sum = R.summary(G);
        const r = await saveAnalysis(meta, G, "fast", st || {});
        setState({ index: { ...(st?.index || {}), [meta.id]: r.idx }, puzzles: r.puzzles });
      }
    } catch (e) { console.error(e); bg.queue = []; }
    bg.running = null;
    if (!alive) return;
    if (view === "partien") drawList();
    setTimeout(runQueue, 300);
  }

  /* ----- Üben ----- */
  let pz = { id: null, board: null, tries: 0, fen: null, counted: null };
  const box2 = () => q("#v-ueben");
  function drawPractice() {
    const box = q("#v-ueben"), all = st?.puzzles || [];
    if (!all.length) { box.innerHTML = `<div class="card sch-empty"><p>Hier übst du mit deinen eigenen Fehlern: Jede ausgewertete Partie liefert Stellungen, in denen du einen besseren Zug hattest. Lass ein paar Partien auswerten, dann geht es los.</p></div>`; return; }
    const d = today(), daily = dailyPuzzle(st, d), dailySolved = st.puzzleDay?.date === d && st.puzzleDay.solved;
    if (daily.id && !daily.stored) { const pd = { date: d, id: daily.id, solved: false }; setState({ puzzleDay: pd }); merge("settings", "schachState", { puzzleDay: pd }).catch(() => {}); }
    const open = all.filter(p => !p.solved), solvedN = all.length - open.length;
    if (!pz.id || !all.some(p => p.id === pz.id)) pz.id = daily.id && !dailySolved ? daily.id : (open[0] || all[0]).id;
    const p = all.find(x => x.id === pz.id), isDaily = p.id === daily.id, col = p.fen.split(" ")[1], flip = col === "b";
    const sv = streakView(st.streak, d);
    box.innerHTML = `${streakHtml(sv)}
      <div class="sch-pz">
        <div class="sch-pz-b"><svg class="sch-board" id="z-board" viewBox="0 0 800 800" role="img" aria-label="Puzzle-Brett"></svg></div>
        <div class="card sch-pz-side">
          ${isDaily ? `<span class="sch-tag">Puzzle des Tages</span>` : ""}
          <div class="sch-pz-h">${col === "w" ? "Weiß" : "Schwarz"} am Zug</div>
          <p class="muted">Aus deiner Partie gegen ${esc(p.opp || "?")} (${esc(dateTxt(p.date))}). Dort kam ${esc(R.sanOf(p.fen, p.played))} – ${esc(R.CLS[p.cls]?.name || "ein Fehler")}. Finde den besseren Zug.</p>
          <p class="sch-pz-msg" id="z-msg" aria-live="polite"></p>
          <div class="sch-btns"><button type="button" class="btn small" id="z-hint">Tipp</button><button type="button" class="btn small" id="z-sol">Lösung zeigen</button><button type="button" class="btn small" id="z-game">In der Partie ansehen</button></div>
          <button type="button" class="btn primary" id="z-next">Nächstes Puzzle</button>
          <p class="note" id="z-count">${solvedN} von ${all.length} gelöst${dailySolved ? " · Puzzle des Tages erledigt ✓" : ""}</p>
        </div>
      </div>`;
    pz.tries = 0; pz.fen = p.fen; pz.counted = null;
    const base = { fen: p.fen, flip, theme: cfg.board, anim: cfg.anim };
    pz.board = createBoard(q("#z-board"), { onMove: (from, to, promo) => tryPuzzle(p, from, to, promo) });
    pz.board.set({ ...base, last: null, interactive: true });
    if (p.solved) msg("Schon gelöst ✓ – du kannst es trotzdem nochmal probieren.", "ok");
    q("#z-hint").onclick = () => { const from = p.best.slice(0, 2), pc = new Chess(p.fen).get(from); pz.board.set({ ...base, last: { from, to: from }, interactive: true }); msg(`Tipp: Es geht um ${pc ? (R.PN[pc.type] === "Dame" ? "die Dame" : "den " + R.PN[pc.type]) : "die Figur"} auf ${from}.`); };
    q("#z-sol").onclick = () => { pz.board.set({ ...base, arrow: { from: p.best.slice(0, 2), to: p.best.slice(2, 4) }, interactive: false }); const mo = R.motifs(p.fen, p.best); msg(`Lösung: ${R.sanOf(p.fen, p.best)}${mo.length ? " – " + mo[0].text : ""}.`); };
    q("#z-game").onclick = () => { once("chessGames", p.g).then(doc => { if (doc) { openGame({ ...doc, id: p.g }); } }); };
    q("#z-next").onclick = () => { const all2 = st?.puzzles || [], o = all2.filter(x => !x.solved && x.id !== p.id), pool = o.length ? o : all2.filter(x => x.id !== p.id); pz.id = (pool[Math.floor(Math.random() * pool.length)] || p).id; drawPractice(); };
  }
  const msg = (t, cls = "") => { const m = q("#z-msg"); if (m) { m.textContent = t; m.className = "sch-pz-msg " + cls; } };
  function tryPuzzle(p, from, to, promo) {
    const c = new Chess(p.fen), mv = c.move({ from, to, promotion: promo || "q" }); if (!mv) return;
    const u = R.uciOf(mv), flip = p.fen.split(" ")[1] === "b", base = { flip, theme: cfg.board, anim: cfg.anim };
    if (u === p.best || (p.alt && u === p.alt) || c.in_checkmate()) {
      if (cfg.sound) playSound("end");
      pz.board.set({ ...base, fen: c.fen(), last: { from, to }, interactive: false }, { from, to });
      const mo = R.motifs(p.fen, u);
      msg(`Richtig! ${R.DE(mv.san)}${mo.length ? " – " + mo[0].text : ""}.`, "ok");
      if (pz.counted !== p.id) {
        pz.counted = p.id;
        const d = today(), puzzles = (st.puzzles || []).map(x => x.id === p.id ? { ...x, solved: true } : x), patch = { puzzles };
        const isDaily = st.puzzleDay?.id === p.id && st.puzzleDay.date === d;
        let streak = st.streak, extra = "";
        if (isDaily && !st.puzzleDay.solved) { patch.puzzleDay = { ...st.puzzleDay, solved: true }; streak = streakSolvedDaily(streak, d); extra = ` 🔥 Serie: ${streak.cur} ${streak.cur === 1 ? "Tag" : "Tage"}.`; }
        const r = streakSolvedAny(streak, d); streak = r.s;
        if (r.restored) extra = ` 🔥 Serie gerettet: ${streak.cur} Tage!`;
        else if (streak.rescue) extra += ` Serie retten: ${streak.rescue.got} von ${streak.rescue.need}.`;
        patch.streak = streak;
        setState(patch); merge("settings", "schachState", patch).catch(() => {});
        if (extra) msg(q("#z-msg").textContent + extra, "ok");
        const n = puzzles.filter(x => x.solved).length, cnt = q("#z-count");
        if (cnt) cnt.textContent = `${n} von ${puzzles.length} gelöst${patch.puzzleDay || st.puzzleDay?.solved ? " · Puzzle des Tages erledigt ✓" : ""}`;
        const sk = box2().querySelector(".sch-sk"); if (sk) sk.outerHTML = streakHtml(streakView(streak, d));
      }
    } else {
      if (cfg.sound) playSound("move");
      pz.tries++;
      pz.board.set({ ...base, fen: c.fen(), last: { from, to }, interactive: false }, { from, to });
      msg(pz.tries >= 2 ? "Nicht ganz. Tipp oder Lösung helfen weiter." : "Nicht ganz – versuch es nochmal.", "no");
      setTimeout(() => { if (alive && pz.fen === p.fen && view === "ueben") pz.board.set({ ...base, fen: p.fen, interactive: true }); }, 900);
    }
  }

  /* ----- Statistik ----- */
  let statsChart = null;
  function drawStats() {
    const box = q("#v-statistik"), idx = Object.entries(st?.index || {}).map(([id, v]) => ({ id, ...v })).filter(g => g.acc != null).sort((a, b) => a.end - b.end);
    statsChart?.(); statsChart = null;
    const n = games.length, w = games.filter(g => g.res === "win").length, dr = games.filter(g => g.res === "draw").length;
    const avg = (arr, f) => { const v = arr.map(f).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const last20 = idx.slice(-20), eloAvg = avg(last20, g => g.elo);
    const byOpen = c => { const m = {}; for (const g of games.filter(g => g.my === c)) { const k = openingFamily(g.opening); (m[k] ||= { n: 0, w: 0 }); m[k].n++; if (g.res === "win") m[k].w++; } return Object.entries(m).sort((a, b) => b[1].n - a[1].n).slice(0, 6); };
    const openTable = (c, title) => { const rows = byOpen(c); return `<div class="card sch-st"><h3>${title}</h3>${rows.length ? `<table class="sch-tbl"><thead><tr><th>Eröffnung</th><th>Partien</th><th>Siege</th></tr></thead><tbody>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${v.n}</td><td class="num">${Math.round(100 * v.w / v.n)} %</td></tr>`).join("")}</tbody></table>` : `<p class="note">Noch keine Partien.</p>`}</div>`; };
    const err = { e: 0, m: 0, n: 0 }, mot = {}, cnt = { ungenau: 0, fehler: 0, verpasst: 0, patzer: 0, brillant: 0, stark: 0 };
    for (const g of idx) { for (const k in err) err[k] += g.errPh?.[k] || 0; for (const k in g.mot || {}) mot[k] = (mot[k] || 0) + g.mot[k]; for (const k in cnt) cnt[k] += g.cnt?.[k] || 0; }
    const MOT = { gabel: "Gabel übersehen", fesselung: "Fesselung übersehen", spiess: "Spieß übersehen", abzug: "Abzugsangriff übersehen", gefangen: "Figur eingesperrt", haengend: "Figur ungedeckt gelassen", matt: "Mattangriff übersehen", positionell: "Stellung verschlechtert" };
    const motRows = Object.entries(mot).sort((a, b) => b[1] - a[1]), motMax = Math.max(1, ...motRows.map(x => x[1])), errMax = Math.max(1, err.e, err.m, err.n);
    const PH = { e: "Eröffnung", m: "Mittelspiel", n: "Endspiel" };
    box.innerHTML = `
      <div class="sch-kpis">
        <div class="card sch-kpi"><small>Geladene Partien</small><b class="num">${n}</b><small>${n ? `${Math.round(100 * w / n)} % Siege · ${Math.round(100 * dr / n)} % Remis` : "–"}</small></div>
        <div class="card sch-kpi"><small>Ø Genauigkeit (letzte 20)</small><b class="num">${pct(avg(last20, g => g.acc))}</b><small>${idx.length} Partien ausgewertet</small></div>
        <div class="card sch-kpi"><small>Ø Spielstärke (Schätzung)</small><b class="num">${eloAvg ? "≈ " + Math.round(eloAvg / 25) * 25 : "–"}</b><small>aus deiner Genauigkeit</small></div>
        <div class="card sch-kpi"><small>Brillant / Stark</small><b class="num">${cnt.brillant} / ${cnt.stark}</b><small>Patzer ${cnt.patzer} · Fehler ${cnt.fehler} · Verpasst ${cnt.verpasst}</small></div>
      </div>
      <div class="card sch-st"><h3>Genauigkeit im Verlauf</h3>${idx.length >= 2 ? `<div id="s-chart"></div>` : `<p class="note">Sobald mindestens zwei Partien ausgewertet sind, siehst du hier deinen Verlauf.</p>`}</div>
      <div class="sch-st2">
        <div class="card sch-st"><h3>Genauigkeit je Phase</h3>${["e", "m", "n"].map(p => { const v = avg(idx, g => g.ph?.[p]); return `<div class="sch-bar"><span>${PH[p]}</span><i style="--w:${v ?? 0}%"></i><b class="num">${pct(v)}</b></div>`; }).join("")}</div>
        <div class="card sch-st"><h3>Wo deine Fehler passieren</h3>${["e", "m", "n"].map(p => `<div class="sch-bar"><span>${PH[p]}</span><i class="red" style="--w:${100 * err[p] / errMax}%"></i><b class="num">${err[p]}</b></div>`).join("")}</div>
      </div>
      <div class="card sch-st"><h3>Deine häufigsten Fehlerarten</h3>${motRows.length ? motRows.map(([k, v]) => `<div class="sch-bar"><span>${esc(MOT[k] || k)}</span><i class="red" style="--w:${100 * v / motMax}%"></i><b class="num">${v}</b></div>`).join("") : `<p class="note">Noch keine Fehler ausgewertet.</p>`}</div>
      <div class="sch-st2">${openTable("w", "Eröffnungen mit Weiß")}${openTable("b", "Eröffnungen mit Schwarz")}</div>`;
    if (idx.length >= 2) statsChart = lineChart(q("#s-chart"), { series: [{ name: "Genauigkeit", color: "var(--c-chess)", points: idx.map(g => ({ date: isoDay(new Date(g.end)), y: Math.round(g.acc * 10) / 10 })) }], unit: " %", height: 220, label: "Genauigkeit im Verlauf" });
  }

  /* ----- Einstellungen ----- */
  function drawSettings() {
    const box = q("#v-einstellungen"), r = cfg.puzzleReminder;
    box.innerHTML = `
      <form class="sch-set" id="s-form">
        <h2 class="sec-h">Konten</h2>
        <div class="card stack">
          <label class="field"><span>chess.com-Benutzername</span><input class="input" id="s-cc" value="${esc(cfg.cc)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
          <label class="field"><span>Lichess-Benutzername</span><input class="input" id="s-li" value="${esc(cfg.li)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="optional"></label>
          <button class="btn primary">Speichern</button>
        </div>
      </form>
      <h2 class="sec-h">Analyse</h2>
      <div class="list">
        <div class="cell sch-cell-wrap"><span class="c-main"><span>Analysetempo</span><small>Gründlich rechnet tiefer, dauert aber länger</small></span><div class="seg" id="s-mode">${Object.entries(MODES).map(([k, m]) => `<button type="button" data-m="${k}" aria-pressed="${cfg.mode === k}">${m.label}</button>`).join("")}</div></div>
        ${sw("auto", "Neue Partien automatisch auswerten", "Solange der Bereich offen ist, im Hintergrund")}
        ${sw("live", "Engine-Varianten anzeigen", "Die drei besten Züge zur angezeigten Stellung")}
      </div>
      <h2 class="sec-h">Brett</h2>
      <div class="list">
        <div class="cell sch-cell-wrap"><span class="c-main"><span>Brettfarben</span></span><div class="sch-themes" id="s-theme">${Object.entries(THEMES).map(([k, t]) => `<button type="button" data-th="${k}" aria-pressed="${cfg.board === k}" aria-label="${t.label}" title="${t.label}" style="--lt:${t.lt};--dk:${t.dk}"><i></i><i></i><i></i><i></i></button>`).join("")}</div></div>
        ${sw("sound", "Zug-Töne", "")}
        ${sw("anim", "Figuren animieren", "")}
      </div>
      <h2 class="sec-h">Puzzle des Tages</h2>
      <div class="list">
        <div class="cell"><span class="c-main"><span>Erinnerung</span><small>Wenn das Puzzle des Tages noch offen ist</small></span><label class="switch"><input type="checkbox" id="s-rem" ${r.enabled ? "checked" : ""}><span></span></label></div>
        <div class="cell"><span class="c-main"><span>Uhrzeit</span></span><input type="time" class="input sch-time" id="s-rem-t" value="${esc(r.time)}"></div>
      </div>
      <p class="note sch-set-note">Push-Nachrichten kommen nur, wenn sie in den Einstellungen der App für dieses Gerät eingeschaltet sind.</p>`;
    q("#s-form").onsubmit = e => {
      e.preventDefault();
      const cc = q("#s-cc").value.trim(), li = q("#s-li").value.trim(), changed = cc !== cfg.cc || li !== cfg.li;
      setCfg({ cc, li }); toast("Gespeichert");
      if (changed) { resetGames(); setView("partien"); }
    };
    q("#s-mode").onclick = e => { const b = e.target.closest("[data-m]"); if (b) { setCfg({ mode: b.dataset.m }); drawSettings(); } };
    q("#s-theme").onclick = e => { const b = e.target.closest("[data-th]"); if (b) { setCfg({ board: b.dataset.th }); drawSettings(); } };
    box.querySelectorAll("[data-sw]").forEach(i => i.onchange = () => { setCfg({ [i.dataset.sw]: i.checked }); if (i.dataset.sw === "auto" && i.checked) queueAuto(); });
    q("#s-rem").onchange = () => setCfg({ puzzleReminder: { ...cfg.puzzleReminder, enabled: q("#s-rem").checked } });
    q("#s-rem-t").onchange = () => setCfg({ puzzleReminder: { ...cfg.puzzleReminder, time: q("#s-rem-t").value || "18:00" } });
  }
  const sw = (k, label, sub) => `<div class="cell"><span class="c-main"><span>${label}</span>${sub ? `<small>${sub}</small>` : ""}</span><label class="switch"><input type="checkbox" data-sw="${k}" ${cfg[k] ? "checked" : ""}><span></span></label></div>`;

  /* ----- Start ----- */
  q("#v-partien").innerHTML = `<p class="note">Lade …</p>`;
  let first = true, firstState = true;
  const stops = [];
  loadScript(CHESS_JS).then(() => {
    if (!alive) return;
    stops.push(watchDoc("settings", "schach", d => {
      const before = cfg; cfg = cfgOf(d);
      if (first) {
        first = false;
        const wish = sessionStorage.getItem("schach-open"); sessionStorage.removeItem("schach-open");
        setView(wish === "ueben" ? "ueben" : "partien");
        loadGames();
        if (wish?.startsWith("game:")) { const id = wish.slice(5); once("chessGames", id).then(doc => doc && alive && openGame({ ...doc, id })); }
      } else if (before.board !== cfg.board || before.live !== cfg.live || before.anim !== cfg.anim) analysis?.refresh();
    }));
    stops.push(watchDoc("settings", "schachState", d => {
      st = d || {};
      if (st.streak) { const s2 = settleStreak(st.streak, today()); if (!sameStreak(s2, st.streak)) { st.streak = s2; merge("settings", "schachState", { streak: s2 }).catch(() => {}); } }
      if (firstState) { firstState = false; queueAuto(); }
      if (view === "partien") drawList();
      if (view === "statistik") drawStats();
      if (view === "ueben" && !q("#z-board")) drawPractice();
    }));
  }).catch(e => { q("#v-partien").innerHTML = `<p class="err">${esc(e.message)}</p>`; });

  return () => { alive = false; stops.forEach(f => f()); analysis?.destroy(); pool?.quit(); live?.quit(); statsChart?.(); };
}

/* ---------- Kachel auf „Heute“ ---------- */
export const widgets = {
  "schach-heute"(el, ctx) {
    addCss();
    el.innerHTML = `<div class="empty">Lade …</div>`;
    return watchDoc("settings", "schachState", st => {
      const idx = Object.entries(st?.index || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.end - a.end), last = idx[0];
      const d = today(), daily = dailyPuzzle(st || {}, d), solved = st?.puzzleDay?.date === d && st.puzzleDay.solved;
      const lastHtml = last
        ? `<div class="sch-w-row"><span class="sch-res ${esc(last.res || "draw")}">${(RES[last.res] || RES.draw)[1]}</span><span class="sch-w-main"><b>Letzte Partie gegen ${esc(last.opp || "?")}</b><small>Genauigkeit ${pct(last.acc)}${last.worst ? ` · größter Fehler ${esc(last.worst.san)}` : ""}</small></span></div>`
        : `<p class="muted" style="margin:0">Noch keine Partie ausgewertet.</p>`;
      const sv = streakView(st?.streak, d), skHtml = (st?.puzzles || []).length ? streakHtml(sv, true) : "";
      el.innerHTML = `${skHtml}${lastHtml}<div class="sch-w-btns">${last ? `<button type="button" class="btn small" data-open="game">Analyse öffnen</button>` : `<button type="button" class="btn small" data-open="list">Zu den Partien</button>`}${daily.id ? `<button type="button" class="btn small" data-open="puzzle">${solved ? "Puzzle des Tages ✓" : "Puzzle des Tages"}</button>` : ""}</div>`;
      el.querySelectorAll("[data-open]").forEach(b => b.onclick = () => {
        const w = b.dataset.open;
        if (w === "game") sessionStorage.setItem("schach-open", "game:" + last.id);
        if (w === "puzzle") sessionStorage.setItem("schach-open", "ueben");
        ctx.navigate("schach");
      });
    });
  }
};
