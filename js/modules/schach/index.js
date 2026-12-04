// Schach: Partien von chess.com laden (öffentliche Schnittstelle, kein Login) oder als PGN einfügen und
// mit Stockfish im Browser analysieren: Bewertung jedes Zugs, Genauigkeit, Bewertungskurve und Erklärungen.
// Läuft komplett auf dem Gerät; gespeichert wird nur der zuletzt benutzte chess.com-Name (localStorage).
import { esc, loadScript } from "../../core/ui.js";
import { PIECES } from "./pieces.js";

const LIBS = {
  chess: "https://cdn.jsdelivr.net/npm/chess.js@0.10.3/chess.js",
  stockfish: "https://cdn.jsdelivr.net/npm/stockfish@10.0.2/src/stockfish.asm.js"
};
const USER_KEY = "schach-cc-user", MODE_KEY = "schach-mode", CACHE_KEY = "schach-cache";
// Analysetempo: Suchtiefe und Zeitlimit je Stellung
const MODES = { fast: { label: "Schnell", d: 11, t: 300 }, deep: { label: "Gründlich", d: 15, t: 1200 } };

const DE = s => s.replace(/[NBRQ]/g, c => ({ N: "S", B: "L", R: "T", Q: "D" })[c]);
const PN = { p: "Bauer", n: "Springer", b: "Läufer", r: "Turm", q: "Dame", k: "König" };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const COL = { w: "Weiß", b: "Schwarz" };
// Bewertung eines Zugs: Name, Symbol, Farbe
const CLS = {
  best: ["Bester Zug", "★", "#5FAE3E"], bp: ["Sehr gut", "✓", "#8BBF4A"], gut: ["Gut", "✓", "#97A38C"],
  ung: ["Ungenauigkeit", "?!", "#E6B422"], feh: ["Fehler", "?", "#F0883E"], pat: ["Patzer", "??", "#E5433A"]
};
const TC = { bullet: "Bullet", blitz: "Blitz", rapid: "Schnell", daily: "Täglich" };
const DRAW = ["agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"];
const DEMO = `[Event "Beispielpartie: Paris, Oper"]\n[Date "1858.??.??"]\n[White "Paul Morphy"]\n[Black "Herzog Karl & Graf Isouard"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`;

const fmt = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n / 100).toFixed(1).replace(".", ",");
const evTxt = e => !e ? "…" : e.term === "mate" ? "Matt" : e.mate != null ? (e.mate > 0 ? "+" : "−") + "M" + Math.abs(e.mate) : fmt(e.cp);
const cpOf = e => e.mate != null ? Math.sign(e.mate) * 2000 : Math.max(-2000, Math.min(2000, e.cp));
const WP = e => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cpOf(e))) - 1);   // Gewinnchance Weiß in %
const accOf = loss => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

function addCss() {
  if (document.getElementById("schach-css")) return;
  const l = document.createElement("link");
  l.id = "schach-css"; l.rel = "stylesheet"; l.href = new URL("./schach.css", import.meta.url).href;
  document.head.appendChild(l);
}

/* ---------- Engine (Stockfish 10, asm.js, im Web Worker) ---------- */
function createEngine() {
  const src = `importScripts(${JSON.stringify(LIBS.stockfish)});`;
  const w = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
  let lis = null, queue = Promise.resolve();
  w.onmessage = e => { if (lis) lis(String(e.data)); };
  const ready = new Promise((res, rej) => {
    const to = setTimeout(() => rej(new Error("timeout")), 30000);
    lis = l => { if (l.includes("uciok")) { clearTimeout(to); res(); } };
    w.onerror = () => { clearTimeout(to); rej(new Error("load")); };
    w.postMessage("uci");
  });
  const run = (fen, lim) => new Promise(res => {
    let last = null;
    lis = l => {
      if (l.startsWith("info") && l.includes(" pv ") && !l.includes("bound")) {
        const m = l.match(/score (cp|mate) (-?\d+)/), pv = l.split(" pv ")[1].trim().split(" ");
        if (m) last = { t: m[1], v: +m[2], pv };
      } else if (l.startsWith("bestmove")) {
        const stm = fen.split(" ")[1] === "w" ? 1 : -1, best = l.split(" ")[1];
        let e = { cp: 0, mate: null };
        if (last) e = last.t === "mate" ? { cp: 0, mate: last.v * stm } : { cp: last.v * stm, mate: null };
        res({ ...e, best, pv: last ? last.pv : [best] });
      }
    };
    w.postMessage("position fen " + fen);
    w.postMessage(`go depth ${lim.d} movetime ${lim.t}`);
  });
  return {
    ready,
    analyse(fen, lim) { const p = queue.then(() => run(fen, lim)); queue = p.catch(() => {}); return p; },
    stop() { w.postMessage("stop"); },
    quit() { try { w.terminate(); } catch (e) {} }
  };
}

