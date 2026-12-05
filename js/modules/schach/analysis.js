// Analyse-Ansicht: Brett (selbst ziehen möglich), Züge mit Bewertung und Erklärung, Engine-Varianten,
// „Beste Fortsetzung“ abspielen, Bericht (Genauigkeit, Spielstärke, Stufen, Phasen) und Einblicke
// (Taktiken, Schachprinzipien, Bedenkzeit). Außerdem reviewGame() für die Auswertung im Hintergrund.
import { esc } from "../../core/ui.js";
import { createBoard, playSound, soundFor } from "./board.js";
import { PIECES } from "./pieces.js";
import { MODES } from "./engine.js";
import * as R from "./review.js";

const { CLS, CLS_ORDER, DE, COL } = R;
const evalOf = a => a ? { cp: a.cp, mate: a.mate, term: a.term } : null;

/* ---------- Speichern: Analyse kompakt ---------- */
export const slimAn = an => an.map(a => ({ c: a.cp ?? 0, m: a.mate ?? null, b: a.best ?? null, p: (a.pv || []).slice(0, 10).join(" "), c2: a.cp2 ?? null, m2: a.mate2 ?? null, b2: a.b2 ?? null, t: a.term ?? null }));
export const fatAn = an => an.map(a => ({ cp: a.c, mate: a.m, best: a.b, pv: a.p ? a.p.split(" ") : [], cp2: a.c2, mate2: a.m2, b2: a.b2, term: a.t }));

/** Ganze Partie auswerten. opts: { pool, book, mode, onUpdate(G, done, total), stop(), paused() } → G oder null (abgebrochen) */
export async function reviewGame(pgn, { pool, book, mode = "fast", onUpdate, stop = () => false, paused = () => false }) {
  const G = R.parseGame(pgn); if (!G) return null;
  const engines = await pool.ready, lim = MODES[mode] || MODES.fast, N = G.fens.length;
  G.an = []; let next = 0, done = 0;
  const wait = () => new Promise(r => setTimeout(r, 250));
  await Promise.all(engines.map(async e => {
    for (;;) {
      while (paused() && !stop()) await wait();
      if (stop()) return;
      const i = next++; if (i >= N) return;
      const c = new Chess(G.fens[i]);
      let a;
      if (c.in_checkmate()) a = { cp: c.turn() === "w" ? -2000 : 2000, mate: null, best: null, pv: [], term: "mate" };
      else if (c.game_over()) a = { cp: 0, mate: null, best: null, pv: [], term: "draw" };
      else {
        const r = await e.search(G.fens[i], { depth: lim.depth, movetime: lim.movetime, multipv: 2 });
        const l1 = r.lines[0] || { cp: 0, mate: null, pv: [] }, l2 = r.lines[1];
        a = { cp: l1.cp, mate: l1.mate, best: r.best, pv: l1.pv, cp2: l2 ? l2.cp : null, mate2: l2 ? l2.mate : null, b2: l2?.pv?.[0] || null };
      }
      if (stop()) return;
      G.an[i] = a; done++;
      onUpdate?.(G, done, N);
    }
  }));
  if (stop()) return null;
  R.classifyAll(G, book);
  return G;
}

/* ---------- Mini-Brett (für Taktiken) ---------- */
export function miniBoard(fen, flip, arrow, theme) {
  const c = new Chess(fen), b = c.board(), F = "abcdefgh";
  let s = "";
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const x = (flip ? 7 - f : f) * 100, y = (flip ? 7 - r : r) * 100;
    s += `<rect x="${x}" y="${y}" width="100" height="100" fill="${(r + f) % 2 ? theme.dk : theme.lt}"/>`;
    const p = b[r][f]; if (p) s += `<image href="${PIECES[p.color + p.type]}" x="${x}" y="${y}" width="100" height="100"/>`;
  }
  if (arrow) {
    const xy = sq => { const f = F.indexOf(sq[0]), r = 8 - +sq[1]; return [(flip ? 7 - f : f) * 100 + 50, (flip ? 7 - r : r) * 100 + 50]; };
    const [x1, y1] = xy(arrow.slice(0, 2)), [x2, y2] = xy(arrow.slice(2, 4));
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#96BE46" stroke-width="18" stroke-linecap="round" opacity=".85"/>`;
  }
  return `<svg viewBox="0 0 800 800" class="sch-mini" aria-hidden="true">${s}</svg>`;
}

