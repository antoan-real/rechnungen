// Auswertung einer Partie (reine Funktionen, braucht das globale Chess aus vendor/chess/chess.js).
// Bewertung je Zug nach Gewinnchance (Win %), wie Lichess sie aus der Engine-Bewertung berechnet.
// Stufen (Bedeutung wie bei großen Schach-Apps, eigene Namen und Symbole):
//   brillant, stark, best, gut1 (ausgezeichnet), gut, buch, ungenau, fehler, verpasst, patzer

export const CLS = {
  brillant: { name: "Brillant", sym: "!!", color: "#8B5CF6" },
  stark: { name: "Stark", sym: "!", color: "#3B82F6" },
  best: { name: "Bester Zug", sym: "★", color: "#5FAE3E" },
  gut1: { name: "Ausgezeichnet", sym: "✓", color: "#7FBF4D" },
  gut: { name: "Gut", sym: "✓", color: "#97A38C" },
  buch: { name: "Buchzug", sym: "≡", color: "#A8865B" },
  ungenau: { name: "Ungenauigkeit", sym: "?!", color: "#E6B422" },
  fehler: { name: "Fehler", sym: "?", color: "#F0883E" },
  verpasst: { name: "Verpasst", sym: "✕", color: "#E8637A" },
  patzer: { name: "Patzer", sym: "??", color: "#E5433A" }
};
export const CLS_ORDER = ["brillant", "stark", "best", "gut1", "gut", "buch", "ungenau", "fehler", "verpasst", "patzer"];
export const BAD = new Set(["ungenau", "fehler", "verpasst", "patzer"]);
export const KEY = new Set(["brillant", "stark", "ungenau", "fehler", "verpasst", "patzer"]);

export const PN = { p: "Bauer", n: "Springer", b: "Läufer", r: "Turm", q: "Dame", k: "König" };
const PN_AKK = { p: "einen Bauern", n: "den Springer", b: "den Läufer", r: "den Turm", q: "die Dame", k: "den König" };
const PN_NOM = { p: "der Bauer", n: "der Springer", b: "der Läufer", r: "der Turm", q: "die Dame", k: "der König" };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
export const COL = { w: "Weiß", b: "Schwarz" };
const FILES = "abcdefgh";

export const DE = s => String(s).replace(/[NBRQK]/g, c => ({ N: "S", B: "L", R: "T", Q: "D", K: "K" })[c]);
export const fmtEval = e => !e ? "…" : e.term === "mate" ? "Matt" : e.mate != null ? (e.mate > 0 ? "+" : "−") + "M" + Math.abs(e.mate) : (e.cp > 0 ? "+" : e.cp < 0 ? "−" : "") + Math.abs(e.cp / 100).toFixed(1).replace(".", ",");
export const cpOf = e => e.mate != null ? (e.mate === 0 ? 0 : Math.sign(e.mate) * (2000 - Math.min(Math.abs(e.mate), 50) * 10)) : Math.max(-2000, Math.min(2000, e.cp || 0));
/** Gewinnchance für Weiß in Prozent */
export const WP = e => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cpOf(e))) - 1);
const wpFor = (e, col) => col === "w" ? WP(e) : 100 - WP(e);
export const accOf = loss => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