// Mehrere Engines parallel (je ein Prozessorkern): am PC bis zu 4, am Handy 2
function createPool() {
  const cores = navigator.hardwareConcurrency || 2, touch = matchMedia("(pointer: coarse)").matches;
  const n = Math.max(1, Math.min(touch ? 2 : 4, cores - 1));
  const engines = [];
  for (let i = 0; i < n; i++) { try { engines.push(createEngine()); } catch (e) { break; } }
  const ready = Promise.allSettled(engines.map(e => e.ready)).then(r => {
    const ok = engines.filter((e, i) => r[i].status === "fulfilled");
    engines.filter(e => !ok.includes(e)).forEach(e => e.quit());
    if (!ok.length) throw new Error("engine");
    return ok;
  });
  return { ready, stop() { engines.forEach(e => e.stop()); }, quit() { engines.forEach(e => e.quit()); } };
}

// Fertige Analysen im Browser merken (die letzten 15 Partien), damit eine Partie beim zweiten Öffnen sofort da ist
const cache = {
  all() { try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || []; } catch (e) { return []; } },
  get(key) { return this.all().find(x => x.k === key)?.an || null; },
  set(key, an) {
    const slim = an.map(a => ({ cp: a.cp, mate: a.mate, best: a.best, pv: (a.pv || []).slice(0, 8), term: a.term }));
    const list = [{ k: key, an: slim }, ...this.all().filter(x => x.k !== key)].slice(0, 15);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(list)); } catch (e) {}
  }
};
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