/* ---------- Ansicht ---------- */
export function createAnalysis(el, deps) {
  // deps: { cfg(), theme(), pool(), live(), book(), loadStored(id), save(meta, G), back(), bgPause(on) }
  let G = null, meta = null, cur = 0, flip = false, vari = null, auto = null, runId = 0, tab = "zuege", liveRes = null, liveFen = null, rq = 0, alive = true;
  const q = s => el.querySelector(s);

  el.innerHTML = `
    <div class="sch">
      <div class="sch-bcol">
        <div class="sch-pbar" id="a-top"></div>
        <div class="sch-ebar" id="a-ebar"><i id="a-ebar-w"></i><b id="a-ebar-t"></b></div>
        <svg class="sch-board" id="a-board" viewBox="0 0 800 800" role="img" aria-label="Schachbrett – Figuren lassen sich ziehen"></svg>
        <div class="sch-pbar" id="a-bot"></div>
        <div class="sch-nav m" data-nav></div>
      </div>
      <section class="sch-panel card">
        <div class="sch-ph"><button type="button" class="btn ghost small" id="a-back">‹ Partien</button><span class="sch-ptitle" id="a-title"></span></div>
        <div class="seg full" role="tablist" aria-label="Ansicht">
          <button type="button" role="tab" data-t="zuege" aria-selected="true">Züge</button>
          <button type="button" role="tab" data-t="bericht" aria-selected="false">Bericht</button>
          <button type="button" role="tab" data-t="einblicke" aria-selected="false">Einblicke</button>
        </div>
        <div class="sch-body" id="a-zuege">
          <div class="sch-coach"><span class="sch-ic big" id="a-cic">♞</span><div class="sch-bub" id="a-ex" aria-live="polite"></div></div>
          <div class="sch-var" id="a-var" hidden></div>
          <div class="sch-live" id="a-live"></div>
          <div class="sch-graph" id="a-fig" title="Bewertungsverlauf – anklicken zum Springen"><svg id="a-graph"></svg></div>
          <div class="sch-status"><p class="note sch-prog-t" id="a-prog-t"></p></div>
          <div class="sch-moves" id="a-moves"></div>
        </div>
        <div class="sch-body" id="a-bericht" hidden></div>
        <div class="sch-body" id="a-einblicke" hidden></div>
        <div class="sch-prog"><i id="a-prog"></i></div>
        <div class="sch-nav d" data-nav></div>
      </section>
    </div>`;
  const navHtml = `<button type="button" class="btn" data-n="first" aria-label="Zum Anfang">⏮</button><button type="button" class="btn" data-n="prev" aria-label="Zug zurück">◀</button><button type="button" class="btn" data-n="next" aria-label="Zug vor">▶</button><button type="button" class="btn" data-n="last" aria-label="Zum Ende">⏭</button><button type="button" class="btn" data-n="key" aria-label="Nächster wichtiger Zug" title="Nächster wichtiger Zug">⇥</button><button type="button" class="btn" data-n="flip" aria-label="Brett drehen">⇅</button>`;
  el.querySelectorAll("[data-nav]").forEach(n => { n.innerHTML = navHtml; n.onclick = onNav; });

  const board = createBoard(q("#a-board"), { onMove: userMove });

  /* ----- Position, Varianten ----- */
  const inVar = () => !!vari;
  const posFen = () => vari ? (vari.idx ? vari.moves[vari.idx - 1].fen : G.fens[vari.base]) : G.fens[cur];
  function userMove(from, to, promo) {
    stopAuto();
    const fen = posFen(), c = new Chess(fen), mv = c.move({ from, to, promotion: promo || "q" });
    if (!mv) { render(); return; }
    if (!vari && cur < G.moves.length && R.uciOf(G.moves[cur]) === R.uciOf(mv)) { go(cur + 1, true); return; }
    if (vari && vari.idx < vari.moves.length && vari.moves[vari.idx].uci === R.uciOf(mv)) { vari.idx++; afterMove(mv); return; }
    if (!vari) vari = { base: cur, moves: [], idx: 0, label: "Eigene Variante" };
    vari.moves = vari.moves.slice(0, vari.idx);
    vari.moves.push({ san: mv.san, mv, fen: c.fen(), uci: R.uciOf(mv) });
    vari.idx = vari.moves.length;
    if (vari.label !== "Eigene Variante") vari.label = "Eigene Variante";
    afterMove(mv);
  }
  function afterMove(mv) { if (deps.cfg().sound) playSound(soundFor(mv)); render(false, { from: mv.from, to: mv.to }); }
  function showLine(base, pv, label) {
    stopAuto();
    const moves = R.line(G.fens[base], pv, 12);
    if (!moves.length) return;
    vari = { base, moves, idx: 0, label };
    render();
    auto = setInterval(() => {
      if (!vari || vari.idx >= vari.moves.length) { stopAuto(); return; }
      vari.idx++; afterMove(vari.moves[vari.idx - 1].mv);
    }, 900);
  }
  const stopAuto = () => { if (auto) { clearInterval(auto); auto = null; } };
  const exitVar = () => { stopAuto(); if (vari) { cur = vari.base; vari = null; render(); } };

  function go(p, sound) {
    if (!G) return;
    stopAuto();
    if (vari) { vari = null; }
    const n = Math.max(0, Math.min(G.fens.length - 1, p));
    const anim = n === cur + 1 ? { from: G.moves[cur].from, to: G.moves[cur].to } : null;
    if (n === cur + 1 && deps.cfg().sound) playSound(soundFor(G.moves[cur]));
    cur = n; render(false, anim);
  }
  function onNav(e) {
    const n = e.target.closest("[data-n]")?.dataset.n; if (!n || !G) return;
    if (n === "flip") { flip = !flip; render(); return; }
    if (vari) {
      stopAuto();
      if (n === "prev") { if (vari.idx > 0) { vari.idx--; render(); } else exitVar(); }
      else if (n === "next") { if (vari.idx < vari.moves.length) { vari.idx++; afterMove(vari.moves[vari.idx - 1].mv); } }
      else if (n === "first") { vari.idx = 0; render(); }
      else if (n === "last") { vari.idx = vari.moves.length; render(); }
      else if (n === "key") { exitVar(); nextKey(); }
      return;
    }
    if (n === "first") go(0); else if (n === "prev") go(cur - 1); else if (n === "next") go(cur + 1, true); else if (n === "last") go(1e9); else if (n === "key") nextKey();
  }
  function nextKey() {
    for (let i = cur + 1; i < G.fens.length; i++) if (R.KEY.has(G.cls[i])) { go(i); return; }
    go(G.fens.length - 1);
  }

  /* ----- Zeichnen ----- */
  const theme = () => deps.theme();
  function render(light, anim) {
    if (!G || !alive) return;
    const fen = posFen(), k = !vari && cur > 0 ? G.cls[cur] : null, A = !vari && cur > 0 ? G.an[cur - 1] : null;
    let arrow = null, last = null, badge = null;
    if (vari) { const m = vari.idx ? vari.moves[vari.idx - 1].mv : null; last = m ? { from: m.from, to: m.to } : null; const lb = liveRes?.fen === fen && liveRes.best; if (lb && !auto) arrow = { from: lb.slice(0, 2), to: lb.slice(2, 4) }; }
    else if (cur > 0) {
      const m = G.moves[cur - 1]; last = { from: m.from, to: m.to };
      if (k) badge = { sq: m.to, sym: CLS[k].sym, color: CLS[k].color };
      if (A?.best && k && !["best", "brillant", "stark", "buch", "gut1"].includes(k)) arrow = { from: A.best.slice(0, 2), to: A.best.slice(2, 4) };
    }
    board.set({ fen, flip, last, arrow, badge, theme: deps.cfg().board, anim: deps.cfg().anim, interactive: true }, anim && deps.cfg().anim ? anim : null);
    // Bewertungsbalken
    const e = vari ? (liveRes?.fen === fen ? liveRes.eval : null) : evalOf(G.an[cur]);
    const wp = e ? R.WP(e) : 50, wa = wp >= 50, t = q("#a-ebar-t");
    q("#a-ebar-w").style.height = wp + "%"; q("#a-ebar").classList.toggle("flip", flip);
    t.textContent = e ? R.fmtEval(e).replace("+", "") : ""; t.className = wa === flip ? "top" : ""; t.style.color = wa ? "#302E2B" : "#fff";
    players(); varBar(); moveList(); graph();
    if (!light || q("#a-ex").dataset.p !== key()) coach();
    if (tab === "bericht" && !light) bericht();
    if (tab === "einblicke" && !light) einblicke();
    startLive();
  }
  const key = () => vari ? "v" + vari.base + ":" + vari.idx + ":" + vari.moves.length : String(cur) + (G.cls[cur] ? "c" : "");
  function players() {
    const h = G.h, tm = G.times, ply = vari ? vari.base : cur;
    const clock = col => { if (!tm) return ""; let i = ply - 1; while (i >= 0 && G.moves[i].color !== col) i--; const s = i >= 0 ? tm.left[i] : G.tc?.base; return s != null ? `<span class="sch-clock">${R.clockTxt(s)}</span>` : ""; };
    const html = (n, r, c) => `<span class="sch-av ${c}">${esc((n[0] || "?").toUpperCase())}</span><span class="sch-pn">${esc(n)}${r && r !== "?" ? ` <span class="muted">(${esc(r)})</span>` : ""}</span>${clock(c)}`;
    const w = html(h.White || "Weiß", h.WhiteElo, "w"), b = html(h.Black || "Schwarz", h.BlackElo, "b");
    q("#a-top").innerHTML = flip ? w : b; q("#a-bot").innerHTML = flip ? b : w;
  }
  function varBar() {
    const box = q("#a-var");
    if (!vari) { box.hidden = true; return; }
    box.hidden = false;
    let no = +G.fens[vari.base].split(" ")[5], t = G.fens[vari.base].split(" ")[1], s = "";
    vari.moves.forEach((m, k) => {
      const lbl = (t === "w" ? no + ". " : k === 0 ? no + "… " : "") + DE(m.san);
      s += `<button type="button" class="sch-vm${vari.idx === k + 1 ? " on" : ""}" data-vi="${k + 1}">${esc(lbl)}</button>`;
      if (t === "b") no++; t = t === "w" ? "b" : "w";
    });
    box.innerHTML = `<div class="sch-var-h"><b>${esc(vari.label)}</b><button type="button" class="btn small" id="a-exit">Zurück zur Partie</button></div><div class="sch-var-l">${s || '<span class="muted">Zieh eine Figur auf dem Brett.</span>'}</div>`;
    q("#a-exit").onclick = exitVar;
    box.querySelectorAll("[data-vi]").forEach(b => b.onclick = () => { stopAuto(); vari.idx = +b.dataset.vi; render(); });
  }
  function moveList() {
    const M = G.moves, box = q("#a-moves");
    const cell = j => {
      if (j < 0 || j >= M.length) return "<span></span>";
      const k = G.cls[j + 1], badge = k && !["gut", "gut1"].includes(k) ? `<span class="sch-ic" style="--c:${CLS[k].color}">${CLS[k].sym}</span>` : "";
      return `<button type="button" class="sch-mv${!vari && cur === j + 1 ? " on" : ""}${vari && vari.base === j + 1 ? " base" : ""}" data-p="${j + 1}">${badge}${esc(DE(M[j].san))}</button>`;
    };
    const off = M.length && M[0].color === "b" ? 1 : 0, start = +G.fens[0].split(" ")[5];
    let s = "";
    for (let i = -off, row = 0; i < M.length; i += 2, row++) s += `<div class="sch-mrow"><span class="sch-no">${start + row}.</span>${cell(i)}${cell(i + 1)}</div>`;
    box.innerHTML = s;
    const on = box.querySelector(".on"); if (on) { const r = on.getBoundingClientRect(), br = box.getBoundingClientRect(); if (r.top < br.top || r.bottom > br.bottom) box.scrollTop += r.top - br.top - box.clientHeight / 2; }
  }
  function coach() {
    const ex = q("#a-ex"), ic = q("#a-cic");
    ex.dataset.p = key();
    const setIc = (sym, color) => { ic.textContent = sym; if (color) ic.style.setProperty("--c", color); else ic.style.removeProperty("--c"); };
    if (vari) {
      const fen = posFen(), e = liveRes?.fen === fen ? liveRes.eval : null;
      setIc("♞");
      ex.innerHTML = `<h3>${esc(vari.label)}</h3><p class="sch-ev">${e ? "Bewertung " + R.fmtEval(e) : "Engine rechnet …"}</p><p>${vari.label === "Eigene Variante" ? "Zieh weiter, wie du willst – die Engine bewertet jede Stellung. Die Partie bleibt unverändert." : "Mit ◀ ▶ gehst du die Fortsetzung Zug für Zug durch."}</p>`;
      return;
    }
    if (cur === 0) {
      setIc("♞");
      const meta2 = [G.opening?.name, G.h.Date && !/\?\?/.test(G.h.Date) ? G.h.Date.replace(/(\d+)\.(\d+)\.(\d+)/, "$3.$2.$1") : "", G.h.Result].filter(Boolean).join(" · ");
      ex.innerHTML = `<h3>${esc(G.h.White || "Weiß")} – ${esc(G.h.Black || "Schwarz")}</h3>${meta2 ? `<p class="sch-ev">${esc(meta2)}</p>` : ""}<p>Geh mit ▶ durch die Partie oder spring mit ⇥ zum nächsten wichtigen Zug. Du kannst jederzeit selbst Figuren ziehen.</p>`;
      return;
    }
    const m = G.moves[cur - 1], k = G.cls[cur], no = +G.fens[cur - 1].split(" ")[5], lbl = `${no}${m.color === "w" ? "." : "…"} ${DE(m.san)}`;
    if (!k) { setIc("…"); ex.innerHTML = `<h3>${esc(lbl)}</h3><p>Wird noch analysiert …</p>`; return; }
    setIc(CLS[k].sym, CLS[k].color);
    const A = G.an[cur - 1], B = G.an[cur], bad = R.BAD.has(k);
    const btns = [];
    if (A?.pv?.length && !["buch"].includes(k)) btns.push(`<button type="button" class="btn small" data-show="best">${k === "best" || k === "brillant" || k === "stark" ? "Fortsetzung zeigen" : "Beste Fortsetzung zeigen"}</button>`);
    if (bad && B?.pv?.length) btns.push(`<button type="button" class="btn small" data-show="reply">So bestraft der Gegner</button>`);
    ex.innerHTML = `<h3></h3><p class="sch-ev">Bewertung ${R.fmtEval(evalOf(A))} → ${R.fmtEval(evalOf(B))}</p><p id="a-ext"></p>${btns.length ? `<div class="sch-btns">${btns.join("")}</div>` : ""}`;
    ex.querySelector("h3").textContent = `${lbl} – ${CLS[k].name}`;
    q("#a-ext").textContent = R.explain(G, cur);
    ex.querySelectorAll("[data-show]").forEach(b => b.onclick = () => b.dataset.show === "best" ? showLine(cur - 1, A.pv, "Beste Fortsetzung") : showLine(cur, B.pv, "So bestraft der Gegner"));
  }
  function graph() {
    const s = q("#a-graph"); if (!s) return;
    const W = s.clientWidth, H = s.clientHeight; if (!W) return;
    const N = G.fens.length - 1 || 1, X = i => i / N * W, Y = e => H - R.WP(e) / 100 * H;
    let d = `M0 ${H} L0 ${H / 2}`, dots = "", last = 0;
    for (let i = 0; i <= N; i++) {
      const a = G.an[i]; if (!a) break; last = i;
      d += ` L${X(i).toFixed(1)} ${Y(a).toFixed(1)}`;
      const k = G.cls[i]; if (k && (R.BAD.has(k) || k === "brillant" || k === "stark")) dots += `<circle cx="${X(i)}" cy="${Y(a)}" r="3.5" fill="${CLS[k].color}"/>`;
    }
    d += ` L${X(last)} ${H} Z`;
    const cx = X(vari ? vari.base : cur);
    s.innerHTML = `<rect width="${W}" height="${H}" fill="#403D39"/><path d="${d}" fill="#fff"/><line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#8A8682"/><line x1="${cx}" x2="${cx}" y1="0" y2="${H}" stroke="var(--accent)" stroke-width="2"/>${dots}`;
  }

  /* ----- Engine live ----- */
  function startLive() {
    const box = q("#a-live"), cfg = deps.cfg();
    if (!cfg.live) { box.innerHTML = `<div class="sch-live-h"><span>Engine aus</span><button type="button" class="sch-sw" id="a-live-on" aria-pressed="false" aria-label="Engine einschalten"><i></i></button></div>`; q("#a-live-on").onclick = () => { liveFen = null; deps.setCfg({ live: true }); }; if (liveFen) { deps.live().stop(); liveFen = null; } return; }
    const fen = posFen();
    if (liveFen === fen && liveRes?.fen === fen) { drawLive(); return; }
    liveFen = fen;
    if (liveRes?.fen !== fen) liveRes = { fen, lines: [], depth: 0 };
    drawLive();
    const c = new Chess(fen);
    if (c.game_over()) { liveRes = { fen, lines: [], depth: 0, done: true, over: true }; drawLive(); return; }
    deps.live().analyse(fen, r => {
      if (!alive || r.error) return;
      const l1 = r.lines[0];
      liveRes = { fen, lines: r.lines, depth: r.depth, done: r.done, best: r.best || l1?.pv?.[0], eval: l1 ? { cp: l1.cp, mate: l1.mate } : null };
      if (posFen() !== fen) return;
      if (!rq) rq = requestAnimationFrame(() => { rq = 0; drawLive(); if (vari) { render(true); } });
    }, { depth: 20, multipv: 3 });
  }
  function drawLive() {
    const box = q("#a-live"), fen = liveRes.fen;
    const rows = liveRes.over ? `<p class="note">Partie zu Ende.</p>` : (liveRes.lines || []).slice(0, 3).map((l, k) => `<button type="button" class="sch-line" data-l="${k}"><span class="sch-chip ${R.WP(l) >= 50 ? "w" : "b"}">${R.fmtEval(l)}</span><span class="sch-lt">${esc(R.lineTxt(fen, l.pv, 8))}</span></button>`).join("") || `<p class="note">Engine rechnet …</p>`;
    box.innerHTML = `<div class="sch-live-h"><span>Engine${liveRes.depth ? " · Tiefe " + liveRes.depth : ""}</span><button type="button" class="sch-sw" id="a-live-off" aria-pressed="true" aria-label="Engine ausschalten"><i></i></button></div>${rows}`;
    q("#a-live-off").onclick = () => { deps.live().stop(); liveFen = null; deps.setCfg({ live: false }); };
    box.querySelectorAll("[data-l]").forEach(b => b.onclick = () => {
      const l = liveRes.lines[+b.dataset.l]; if (!l) return;
      if (vari) { const base = vari; const moves = R.line(posFen(), l.pv, 12); vari = { base: base.base, moves: base.moves.slice(0, base.idx).concat(moves), idx: base.idx, label: "Engine-Variante" }; stopAuto(); render(); auto = setInterval(() => { if (!vari || vari.idx >= vari.moves.length) { stopAuto(); return; } vari.idx++; afterMove(vari.moves[vari.idx - 1].mv); }, 900); }
      else showLine(cur, l.pv, "Engine-Variante");
    });
  }

  /* ----- Bericht ----- */
  function bericht() {
    const box = q("#a-bericht");
    if (!G.sum) { box.innerHTML = `<p class="note">Der Bericht erscheint, sobald die Analyse fertig ist.</p>`; return; }
    const S = G.sum, f = v => v == null ? "–" : v.toFixed(1).replace(".", ","), n = c => esc(c === "w" ? G.h.White || "Weiß" : G.h.Black || "Schwarz");
    const ph = { e: "Eröffnung", m: "Mittelspiel", n: "Endspiel" };
    box.innerHTML = `
      <div class="sch-accs">
        <div class="sch-acc w"><small>${n("w")}</small><strong class="num">${f(S.w.acc)}</strong><small>Genauigkeit</small></div>
        <div class="sch-acc b"><small>${n("b")}</small><strong class="num">${f(S.b.acc)}</strong><small>Genauigkeit</small></div>
      </div>
      <div class="sch-kv"><span>Spielstärke in dieser Partie</span><b class="num">≈ ${S.w.elo ?? "–"}</b><b class="num">≈ ${S.b.elo ?? "–"}</b></div>
      <div class="sch-kv"><span>Ø Centipawn-Verlust</span><b class="num">${S.w.acpl != null ? Math.round(S.w.acpl) : "–"}</b><b class="num">${S.b.acpl != null ? Math.round(S.b.acpl) : "–"}</b></div>
      ${G.opening ? `<div class="sch-open"><span class="muted">Eröffnung</span> ${esc(G.opening.eco)} · ${esc(G.opening.name)}</div>` : ""}
      <div class="sch-cats">${CLS_ORDER.map(k => `<span class="num" style="color:${CLS[k].color}">${S.w.counts[k]}</span><span class="sch-lab"><span class="sch-ic" style="--c:${CLS[k].color}">${CLS[k].sym}</span>${CLS[k].name}</span><span class="num" style="color:${CLS[k].color}">${S.b.counts[k]}</span>`).join("")}</div>
      <h4 class="sch-h4">Genauigkeit je Phase</h4>
      <div class="sch-phases">${["e", "m", "n"].map(p => `<span>${ph[p]}</span><b class="num">${f(S.w.phase[p])}</b><b class="num">${f(S.b.phase[p])}</b>`).join("")}</div>
      <p class="note">Spielstärke ist eine grobe Schätzung aus der Genauigkeit dieser einen Partie.</p>`;
  }

  /* ----- Einblicke ----- */
  let insightCol = null;
  function einblicke() {
    const box = q("#a-einblicke");
    if (!G.sum) { box.innerHTML = `<p class="note">Die Einblicke erscheinen, sobald die Analyse fertig ist.</p>`; return; }
    const col = insightCol || meta.my || "w", th = deps.themeColors();
    const tac = (G.tac ||= R.tactics(G)).filter(t => t.color === col);
    const pr = R.principles(G, col);
    const tm = G.times;
    let timeHtml = "";
    if (tm) {
      const own = G.moves.map((m, i) => ({ i, s: tm.spent[i], c: m.color })).filter(x => x.c === col);
      const max = Math.max(1, ...own.map(x => x.s)), avg = own.reduce((a, x) => a + x.s, 0) / (own.length || 1), long = own.reduce((a, x) => x.s > a.s ? x : a, own[0] || { s: 0, i: 0 });
      const low = Math.min(...G.moves.map((m, i) => m.color === col ? tm.left[i] : Infinity));
      timeHtml = `<h4 class="sch-h4">Bedenkzeit pro Zug</h4>
        <div class="sch-tbars">${own.map(x => `<button type="button" title="Zug ${Math.floor(x.i / 2) + 1}: ${x.s} s" data-p="${x.i + 1}" style="height:${Math.max(2, x.s / max * 100)}%;${G.cls[x.i + 1] && R.BAD.has(G.cls[x.i + 1]) ? `background:${CLS[G.cls[x.i + 1]].color}` : ""}"></button>`).join("")}</div>
        <div class="sch-kv2"><span>Ø pro Zug</span><b class="num">${avg.toFixed(1).replace(".", ",")} s</b></div>
        <div class="sch-kv2"><span>Längste Überlegung</span><b class="num">${long.s} s (Zug ${Math.floor(long.i / 2) + 1})</b></div>
        <div class="sch-kv2"><span>Wenigste Restzeit</span><b class="num">${R.clockTxt(low)}</b></div>`;
    }
    box.innerHTML = `
      <div class="seg full sch-colseg" role="group" aria-label="Spieler"><button type="button" data-c="w" aria-pressed="${col === "w"}">${esc(G.h.White || "Weiß")}</button><button type="button" data-c="b" aria-pressed="${col === "b"}">${esc(G.h.Black || "Schwarz")}</button></div>
      <h4 class="sch-h4">Taktiken</h4>
      ${tac.length ? `<div class="sch-tacs">${tac.map(t => `<button type="button" class="sch-tac" data-p="${t.ply}">${miniBoard(t.fen, col === "b", t.best, th)}<span class="sch-tac-l ${t.found ? "ok" : "no"}">${t.found ? "Gefunden" : "Verpasst"}</span><span class="sch-tac-t">${esc(t.motif.text.split(" – ")[0].split(":")[0])}</span><span class="muted">${Math.floor((t.ply - 1) / 2) + 1}${t.color === "w" ? "." : "…"} ${esc(t.san)}</span></button>`).join("")}</div>` : `<p class="note">Keine klaren Taktiken in dieser Partie.</p>`}
      <h4 class="sch-h4">Schachprinzipien</h4>
      <div class="sch-prins">${pr.map(p => `<div class="sch-prin"><span class="sch-pi ${p.ok ? "ok" : "no"}">${p.ok ? "✓" : "✕"}</span><span><b>${esc(p.label)}</b><small>${esc(p.detail)}</small></span></div>`).join("")}</div>
      ${timeHtml}`;
    box.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { insightCol = b.dataset.c; einblicke(); });
    box.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { setTab("zuege"); go(+b.dataset.p); });
  }

  function setTab(t) {
    tab = t;
    el.querySelectorAll(".sch-panel [role=tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.t === t));
    q("#a-zuege").hidden = t !== "zuege"; q("#a-bericht").hidden = t !== "bericht"; q("#a-einblicke").hidden = t !== "einblicke";
    if (t === "zuege") graph(); else if (t === "bericht") bericht(); else einblicke();
  }
  el.querySelectorAll(".sch-panel [role=tab]").forEach(b => b.onclick = () => setTab(b.dataset.t));
  q("#a-back").onclick = () => deps.back();
  q("#a-moves").onclick = e => { const b = e.target.closest(".sch-mv"); if (b) go(+b.dataset.p); };
  q("#a-fig").onclick = e => { if (!G) return; const r = q("#a-fig").getBoundingClientRect(); go(Math.round((e.clientX - r.left) / r.width * (G.fens.length - 1))); };
  const onKey = e => {
    if (el.offsetParent === null || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector(".overlay")) return;
    const map = { ArrowRight: "next", ArrowLeft: "prev", Home: "first", End: "last" };
    if (map[e.key]) { e.preventDefault(); onNav({ target: { closest: () => ({ dataset: { n: map[e.key] } }) } }); }
  };
  document.addEventListener("keydown", onKey);
  const ro = new ResizeObserver(() => graph()); ro.observe(q("#a-fig"));

  function finish() {
    G.sum = R.summary(G); G.times = R.times(G); G.tac = null;
    q("#a-prog").style.width = "100%";
  }

  /* ----- Öffnen ----- */
  async function open(m) {
    const id = ++runId;
    meta = m; vari = null; stopAuto(); liveRes = null; liveFen = null; insightCol = null;
    G = R.parseGame(m.pgn);
    q("#a-title").textContent = `${m.white} – ${m.black}`;
    if (!G) { q("#a-ex").innerHTML = `<p class="err">Diese Partie konnte nicht gelesen werden.</p>`; return; }
    G.an = []; G.cls = []; G.times = R.times(G);
    flip = m.my === "b"; cur = 0;
    setTab("zuege");
    const book = await deps.book();
    const stored = await deps.loadStored(m.id).catch(() => null);
    if (id !== runId) return;
    if (stored?.an?.length === G.fens.length) {
      G.an = fatAn(stored.an); R.classifyAll(G, book); finish();
      q("#a-prog-t").textContent = `Analyse gespeichert · ${MODES[stored.mode]?.label || ""}`;
      render(); return;
    }
    q("#a-prog").style.width = "0"; q("#a-prog-t").textContent = "Engine startet …";
    render();
    deps.bgPause(true);
    const t0 = performance.now(), mode = deps.cfg().mode;
    let tick = 0;
    try {
      const res = await reviewGame(m.pgn, {
        pool: deps.pool(), book, mode, stop: () => id !== runId || !alive,
        onUpdate: (g, done, total) => {
          if (id !== runId) return;
          G.an = g.an;
          q("#a-prog").style.width = (100 * done / total) + "%";
          q("#a-prog-t").textContent = `Analyse läuft … ${Math.round(100 * done / total)} %`;
          const t = performance.now(); if (t - tick > 300 || done === total) { tick = t; R.classifyAll(G, book); render(true); }
        }
      });
      if (!res || id !== runId) return;
      G.an = res.an; R.classifyAll(G, book); finish();
      q("#a-prog-t").textContent = `Analyse fertig in ${Math.max(1, Math.round((performance.now() - t0) / 1000))} s · ${MODES[mode].label}`;
      render();
      deps.save(m, G, mode).catch(e => console.error(e));
    } catch (e) {
      console.error(e);
      q("#a-prog-t").textContent = "Die Engine konnte nicht starten. Bereich neu öffnen oder Seite neu laden.";
    } finally { if (id === runId) deps.bgPause(false); }
  }

  return {
    open,
    refresh() { if (G) render(); },
    get gameId() { return meta?.id; },
    destroy() { alive = false; runId++; stopAuto(); cancelAnimationFrame(rq); document.removeEventListener("keydown", onKey); ro.disconnect(); }
  };
}