/* ---------- Partie einlesen ---------- */
/** PGN → { h, moves, fens, clocks, tc } oder null */
export function parseGame(pgn) {
  const c = new Chess();
  if (!c.load_pgn(pgn, { sloppy: true }) || !c.history().length) return null;
  const h = c.header(), moves = c.history({ verbose: true });
  const r = new Chess(h.SetUp === "1" && h.FEN ? h.FEN : undefined), fens = [r.fen()];
  for (const m of moves) { r.move(m); fens.push(r.fen()); }
  // Bedenkzeit: [%clk h:mm:ss] in der Reihenfolge der Züge
  const clk = [...pgn.matchAll(/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map(m => +m[1] * 3600 + +m[2] * 60 + +m[3]);
  const tcm = String(h.TimeControl || "").match(/^(\d+)(?:\+(\d+))?/);
  const tc = tcm ? { base: +tcm[1], inc: +(tcm[2] || 0) } : null;
  return { h, moves, fens, clocks: clk.length === moves.length ? clk : [], tc };
}

/* ---------- Brett-Hilfen ---------- */
export function grid(c) {
  const g = {};
  c.board().forEach((row, ri) => row.forEach((p, fi) => { if (p) g[FILES[fi] + (8 - ri)] = p; }));
  return g;
}
const sqAt = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8 ? FILES[f] + (r + 1) : null;
const fr = sq => [FILES.indexOf(sq[0]), +sq[1] - 1];
const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const KG = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]], BISH = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Felder der Figuren von color, die sq angreifen: [{ sq, type }] */
export function attackers(g, sq, color) {
  const [f, r] = fr(sq), out = [];
  const add = (s, types) => { const p = s && g[s]; if (p && p.color === color && types.includes(p.type)) out.push({ sq: s, type: p.type }); };
  const pr = color === "w" ? r - 1 : r + 1;
  add(sqAt(f - 1, pr), ["p"]); add(sqAt(f + 1, pr), ["p"]);
  for (const [a, b] of KN) add(sqAt(f + a, r + b), ["n"]);
  for (const [a, b] of KG) add(sqAt(f + a, r + b), ["k"]);
  for (const [dirs, types] of [[ROOK, ["r", "q"]], [BISH, ["b", "q"]]]) for (const [a, b] of dirs) {
    for (let k = 1; k < 8; k++) { const s = sqAt(f + a * k, r + b * k); if (!s) break; if (g[s]) { add(s, types); break; } }
  }
  return out;
}
/** Felder, die die Figur auf sq angreift */
function attacksFrom(g, sq) {
  const p = g[sq]; if (!p) return [];
  const [f, r] = fr(sq), out = [];
  if (p.type === "p") { const d = p.color === "w" ? 1 : -1; for (const a of [-1, 1]) { const s = sqAt(f + a, r + d); if (s) out.push(s); } return out; }
  if (p.type === "n" || p.type === "k") { for (const [a, b] of p.type === "n" ? KN : KG) { const s = sqAt(f + a, r + b); if (s) out.push(s); } return out; }
  const dirs = p.type === "r" ? ROOK : p.type === "b" ? BISH : [...ROOK, ...BISH];
  for (const [a, b] of dirs) for (let k = 1; k < 8; k++) { const s = sqAt(f + a * k, r + b * k); if (!s) break; out.push(s); if (g[s]) break; }
  return out;
}
const kingSq = (g, color) => Object.keys(g).find(s => g[s].type === "k" && g[s].color === color);
/** Figur auf sq ist hängend: angegriffen und ungedeckt, oder von einer billigeren Figur angegriffen */
export function hanging(g, sq) {
  const p = g[sq]; if (!p || p.type === "k") return false;
  const opp = p.color === "w" ? "b" : "w", att = attackers(g, sq, opp);
  if (!att.length) return false;
  if (Math.min(...att.map(a => VAL[a.type])) < VAL[p.type]) return true;
  return attackers(g, sq, p.color).length === 0;
}
export function material(c, col) { let v = 0; for (const row of c.board()) for (const p of row) if (p && p.type !== "k") v += (p.color === col ? 1 : -1) * VAL[p.type]; return v; }
const pieceCount = c => { let n = 0; for (const row of c.board()) for (const p of row) if (p && p.type !== "k" && p.type !== "p") n++; return n; };

/** UCI-Variante ab fen in SAN (max. n Züge): [{ san, mv, fen }] */
export function line(fen, pv, n = 99) {
  const c = new Chess(fen), out = [];
  for (const u of (pv || []).slice(0, n)) { const mv = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || "q" }); if (!mv) break; out.push({ san: mv.san, mv, fen: c.fen(), uci: u }); }
  return out;
}
export function lineTxt(fen, pv, n) {
  let no = +fen.split(" ")[5], t = fen.split(" ")[1], s = "";
  line(fen, pv, n).forEach((o, k) => { if (t === "w") s += no + ". "; else if (k === 0) s += no + "… "; s += DE(o.san) + " "; if (t === "b") no++; t = t === "w" ? "b" : "w"; });
  return s.trim();
}
export const uciOf = m => m.from + m.to + (m.promotion || "");
export const sanOf = (fen, uci) => { const o = line(fen, [uci], 1)[0]; return o ? DE(o.san) : uci; };