/* ---------- Bereich ---------- */
export function mount(el) {
  addCss();
  let G = null, cur = 0, flip = false, runId = 0, eng = null, alive = true, games = [], tab = "ana", rq = 0;
  let mode = MODES[store.get(MODE_KEY)] ? store.get(MODE_KEY) : "fast";
  const q = s => el.querySelector(s);

  el.innerHTML = `
    <div class="page-head"><div><h1>Schach</h1><p>Partien Zug für Zug auswerten lassen, mit Erklärung zu jedem Fehler.</p></div></div>
    <div class="sch">
      <div class="sch-bcol">
        <div class="sch-pbar" id="s-top"></div>
        <div class="sch-ebar" id="s-ebar"><i id="s-ebar-w"></i><b id="s-ebar-t"></b></div>
        <svg class="sch-board" id="s-board" viewBox="0 0 800 800" role="img" aria-label="Schachbrett"></svg>
        <div class="sch-pbar" id="s-bot"></div>
      <div class="sch-nav m">
        <button type="button" class="btn" data-n="first" aria-label="Zum Anfang">⏮</button>
        <button type="button" class="btn" data-n="prev" aria-label="Zug zurück">◀</button>
        <button type="button" class="btn" data-n="next" aria-label="Zug vor">▶</button>
        <button type="button" class="btn" data-n="last" aria-label="Zum Ende">⏭</button>
        <button type="button" class="btn" data-n="flip" aria-label="Brett drehen">⇅</button>
      </div>
      </div>
      <section class="sch-panel card">
        <div class="seg full" role="tablist" aria-label="Ansicht">
          <button type="button" role="tab" data-t="ana" aria-selected="true">Analyse</button>
          <button type="button" role="tab" data-t="rep" aria-selected="false">Bericht</button>
          <button type="button" role="tab" data-t="load" aria-selected="false">Partie laden</button>
        </div>
        <div class="sch-body" id="s-ana">
          <div class="sch-coach"><span class="sch-ic big" id="s-cic">♞</span><div class="sch-bub" id="s-ex" aria-live="polite"></div></div>
          <div class="sch-graph" id="s-fig" title="Bewertungsverlauf – anklicken zum Springen"><svg id="s-graph"></svg></div>
          <div class="sch-status"><p class="note sch-prog-t" id="s-prog-t">Engine wird geladen …</p>
            <div class="seg" id="s-mode" role="group" aria-label="Analysetempo">${Object.entries(MODES).map(([k, m]) => `<button type="button" data-m="${k}" aria-pressed="${k === mode}">${m.label}</button>`).join("")}</div></div>
          <div id="s-acc"></div>
          <div class="sch-moves" id="s-moves"></div>
        </div>
        <div class="sch-body" id="s-repb" hidden><div id="s-acc2"></div><div class="sch-cats" id="s-cats"></div>
          <p class="note">Genauigkeit: 100 heißt, jeder Zug hat die Gewinnchance gehalten, die die Engine in der Stellung sah.</p></div>
        <div class="sch-body stack" id="s-load" hidden>
          <label class="field"><span>chess.com-Benutzername</span>
            <form class="row sch-form" id="s-ccf"><input class="input" id="s-user" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="z. B. hikaru"><button class="btn primary">Laden</button></form></label>
          <p class="note">Nur öffentliche Partien über die offizielle Schnittstelle von chess.com, kein Login.</p>
          <p class="err" id="s-ccerr" hidden></p>
          <ul class="sch-games" id="s-games"></ul>
          <label class="field"><span>Oder PGN einfügen</span><textarea class="input" id="s-pgn" rows="4" placeholder="chess.com: Partie öffnen → Teilen → PGN → Kopieren"></textarea></label>
          <div class="row"><button type="button" class="btn primary" id="s-go" style="flex:1">Analysieren</button><button type="button" class="btn" id="s-demo">Beispiel</button></div>
          <p class="err" id="s-pgnerr" hidden></p>
        </div>
        <div class="sch-prog"><i id="s-prog"></i></div>
        <div class="sch-nav d">
          <button type="button" class="btn" data-n="first" aria-label="Zum Anfang">⏮</button>
          <button type="button" class="btn" data-n="prev" aria-label="Zug zurück">◀</button>
          <button type="button" class="btn" data-n="next" aria-label="Zug vor">▶</button>
          <button type="button" class="btn" data-n="last" aria-label="Zum Ende">⏭</button>
          <button type="button" class="btn" data-n="flip" aria-label="Brett drehen">⇅</button>
        </div>
      </section>
    </div>
    <p class="note sch-foot">Engine: Stockfish 10 (GPLv3), läuft auf deinem Gerät · Schachlogik: chess.js (BSD) · Figuren: Colin M. L. Burnett (BSD/GPL/CC BY-SA). Nicht mit chess.com verbunden.</p>`;

  /* ----- Logik ----- */
  const line = (fen, pv, n) => {
    const c = new Chess(fen), out = [];
    for (const u of pv.slice(0, n)) { const mv = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); if (!mv) break; out.push({ san: mv.san, mv }); }
    return { out, end: c };
  };
  const lineTxt = (fen, pv, n) => {
    let no = +fen.split(" ")[5], t = fen.split(" ")[1], s = "";
    line(fen, pv, n).out.forEach((o, k) => { if (t === "w") s += no + ". "; else if (k === 0) s += no + "… "; s += DE(o.san) + " "; if (t === "b") no++; t = t === "w" ? "b" : "w"; });
    return s.trim();
  };
  const mat = (c, col) => { let v = 0; for (const r of c.board()) for (const p of r) if (p) v += (p.color === col ? 1 : -1) * VAL[p.type]; return v; };
  const uci = m => m.from + m.to + (m.promotion || "");

  function classify(i) {
    const m = G.moves[i - 1], A = G.an[i - 1], B = G.an[i], s = m.color === "w" ? 1 : -1;
    const loss = Math.max(0, s > 0 ? WP(A) - WP(B) : WP(B) - WP(A));
    G.loss[i] = loss;
    let k = uci(m) === A.best ? "best" : loss >= 30 ? "pat" : loss >= 20 ? "feh" : loss >= 10 ? "ung" : loss < 2 ? "bp" : "gut";
    if (k === "pat" && s * cpOf(B) > 500 && loss < 40) k = "feh";   // weiterhin klar gewonnen: kein Patzer
    G.cls[i] = k;
  }

  function explain(i) {
    const m = G.moves[i - 1], A = G.an[i - 1], B = G.an[i], k = G.cls[i], me = m.color, op = me === "w" ? "b" : "w", s = me === "w" ? 1 : -1;
    const fb = G.fens[i - 1], fa = G.fens[i];
    if (B.term === "mate") return "Schachmatt – die Partie ist entschieden.";
    if (k === "best") return "Genau der Zug, den auch die Engine wählt." + (A.pv.length > 1 ? " Erwartete Fortsetzung: " + lineTxt(fb, A.pv, 5) + "." : "");
    const bestS = A.best ? DE(line(fb, [A.best], 1).out[0]?.san || A.best) : "";
    if (k === "bp" || k === "gut") return (k === "bp" ? "Praktisch gleichwertig mit dem Engine-Zug " : "Spielbar. Etwas genauer war ") + bestS + ".";
    const t = [];
    if (A.mate != null && A.mate * s > 0 && !(B.mate != null && B.mate * s > 0)) t.push(`Hier gab es ein Matt in ${Math.abs(A.mate)}: ${lineTxt(fb, A.pv, Math.abs(A.mate) * 2 - 1)}.`);
    else if (B.mate != null && B.mate * s < 0) t.push(`Danach hat ${COL[op]} ein Matt in ${Math.abs(B.mate)}: ${lineTxt(fa, B.pv, Math.abs(B.mate) * 2 - 1)}.`);
    else {
      const r = line(fa, B.pv, 4), drop = mat(new Chess(fa), me) - mat(r.end, me);
      const g = line(fb, A.pv, 4), gain = mat(g.end, me) - mat(new Chess(fb), me), first = r.out[0];
      if (drop >= 2 && first) {
        if (first.mv.captured) t.push(`Die Antwort ${DE(first.san)} schlägt ${first.mv.captured === "p" ? "einen Bauern" : "den " + PN[first.mv.captured]} von ${COL[me]}${drop > VAL[first.mv.captured] ? ", und danach geht noch mehr verloren" : ""}.`);
        else t.push(`Nach ${DE(first.san)} verliert ${COL[me]} Material, am Ende der Variante etwa ${drop} Bauerneinheiten.`);
        const bf = lineTxt(fa, B.pv, 4); if (bf) t.push("Beste Folge: " + bf + ".");
      } else if (gain >= 2) t.push(`Verpasste Chance: ${bestS} hätte etwa ${gain} Bauerneinheiten Material gewonnen (${lineTxt(fb, A.pv, 4)}).`);
      else { const idea = lineTxt(fa, B.pv, 3); t.push("Kein direkter Materialverlust, aber die Stellung wird spürbar schlechter." + (idea ? ` Idee des Gegners: ${idea}.` : "")); }
    }
    const bl = lineTxt(fb, A.pv, 5);
    t.push(bl ? `Besser war ${bestS}: ${bl}.` : `Besser war ${bestS}.`);
    return t.join(" ");
  }

  const schedule = () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; render(true); }); };
  const status = t => { q("#s-prog-t").textContent = t; };
  async function runAnalysis() {
    const id = ++runId, N = G.fens.length, lim = MODES[mode];
    const key = mode + ":" + hash(G.fens[0] + G.moves.map(m => m.san).join(" "));
    const hit = cache.get(key);
    if (hit && hit.length === N) {
      G.an = hit; for (let i = 1; i < N; i++) classify(i);
      q("#s-prog").style.width = "100%"; status(`Analyse fertig · ${lim.label} (aus dem Speicher)`); render(true); return;
    }
    q("#s-prog").style.width = "0";
    let engines;
    try { engines = await eng.ready; } catch (e) { status("Die Engine konnte nicht geladen werden. Internetverbindung prüfen und Bereich neu öffnen."); return; }
    let next = 0, done = 0;
    const t0 = performance.now();
    const work = async e => {
      for (;;) {
        if (id !== runId || !alive) return;
        const i = next++; if (i >= N) return;
        const c = new Chess(G.fens[i]);
        let a;
        if (c.in_checkmate()) a = { cp: c.turn() === "w" ? -2000 : 2000, mate: null, best: null, pv: [], term: "mate" };
        else if (c.game_over()) a = { cp: 0, mate: null, best: null, pv: [], term: "draw" };
        else a = await e.analyse(G.fens[i], lim);
        if (id !== runId || !alive) return;
        G.an[i] = a;
        if (i > 0 && G.an[i - 1]) classify(i);
        if (i + 1 < N && G.an[i + 1]) classify(i + 1);
        done++;
        q("#s-prog").style.width = (100 * done / N) + "%";
        status(`Analyse läuft … ${Math.round(100 * done / N)} %`);
        schedule();
      }
    };
    await Promise.all(engines.map(work));
    if (id !== runId || !alive) return;
    cache.set(key, G.an);
    status(`Analyse fertig in ${Math.max(1, Math.round((performance.now() - t0) / 1000))} s · ${lim.label}`);
    render(true);
  }

  function loadPGN(pgn, me) {
    const c = new Chess();
    if (!c.load_pgn(pgn, { sloppy: true }) || !c.history().length) return false;
    eng?.stop();
    const h = c.header(), hist = c.history({ verbose: true });
    const r = new Chess(h.SetUp === "1" && h.FEN ? h.FEN : undefined), fens = [r.fen()];
    for (const m of hist) { r.move(m); fens.push(r.fen()); }
    G = { h, moves: hist, fens, an: [], cls: [], loss: [] };
    const meL = (me || "").toLowerCase();
    flip = !!meL && (h.Black || "").toLowerCase() === meL;
    cur = 0; setTab("ana"); render(); runAnalysis();
    return true;
  }

  /* ----- Darstellung ----- */
  const sqXY = sq => { const f = sq.charCodeAt(0) - 97, r = 8 - +sq[1]; return [(flip ? 7 - f : f) * 100, (flip ? 7 - r : r) * 100]; };
  function drawBoard() {
    const b = new Chess(G.fens[cur]).board(), mv = cur > 0 ? G.moves[cur - 1] : null, k = G.cls[cur];
    let s = "";
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const x = (flip ? 7 - f : f) * 100, y = (flip ? 7 - r : r) * 100, sq = String.fromCharCode(97 + f) + (8 - r), light = (r + f) % 2 === 0;
      s += `<rect x="${x}" y="${y}" width="100" height="100" fill="${light ? "#EEEED2" : "#769656"}"/>`;
      if (mv && (sq === mv.from || sq === mv.to)) s += `<rect x="${x}" y="${y}" width="100" height="100" fill="#F6F669" opacity="${light ? .6 : .5}"/>`;
    }
    for (let i = 0; i < 8; i++) {
      const fl = String.fromCharCode(97 + (flip ? 7 - i : i)), rk = flip ? i + 1 : 8 - i;
      s += `<text x="${i * 100 + 94}" y="793" font-size="19" text-anchor="end" font-weight="700" fill="${i % 2 ? "#EEEED2" : "#769656"}">${fl}</text>`;
      s += `<text x="5" y="${i * 100 + 22}" font-size="19" font-weight="700" fill="${i % 2 ? "#EEEED2" : "#769656"}">${rk}</text>`;
    }
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const p = b[r][f];
      if (p) s += `<image href="${PIECES[p.color + p.type]}" x="${(flip ? 7 - f : f) * 100}" y="${(flip ? 7 - r : r) * 100}" width="100" height="100"/>`;
    }
    const A = cur > 0 ? G.an[cur - 1] : null;
    if (A?.best && k && k !== "best" && k !== "bp") {
      const [x1, y1] = sqXY(A.best.slice(0, 2)), [x2, y2] = sqXY(A.best.slice(2, 4)), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
      s += `<defs><marker id="s-ah" viewBox="0 0 10 10" refX="4" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#96BE46"/></marker></defs>
        <line x1="${x1 + 50 + dx / L * 18}" y1="${y1 + 50 + dy / L * 18}" x2="${x2 + 50 - dx / L * 30}" y2="${y2 + 50 - dy / L * 30}" stroke="#96BE46" stroke-width="20" stroke-linecap="round" opacity=".85" marker-end="url(#s-ah)"/>`;
    }
    if (mv && k) {
      const [x, y] = sqXY(mv.to), bx = Math.min(x + 88, 778), by = Math.max(y + 12, 22);
      s += `<circle cx="${bx}" cy="${by}" r="21" fill="${CLS[k][2]}" stroke="#fff" stroke-width="3"/><text x="${bx}" y="${by + 1}" text-anchor="middle" dominant-baseline="middle" font-size="${CLS[k][1].length > 1 ? 17 : 21}" font-weight="800" fill="#fff">${CLS[k][1]}</text>`;
    }
    q("#s-board").innerHTML = s;
    const e = G.an[cur], wp = e ? WP(e) : 50, wa = wp >= 50, t = q("#s-ebar-t");
    q("#s-ebar-w").style.height = wp + "%";
    q("#s-ebar").classList.toggle("flip", flip);
    t.textContent = e ? evTxt(e).replace("+", "") : "";
    t.className = wa === flip ? "top" : "";
    t.style.color = wa ? "#302E2B" : "#fff";
  }

  function players() {
    const h = G.h, w = { n: h.White || "Weiß", r: h.WhiteElo, c: "w" }, b = { n: h.Black || "Schwarz", r: h.BlackElo, c: "b" };
    const html = p => `<span class="sch-av ${p.c}">${esc((p.n[0] || "?").toUpperCase())}</span><span class="sch-pn">${esc(p.n)}${p.r && p.r !== "?" ? ` <span class="muted">(${esc(p.r)})</span>` : ""}</span>`;
    q("#s-top").innerHTML = html(flip ? w : b);
    q("#s-bot").innerHTML = html(flip ? b : w);
  }

  function moveList() {
    const M = G.moves;
    const cell = j => {
      if (j < 0 || j >= M.length) return "<span></span>";
      const k = G.cls[j + 1], badge = k && k !== "bp" && k !== "gut" ? `<span class="sch-ic" style="--c:${CLS[k][2]}">${CLS[k][1]}</span>` : "";
      return `<button type="button" class="sch-mv${cur === j + 1 ? " on" : ""}" data-p="${j + 1}">${badge}${esc(DE(M[j].san))}</button>`;
    };
    const off = M.length && M[0].color === "b" ? 1 : 0, start = +G.fens[0].split(" ")[5];
    let s = "";
    for (let i = -off, row = 0; i < M.length; i += 2, row++) s += `<div class="sch-mrow"><span class="sch-no">${start + row}.</span>${cell(i)}${cell(i + 1)}</div>`;
    const box = q("#s-moves");
    box.innerHTML = s;
    const on = box.querySelector(".on");
    if (on) { const r = on.getBoundingClientRect(), br = box.getBoundingClientRect(); if (r.top < br.top || r.bottom > br.bottom) box.scrollTop += r.top - br.top - box.clientHeight / 2; }
  }

  function coach() {
    const ex = q("#s-ex"), ic = q("#s-cic");
    ex.dataset.p = cur;
    if (cur === 0) {
      ic.style.removeProperty("--c"); ic.textContent = "♞";
      const meta = [G.h.Event, G.h.Date, G.h.Result].filter(x => x && x !== "?" && !/\?\?/.test(x)).join(" · ");
      ex.innerHTML = `<h3>${esc(G.h.White || "Weiß")} – ${esc(G.h.Black || "Schwarz")}</h3>${meta ? `<p class="sch-ev">${esc(meta)}</p>` : ""}<p>Geh mit ▶ oder den Pfeiltasten durch die Partie. Zu jedem Zug steht hier, wie gut er war.</p>`;
      return;
    }
    const m = G.moves[cur - 1], k = G.cls[cur], no = +G.fens[cur - 1].split(" ")[5], lbl = `${no}${m.color === "w" ? "." : "…"} ${DE(m.san)}`;
    if (!k) { ic.style.removeProperty("--c"); ic.textContent = "…"; ex.innerHTML = `<h3>${esc(lbl)}</h3><p>Wird noch analysiert …</p>`; return; }
    ic.style.setProperty("--c", CLS[k][2]); ic.textContent = CLS[k][1];
    ex.innerHTML = `<h3>${esc(lbl)} – ${CLS[k][0]}</h3><p class="sch-ev">Bewertung ${evTxt(G.an[cur - 1])} → ${evTxt(G.an[cur])}</p><p id="s-ext"></p>`;
    q("#s-ext").textContent = explain(cur);
  }

  function report() {
    const M = G.moves, acc = { w: [0, 0], b: [0, 0] }, cnt = {};
    for (const k in CLS) cnt[k] = { w: 0, b: 0 };
    for (let i = 1; i <= M.length; i++) { const c = M[i - 1].color, k = G.cls[i]; if (!k) continue; cnt[k][c]++; acc[c][0] += accOf(G.loss[i]); acc[c][1]++; }
    const A = c => acc[c][1] ? (acc[c][0] / acc[c][1]).toFixed(1).replace(".", ",") : "–";
    const accs = `<div class="sch-accs">
        <div class="sch-acc w"><small>${esc(G.h.White || "Weiß")}</small><strong class="num">${A("w")}</strong><small>Genauigkeit</small></div>
        <div class="sch-acc b"><small>${esc(G.h.Black || "Schwarz")}</small><strong class="num">${A("b")}</strong><small>Genauigkeit</small></div>
      </div>`;
    q("#s-acc").innerHTML = accs; q("#s-acc2").innerHTML = accs;
    q("#s-cats").innerHTML = Object.keys(CLS).map(k => `<span class="num" style="color:${CLS[k][2]}">${cnt[k].w}</span><span class="sch-lab"><span class="sch-ic" style="--c:${CLS[k][2]}">${CLS[k][1]}</span>${CLS[k][0]}</span><span class="num" style="color:${CLS[k][2]}">${cnt[k].b}</span>`).join("");
  }

  function graph() {
    const s = q("#s-graph"); if (!s || !G) return;
    const W = s.clientWidth, H = s.clientHeight; if (!W) return;
    const N = G.fens.length - 1 || 1, X = i => i / N * W, Y = e => H - WP(e) / 100 * H;
    let d = `M0 ${H} L0 ${H / 2}`, dots = "";
    for (let i = 0; i <= N; i++) {
      const e = G.an[i]; if (!e) break;
      d += ` L${X(i).toFixed(1)} ${Y(e).toFixed(1)}`;
      const k = G.cls[i]; if (k === "pat" || k === "feh" || k === "ung") dots += `<circle cx="${X(i)}" cy="${Y(e)}" r="3.5" fill="${CLS[k][2]}"/>`;
    }
    d += ` L${X(Math.max(0, G.an.length - 1))} ${H} Z`;
    s.innerHTML = `<rect width="${W}" height="${H}" fill="#403D39"/><path d="${d}" fill="#fff"/><line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#8A8682"/><line x1="${X(cur)}" x2="${X(cur)}" y1="0" y2="${H}" stroke="var(--accent)" stroke-width="2"/>${dots}`;
  }

  function render(light) {
    if (!G || !alive) return;
    players(); drawBoard(); moveList(); report(); graph();
    if (!light || !q("#s-ext") || q("#s-ex").dataset.p !== String(cur)) coach();
  }
  const go = p => { if (!G) return; cur = Math.max(0, Math.min(G.fens.length - 1, p)); render(); };

  function setTab(t) {
    tab = t;
    el.querySelectorAll(".sch-panel [role=tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.t === t));
    q("#s-ana").hidden = t !== "ana"; q("#s-repb").hidden = t !== "rep"; q("#s-load").hidden = t !== "load";
    if (t === "ana") graph();
  }

  /* ----- chess.com ----- */
  async function loadUser(u) {
    const err = q("#s-ccerr"), ul = q("#s-games"), name = u.trim().toLowerCase();
    err.hidden = true; ul.innerHTML = `<li class="note">Lade Partien …</li>`; store.set(USER_KEY, u.trim());
    try {
      const ar = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(name)}/games/archives`);
      if (ar.status === 404) throw new Error("404");
      if (!ar.ok) throw new Error("net");
      const list = (await ar.json()).archives || [];
      let all = [];
      for (const url of list.slice(-3).reverse()) {
        if (all.length >= 25) break;
        const g = await (await fetch(url)).json();
        all = all.concat((g.games || []).filter(x => x.pgn && (x.rules || "chess") === "chess").reverse());
      }
      if (!alive) return;
      games = all.slice(0, 25);
      if (!games.length) { ul.innerHTML = `<li class="note">Keine Partien in den letzten drei Monaten gefunden.</li>`; return; }
      ul.innerHTML = games.map((g, k) => {
        const meW = g.white.username.toLowerCase() === name, mine = meW ? g.white : g.black, opp = meW ? g.black : g.white;
        const res = mine.result === "win" ? ["win", "+"] : DRAW.includes(mine.result) ? ["draw", "½"] : ["loss", "−"];
        const dt = new Date(g.end_time * 1000).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
        return `<li><button type="button" data-g="${k}"><span class="sch-gd">${esc(dt)}<br>${esc(TC[g.time_class] || g.time_class)}</span>
          <span class="sch-go"><span class="sch-av ${meW ? "b" : "w"} mini"></span>${esc(opp.username)} <span class="muted">(${esc(opp.rating)})</span></span>
          <span class="sch-res ${res[0]}">${res[1]}</span></button></li>`;
      }).join("");
    } catch (e) {
      ul.innerHTML = ""; err.hidden = false;
      err.textContent = e.message === "404" ? "Diesen Benutzernamen gibt es auf chess.com nicht." : "chess.com ist gerade nicht erreichbar. Prüfe die Internetverbindung oder füge die PGN unten ein.";
    }
  }

  /* ----- Bedienung ----- */
  el.querySelectorAll(".sch-panel [role=tab]").forEach(b => b.onclick = () => setTab(b.dataset.t));
  q("#s-ccf").onsubmit = e => { e.preventDefault(); if (q("#s-user").value.trim()) loadUser(q("#s-user").value); };
  q("#s-games").onclick = e => { const b = e.target.closest("button[data-g]"); if (b) loadPGN(games[+b.dataset.g].pgn, q("#s-user").value.trim()); };
  q("#s-go").onclick = () => { const ok = loadPGN(q("#s-pgn").value); q("#s-pgnerr").hidden = ok; if (!ok) q("#s-pgnerr").textContent = "Diese PGN konnte nicht gelesen werden."; };
  q("#s-demo").onclick = () => { q("#s-pgn").value = DEMO; q("#s-go").click(); };
  const onNav = e => {
    const n = e.target.closest("[data-n]")?.dataset.n;
    if (n === "first") go(0); else if (n === "prev") go(cur - 1); else if (n === "next") go(cur + 1); else if (n === "last") go(1e9);
    else if (n === "flip" && G) { flip = !flip; render(); }
  };
  el.querySelectorAll(".sch-nav").forEach(n => n.onclick = onNav);
  // Am Handy: rechte Brett-Hälfte antippen = Zug vor, linke = zurück
  q("#s-board").onclick = e => { if (!G || !matchMedia("(pointer: coarse)").matches) return; const r = q("#s-board").getBoundingClientRect(); go(cur + (e.clientX - r.left > r.width / 2 ? 1 : -1)); };
  q("#s-mode").onclick = e => {
    const b = e.target.closest("[data-m]"); if (!b || b.dataset.m === mode) return;
    mode = b.dataset.m; store.set(MODE_KEY, mode);
    q("#s-mode").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.dataset.m === mode));
    if (G) { eng?.stop(); G.an = []; G.cls = []; G.loss = []; render(); runAnalysis(); }
  };
  q("#s-moves").onclick = e => { const b = e.target.closest(".sch-mv"); if (b) go(+b.dataset.p); };
  q("#s-fig").onclick = e => { if (!G) return; const r = q("#s-fig").getBoundingClientRect(); go(Math.round((e.clientX - r.left) / r.width * (G.fens.length - 1))); };
  const onKey = e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector(".overlay")) return;
    if (e.key === "ArrowRight") { go(cur + 1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { go(cur - 1); e.preventDefault(); }
  };
  document.addEventListener("keydown", onKey);
  const ro = new ResizeObserver(graph); ro.observe(q("#s-fig"));
  const su = store.get(USER_KEY); if (su) q("#s-user").value = su;

  q("#s-ex").innerHTML = `<p>Lade Schach-Bibliothek …</p>`;
  loadScript(LIBS.chess).then(() => {
    if (!alive) return;
    try { eng = createPool(); } catch (e) { q("#s-prog-t").textContent = "Die Engine wird von diesem Browser nicht unterstützt."; }
    eng?.ready.catch(() => { if (alive) q("#s-prog-t").textContent = "Die Engine konnte nicht geladen werden. Internetverbindung prüfen und Bereich neu öffnen."; });
    loadPGN(DEMO);
    if (su) { setTab("load"); loadUser(su); }
  }).catch(e => { q("#s-ex").innerHTML = `<p class="err">${esc(e.message)}</p>`; });

  return () => { alive = false; runId++; document.removeEventListener("keydown", onKey); ro.disconnect(); cancelAnimationFrame(rq); eng?.quit(); };
}