/* ---------- Motive ---------- */
/** Motive eines Zugs (uci) in Stellung fen: [{ id, text }] – Gabel, Abzug, Fesselung, Spieß, gefangene Figur, Matt */
export function motifs(fen, uci) {
  const c = new Chess(fen), before = grid(c), me = c.turn(), opp = me === "w" ? "b" : "w";
  const mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || "q" });
  if (!mv) return [];
  const g = grid(c), out = [];
  if (c.in_checkmate()) return [{ id: "matt", text: "setzt matt" }];
  const valuable = s => g[s] && g[s].color === opp && (g[s].type === "k" || VAL[g[s].type] >= 3);
  // Gabel: die gezogene Figur greift zwei wertvolle Figuren an (oder König + Figur)
  const hit = attacksFrom(g, mv.to).filter(valuable);
  const movedVal = VAL[g[mv.to].type];
  const worth = hit.filter(s => g[s].type === "k" || VAL[g[s].type] > movedVal || attackers(g, s, opp).length === 0);
  if (hit.length >= 2 && worth.length >= 1 && !hanging(g, mv.to)) out.push({ id: "gabel", text: `Gabel gegen ${hit.map(s => PN[g[s].type]).join(" und ")}` });
  // Abzug: eine andere Figur greift durch den Zug neu etwas Wertvolles an
  for (const s of Object.keys(g)) {
    const p = g[s]; if (p.color !== opp || !(p.type === "k" || VAL[p.type] >= 3)) continue;
    const now = attackers(g, s, me).filter(a => a.sq !== mv.to && "rbq".includes(a.type));
    const was = attackers(before, s, me).map(a => a.sq);
    if (now.some(a => !was.includes(a.sq))) { out.push({ id: "abzug", text: p.type === "k" ? "Abzugsschach" : `Abzugsangriff auf ${PN_AKK[p.type]}` }); break; }
  }
  // Fesselung / Spieß durch die gezogene Langschrittfigur
  if ("rbq".includes(g[mv.to].type)) {
    const [f, r] = fr(mv.to), dirs = g[mv.to].type === "r" ? ROOK : g[mv.to].type === "b" ? BISH : [...ROOK, ...BISH];
    for (const [a, b] of dirs) {
      let first = null;
      for (let k = 1; k < 8; k++) {
        const s = sqAt(f + a * k, r + b * k); if (!s) break;
        if (!g[s]) continue;
        if (g[s].color !== opp) break;
        if (!first) { first = s; continue; }
        const A = g[first], B = g[s];
        if (VAL[B.type] > VAL[A.type] && A.type !== "k" && (B.type === "k" || (A.type !== "p" && "qr".includes(B.type)))) out.push({ id: "fesselung", text: `Fesselung – ${PN_NOM[A.type]} kann nicht weg, dahinter steht ${PN_NOM[B.type]}` });
        else if (VAL[A.type] > VAL[B.type] && (A.type === "k" || A.type === "q") && VAL[B.type] >= 3) out.push({ id: "spiess", text: `Spieß – ${PN_NOM[A.type]} muss weichen, dahinter fällt ${PN_NOM[B.type]}` });
        break;
      }
    }
  }
  // Gefangene Figur: eine wertvolle gegnerische Figur ist angegriffen und hat kein sicheres Feld
  if (!c.in_check()) for (const s of Object.keys(g)) {
    const p = g[s]; if (p.color !== opp || VAL[p.type] < 3 || p.type === "k") continue;
    if (!attackers(g, s, me).length || !hanging(g, s)) continue;
    const esc = c.moves({ square: s, verbose: true });
    if (!esc.length) continue;   // gefesselt, nicht gefangen
    const safe = esc.some(m => { const t = new Chess(c.fen()); t.move(m); return !hanging(grid(t), m.to); });
    if (!safe) { out.push({ id: "gefangen", text: `${PN[p.type]} ist gefangen` }); break; }
  }
  // Schlagen einer hängenden Figur
  if (mv.captured && !out.length && VAL[mv.captured] >= 3 && !attackers(g, mv.to, opp).length) out.push({ id: "haengend", text: `gewinnt ${PN_AKK[mv.captured]} (ungedeckt)` });
  return out;
}

/* ---------- Auswertung ---------- */
/**
 * G: Ergebnis von parseGame + an (Engine-Ergebnis je Stellung: { cp, mate, best, pv, cp2, mate2, term }).
 * book: Eröffnungsbuch { "Stellung Zug Rochade": [eco, name] } oder null.
 * Ergänzt G.cls, G.loss, G.cpl, G.book, G.opening, G.phase.
 */
export function classifyAll(G, book) {
  const N = G.moves.length;
  G.cls = []; G.loss = []; G.cpl = []; G.book = [];
  // Buch und Eröffnungsname
  let inBook = true; G.opening = null;
  for (let i = 1; i <= N; i++) {
    const k = G.fens[i].split(" ").slice(0, 3).join(" "), hit = book && book[k];
    if (hit && i <= 40) G.opening = { eco: hit[0], name: hit[1], ply: i };
    G.book[i] = inBook && !!hit; if (!hit) inBook = false;
  }
  for (let i = 1; i <= N; i++) if (G.an[i - 1] && G.an[i]) classifyOne(G, i);
  G.phase = phases(G);
  return G;
}

function classifyOne(G, i) {
  const m = G.moves[i - 1], me = m.color, A = G.an[i - 1], B = G.an[i];
  const wb = wpFor(A, me), wa = wpFor(B, me), loss = Math.max(0, wb - wa);
  G.loss[i] = loss;
  G.cpl[i] = Math.max(0, Math.min(1000, (cpOf(A) - cpOf(B)) * (me === "w" ? 1 : -1)));
  const played = uciOf(m), isBest = played === A.best;
  let k;
  if (G.book[i]) k = "buch";
  else if ((isBest || loss <= 2) && wa >= 50 && wb < 97 && isSacrifice(G, i)) k = "brillant";
  else if ((isBest || loss <= 1) && A.cp2 != null && wb - wpFor({ cp: A.cp2, mate: A.mate2 }, me) >= 20 && wa >= 35 && !isRecapture(G, i)) k = "stark";
  else if (isBest) k = "best";
  else {
    const prev = G.cls[i - 1];
    const hadMate = A.mate != null && A.mate * (me === "w" ? 1 : -1) > 0, keepsMate = B.mate != null && B.mate * (me === "w" ? 1 : -1) > 0;
    if (loss >= 10 && wa >= 45 && ((prev === "fehler" || prev === "patzer") || (hadMate && !keepsMate))) k = "verpasst";
    else k = loss < 2 ? "gut1" : loss < 10 ? "gut" : loss < 20 ? "ungenau" : loss < 30 ? "fehler" : "patzer";
    if ((k === "patzer" || k === "fehler") && wa >= 90) k = "ungenau";   // weiterhin klar gewonnen
  }
  G.cls[i] = k;
}
const isRecapture = (G, i) => i > 1 && G.moves[i - 2].captured && G.moves[i - 1].to === G.moves[i - 2].to;
/** Opfer: nach dem Zug steht eine eigene Figur (mind. Leichtfigur) en prise, ohne dass gerade gleichwertig geschlagen wurde */
function isSacrifice(G, i) {
  const m = G.moves[i - 1], c = new Chess(G.fens[i]), g = grid(c);
  if (m.captured && VAL[m.captured] >= VAL[m.piece]) return false;
  if (c.in_check() && m.captured) return false;
  const before = grid(new Chess(G.fens[i - 1]));
  return Object.keys(g).some(s => {
    const p = g[s];
    if (p.color !== m.color || p.type === "k" || VAL[p.type] < 3 || !hanging(g, s)) return false;
    const wasSq = s === m.to ? m.from : s;
    return s === m.to || !hanging(before, wasSq);
  });
}

/** Phase je Stellung: "e" Eröffnung, "m" Mittelspiel, "n" Endspiel */
export function phases(G) {
  const out = [], lastBook = G.book.lastIndexOf(true);
  let left = false;
  for (let i = 0; i < G.fens.length; i++) {
    const c = new Chess(G.fens[i]), pc = pieceCount(c);
    if (pc <= 6) { out[i] = "n"; left = true; continue; }
    if (!left && (i <= Math.max(16, lastBook) && i <= 24 && pc > 10)) { out[i] = "e"; continue; }
    left = true; out[i] = "m";
  }
  return out;
}

/** Zusammenfassung je Farbe: Genauigkeit, Ø Centipawn-Verlust, Elo-Schätzung, Stufen, Genauigkeit je Phase */
export function summary(G) {
  const res = {};
  for (const col of ["w", "b"]) {
    const counts = Object.fromEntries(CLS_ORDER.map(k => [k, 0])), ph = { e: [], m: [], n: [] };
    let accSum = 0, n = 0, cpl = 0;
    for (let i = 1; i < G.fens.length; i++) {
      if (G.moves[i - 1].color !== col || G.cls[i] == null) continue;
      counts[G.cls[i]]++;
      const a = accOf(G.loss[i]); accSum += a; n++; cpl += G.cpl[i];
      ph[G.phase?.[i - 1] || "m"].push(a);
    }
    const acc = n ? accSum / n : null;
    const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    res[col] = { acc, acpl: n ? cpl / n : null, elo: acc == null ? null : eloOf(acc), counts, phase: { e: avg(ph.e), m: avg(ph.m), n: avg(ph.n) }, moves: n };
  }
  return res;
}
const ELO_TABLE = [[30, 200], [40, 350], [50, 550], [60, 800], [70, 1100], [75, 1300], [80, 1500], [85, 1750], [90, 2050], [94, 2400], [97, 2700], [99, 2950]];
export function eloOf(acc) {
  if (acc <= ELO_TABLE[0][0]) return ELO_TABLE[0][1];
  for (let k = 1; k < ELO_TABLE.length; k++) {
    const [a1, e1] = ELO_TABLE[k - 1], [a2, e2] = ELO_TABLE[k];
    if (acc <= a2) return Math.round((e1 + (e2 - e1) * (acc - a1) / (a2 - a1)) / 25) * 25;
  }
  return 3000;
}

/* ---------- Erklärung je Zug ---------- */
export function explain(G, i) {
  const m = G.moves[i - 1], A = G.an[i - 1], B = G.an[i], k = G.cls[i], me = m.color, op = me === "w" ? "b" : "w", s = me === "w" ? 1 : -1;
  const fb = G.fens[i - 1], fa = G.fens[i];
  if (B.term === "mate") return "Schachmatt – die Partie ist entschieden.";
  const bestS = A.best ? sanOf(fb, A.best) : "";
  const idea = () => { const mo = A.best ? motifs(fb, A.best) : []; return mo.length ? ` (${mo[0].text})` : ""; };
  if (k === "buch") return `Theorie${G.opening && G.opening.ply >= i ? ": " + G.opening.name : ""}. Dieser Zug steht so im Eröffnungsbuch.`;
  if (k === "brillant") return `Ein starkes Opfer: Die Figur darf geschlagen werden, trotzdem ist es der beste Zug. ${lineTxt(fb, A.pv, 5) ? "Idee: " + lineTxt(fb, A.pv, 5) + "." : ""}`;
  if (k === "stark") return `Der einzige gute Zug in dieser Stellung – alles andere wäre deutlich schlechter gewesen.${idea()}`;
  if (k === "best") { const mo = motifs(fb, A.best || uciOf(m)); return `Genau der Zug, den auch die Engine wählt${mo.length ? " – " + mo[0].text : ""}.`; }
  if (k === "gut1") return `Praktisch so gut wie der Engine-Zug ${bestS}.`;
  if (k === "gut") return `Solide. Etwas genauer war ${bestS}${idea()}.`;
  const t = [];
  if (A.mate != null && A.mate * s > 0 && !(B.mate != null && B.mate * s > 0)) t.push(`Hier gab es ein Matt in ${Math.abs(A.mate)}.`);
  else if (B.mate != null && B.mate * s < 0) t.push(`Danach hat ${COL[op]} ein Matt in ${Math.abs(B.mate)}.`);
  else {
    const reply = B.pv?.[0];
    const mo = reply ? motifs(fa, reply) : [];
    const r = line(fa, B.pv, 4), endC = r.length ? new Chess(r[r.length - 1].fen) : new Chess(fa), drop = material(new Chess(fa), me) - material(endC, me);
    const gNow = grid(new Chess(fa)), hang = Object.keys(gNow).filter(q => gNow[q].color === me && VAL[gNow[q].type] >= 3 && gNow[q].type !== "k" && hanging(gNow, q));
    if (k === "verpasst") t.push(`Der Gegner hatte gerade einen Fehler gemacht – hier war mehr drin.`);
    if (mo.length) t.push(`${COL[op]} antwortet mit ${DE(r[0]?.san || reply)}: ${mo[0].text}.`);
    else if (hang.length && drop >= 2) t.push(`${PN[gNow[hang[0]].type]} auf ${hang[0]} steht danach ungedeckt und geht verloren.`);
    else if (drop >= 2 && r[0]) t.push(`Nach ${DE(r[0].san)} verliert ${COL[me]} Material (etwa ${drop} Bauerneinheiten).`);
    else if (k !== "verpasst") t.push("Kein direkter Materialverlust, aber die Stellung wird schlechter.");
  }
  t.push(`Besser war ${bestS}${idea()}.`);
  return t.join(" ");
}

/* ---------- Taktiken (gefunden / verpasst) ---------- */
export function tactics(G) {
  const out = [];
  for (let i = 1; i < G.fens.length; i++) {
    const A = G.an[i - 1], k = G.cls[i];
    if (!A?.best || !k || k === "buch") continue;
    const mo = motifs(G.fens[i - 1], A.best).filter(x => x.id !== "haengend");
    if (!mo.length) continue;
    const me = G.moves[i - 1].color, gain = (() => { const l = line(G.fens[i - 1], A.pv, 5); return l.length ? material(new Chess(l[l.length - 1].fen), me) - material(new Chess(G.fens[i - 1]), me) : 0; })();
    const strong = mo[0].id === "matt" || (A.mate != null && A.mate * (me === "w" ? 1 : -1) > 0) || gain >= 2;
    if (!strong) continue;
    const found = uciOf(G.moves[i - 1]) === A.best || G.loss[i] < 3;
    if (!found && G.loss[i] < 10) continue;
    out.push({ ply: i, color: me, found, motif: mo[0], san: sanOf(G.fens[i - 1], A.best), fen: G.fens[i - 1], best: A.best });
  }
  return out;
}

/* ---------- Schachprinzipien ---------- */
export function principles(G, col) {
  const res = [], ownPly = i => G.moves[i - 1]?.color === col;
  const homeMinor = col === "w" ? ["b1", "g1", "c1", "f1"] : ["b8", "g8", "c8", "f8"];
  const at = i => grid(new Chess(G.fens[Math.min(i, G.fens.length - 1)]));
  // Entwicklung nach 10 Zügen
  const g10 = at(20), developed = homeMinor.filter(s => !(g10[s] && g10[s].color === col && "nb".includes(g10[s].type))).length;
  res.push({ id: "entw", label: "Figuren entwickeln", ok: developed >= 3, detail: `${developed} von 4 Leichtfiguren nach 10 Zügen entwickelt` });
  // Zentrum
  const centre = col === "w" ? ["d4", "e4", "d5", "e5"] : ["d5", "e5", "d4", "e4"];
  let cpawn = false;
  for (let i = 0; i <= Math.min(20, G.fens.length - 1); i++) { const g = at(i); if (centre.some(s => g[s] && g[s].color === col && g[s].type === "p")) { cpawn = true; break; } }
  res.push({ id: "zentrum", label: "Zentrum besetzen", ok: cpawn, detail: cpawn ? "Bauer im Zentrum (d/e-Linie)" : "Kein Bauer im Zentrum in der Eröffnung" });
  // Rochade
  const ci = G.moves.findIndex(m => m.color === col && (m.flags.includes("k") || m.flags.includes("q")));
  const kingMoved = G.moves.findIndex(m => m.color === col && m.piece === "k");
  const moveNo = ci >= 0 ? Math.floor(ci / 2) + 1 : null;
  res.push({ id: "rochade", label: "Früh rochieren", ok: ci >= 0 && moveNo <= 12, detail: ci >= 0 ? `Rochade im ${moveNo}. Zug` : kingMoved >= 0 ? "König ohne Rochade gezogen" : "Nicht rochiert" });
  // Königssicherheit im Mittelspiel: Bauern vor dem König
  let shield = 0, cnt = 0;
  for (let i = 0; i < G.fens.length; i++) {
    if (G.phase?.[i] !== "m") continue;
    const g = at(i), k = kingSq(g, col); if (!k) continue;
    const [f, r] = fr(k), d = col === "w" ? 1 : -1;
    let n = 0; for (const a of [-1, 0, 1]) for (const b of [1, 2]) { const s = sqAt(f + a, r + d * b); if (s && g[s]?.type === "p" && g[s].color === col) n++; }
    shield += n; cnt++;
  }
  if (cnt) res.push({ id: "koenig", label: "König sichern", ok: shield / cnt >= 2, detail: `Ø ${(shield / cnt).toFixed(1).replace(".", ",")} Bauern vor dem König im Mittelspiel` });
  // Türme auf offenen Linien
  let open = 0, rc = 0;
  for (let i = 0; i < G.fens.length; i++) {
    if (G.phase?.[i] === "e") continue;
    const g = at(i), rooks = Object.keys(g).filter(s => g[s].type === "r" && g[s].color === col);
    if (!rooks.length) continue;
    rc++;
    if (rooks.some(s => ![1, 2, 3, 4, 5, 6, 7, 8].some(r => g[s[0] + r]?.type === "p" && g[s[0] + r].color === col))) open++;
  }
  if (rc) res.push({ id: "tuerme", label: "Türme auf offene Linien", ok: open / rc >= .3, detail: `In ${Math.round(100 * open / rc)} % der Stellungen stand ein Turm auf einer (halb)offenen Linie` });
  // Bauernstruktur am Ende
  const gl = at(G.fens.length - 1), files = [0, 0, 0, 0, 0, 0, 0, 0];
  Object.keys(gl).forEach(s => { if (gl[s].type === "p" && gl[s].color === col) files[FILES.indexOf(s[0])]++; });
  const doubled = files.reduce((a, n) => a + Math.max(0, n - 1), 0), isolated = files.reduce((a, n, f) => a + (n && !files[f - 1] && !files[f + 1] ? n : 0), 0);
  res.push({ id: "bauern", label: "Bauern zusammenhalten", ok: doubled + isolated <= 2, detail: `${doubled} Doppelbauer, ${isolated} isolierte Bauern am Ende` });
  return res;
}

/* ---------- Bedenkzeit ---------- */
/** Sekunden je Zug und Restzeit nach dem Zug; null ohne Uhrzeiten */
export function times(G) {
  if (!G.clocks.length || !G.tc) return null;
  const spent = [], left = [];
  for (let i = 0; i < G.moves.length; i++) {
    const prev = i >= 2 ? G.clocks[i - 2] : G.tc.base;
    spent[i] = Math.max(0, Math.round((prev - G.clocks[i] + (i >= 2 ? G.tc.inc : 0)) * 10) / 10);
    left[i] = G.clocks[i];
  }
  return { spent, left };
}
export const clockTxt = s => s == null ? "" : s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}${s < 20 ? "," + Math.floor((s % 1) * 10) : ""}`;
