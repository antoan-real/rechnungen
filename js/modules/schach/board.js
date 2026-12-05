// Schachbrett als SVG: Figuren ziehen (Maus/Finger) oder antippen, legale Felder als Punkte,
// Umwandlungsauswahl, letzter Zug, ein Pfeil (bester Zug), Bewertungs-Abzeichen am Zielfeld,
// kurze Zug-Animation und Töne. Die Stellung selbst verwaltet der Aufrufer (onMove → neue Stellung setzen).
import { PIECES } from "./pieces.js";

export const THEMES = {
  gruen: { label: "Grün", lt: "#EEEED2", dk: "#769656" },
  braun: { label: "Holz", lt: "#F0D9B5", dk: "#B58863" },
  blau: { label: "Blau", lt: "#DEE3E6", dk: "#8CA2AD" },
  grau: { label: "Grau", lt: "#E8E8E8", dk: "#A3A3A3" }
};
const FILES = "abcdefgh";

/* ---------- Töne (ohne Audiodateien) ---------- */
let actx = null;
export function playSound(kind) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    const f = { move: [520, 380], capture: [300, 160], check: [760, 600], end: [440, 660] }[kind] || [520, 380];
    o.type = kind === "end" ? "sine" : "triangle";
    o.frequency.setValueAtTime(f[0], t); o.frequency.exponentialRampToValueAtTime(f[1], t + .07);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(kind === "capture" ? .35 : .22, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + (kind === "end" ? .35 : .09));
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .4);
  } catch (e) {}
}
export const soundFor = mv => !mv ? "move" : mv.san?.includes("#") ? "end" : mv.san?.includes("+") ? "check" : mv.captured ? "capture" : "move";

export function createBoard(svg, { onMove } = {}) {
  const S = { fen: "8/8/8/8/8/8/8/8 w - - 0 1", flip: false, last: null, arrow: null, badge: null, theme: "gruen", interactive: true, sel: null, targets: [], promo: null };
  let drag = null;
  const xy = sq => { const f = FILES.indexOf(sq[0]), r = 8 - +sq[1]; return [(S.flip ? 7 - f : f) * 100, (S.flip ? 7 - r : r) * 100]; };
  const sqFrom = (x, y) => { let f = Math.floor(x / 100), r = Math.floor(y / 100); if (f < 0 || f > 7 || r < 0 || r > 7) return null; if (S.flip) { f = 7 - f; r = 7 - r; } return FILES[f] + (8 - r); };
  const pt = e => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 800, (e.clientY - b.top) / b.height * 800]; };
  const chess = () => new Chess(S.fen);

  function render(anim) {
    const th = THEMES[S.theme] || THEMES.gruen, c = chess(), b = c.board();
    let s = "";
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const sq = FILES[f] + (8 - r), [x, y] = xy(sq), light = (r + f) % 2 === 0;
      s += `<rect x="${x}" y="${y}" width="100" height="100" fill="${light ? th.lt : th.dk}"/>`;
      if (S.last && (sq === S.last.from || sq === S.last.to)) s += `<rect x="${x}" y="${y}" width="100" height="100" fill="#F6F669" opacity="${light ? .55 : .45}"/>`;
      if (S.sel === sq) s += `<rect x="${x}" y="${y}" width="100" height="100" fill="#F6F669" opacity=".7"/>`;
    }
    if (c.in_check()) { const k = Object.entries(gridOf(b)).find(([, p]) => p.type === "k" && p.color === c.turn()); if (k) { const [x, y] = xy(k[0]); s += `<circle cx="${x + 50}" cy="${y + 50}" r="48" fill="url(#chk)"/>`; } }
    for (let i = 0; i < 8; i++) {
      const fl = FILES[S.flip ? 7 - i : i], rk = S.flip ? i + 1 : 8 - i;
      // Beschriftung in der Gegenfarbe des Feldes (Feld unten in Spalte i bzw. links in Zeile i)
      const bottomLight = (7 + i) % 2 === 0, leftLight = i % 2 === 0;
      s += `<text x="${i * 100 + 94}" y="793" font-size="19" text-anchor="end" font-weight="700" fill="${bottomLight ? th.dk : th.lt}">${fl}</text><text x="5" y="${i * 100 + 22}" font-size="19" font-weight="700" fill="${leftLight ? th.dk : th.lt}">${rk}</text>`;
    }
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const p = b[r][f]; if (!p) continue;
      const sq = FILES[f] + (8 - r), [x, y] = xy(sq);
      s += `<image data-sq="${sq}" href="${PIECES[p.color + p.type]}" x="${x}" y="${y}" width="100" height="100"${drag?.moved && drag.from === sq ? ' opacity=".35"' : ""}/>`;
    }
    for (const t of S.targets) {
      const [x, y] = xy(t.to);
      s += t.capture ? `<circle cx="${x + 50}" cy="${y + 50}" r="44" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="9"/>` : `<circle cx="${x + 50}" cy="${y + 50}" r="15" fill="rgba(0,0,0,.2)"/>`;
    }
    if (S.arrow) {
      const [x1, y1] = xy(S.arrow.from), [x2, y2] = xy(S.arrow.to), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, col = S.arrow.color || "#96BE46";
      s += `<defs><marker id="ah-${svg.id}" viewBox="0 0 10 10" refX="4" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker></defs>
        <line x1="${x1 + 50 + dx / L * 18}" y1="${y1 + 50 + dy / L * 18}" x2="${x2 + 50 - dx / L * 30}" y2="${y2 + 50 - dy / L * 30}" stroke="${col}" stroke-width="20" stroke-linecap="round" opacity=".85" marker-end="url(#ah-${svg.id})" pointer-events="none"/>`;
    }
    if (S.badge) {
      const [x, y] = xy(S.badge.sq), bx = Math.min(x + 88, 778), by = Math.max(y + 12, 22);
      s += `<g pointer-events="none"><circle cx="${bx}" cy="${by}" r="21" fill="${S.badge.color}" stroke="#fff" stroke-width="3"/><text x="${bx}" y="${by + 1}" text-anchor="middle" dominant-baseline="middle" font-size="${S.badge.sym.length > 1 ? 17 : 21}" font-weight="800" fill="#fff">${S.badge.sym}</text></g>`;
    }
    if (drag?.moved) { const p = gridOf(b)[drag.from]; if (p) s += `<image id="drag-${svg.id}" href="${PIECES[p.color + p.type]}" x="${drag.x - 55}" y="${drag.y - 55}" width="110" height="110" pointer-events="none"/>`; }
    if (S.promo) {
      const [x] = xy(S.promo.to), down = (S.promo.color === "w") === !S.flip;
      s += `<rect width="800" height="800" fill="rgba(0,0,0,.45)" data-promo-cancel="1"/>`;
      ["q", "n", "r", "b"].forEach((p, k) => { const y = down ? k * 100 : 700 - k * 100; s += `<g data-promo="${p}" style="cursor:pointer"><rect x="${x}" y="${y}" width="100" height="100" rx="50" fill="#fff"/><image href="${PIECES[S.promo.color + p]}" x="${x + 5}" y="${y + 5}" width="90" height="90"/></g>`; });
    }
    svg.innerHTML = `<defs><radialGradient id="chk"><stop offset="0" stop-color="#ff2020" stop-opacity=".9"/><stop offset=".6" stop-color="#ff2020" stop-opacity=".35"/><stop offset="1" stop-color="#ff2020" stop-opacity="0"/></radialGradient></defs>` + s;
    if (anim && S.anim !== false) {
      const img = svg.querySelector(`image[data-sq="${anim.to}"]`);
      if (img) {
        const [x1, y1] = xy(anim.from), [x2, y2] = xy(anim.to);
        img.style.transform = `translate(${x1 - x2}px, ${y1 - y2}px)`;
        img.getBoundingClientRect();
        requestAnimationFrame(() => { img.style.transition = "transform .16s ease-out"; img.style.transform = "translate(0,0)"; });
      }
    }
  }
  const gridOf = b => { const g = {}; b.forEach((row, ri) => row.forEach((p, fi) => { if (p) g[FILES[fi] + (8 - ri)] = p; })); return g; };

  function select(sq) {
    const c = chess(), p = c.get(sq);
    if (!p || p.color !== c.turn()) { S.sel = null; S.targets = []; return false; }
    S.sel = sq;
    S.targets = c.moves({ square: sq, verbose: true }).map(m => ({ to: m.to, capture: !!m.captured, promo: !!m.promotion }));
    return true;
  }
  function tryMove(from, to) {
    const t = S.targets.find(x => x.to === to);
    if (!t) return false;
    if (t.promo) { S.promo = { from, to, color: chess().turn() }; S.targets = []; render(); return true; }
    S.sel = null; S.targets = [];
    onMove?.(from, to, undefined);
    return true;
  }

  svg.addEventListener("pointerdown", e => {
    if (!S.interactive) return;
    const [x, y] = pt(e);
    if (S.promo) {
      const g = e.target.closest("[data-promo]");
      const pr = S.promo; S.promo = null;
      if (g) { S.sel = null; onMove?.(pr.from, pr.to, g.dataset.promo); } else render();
      return;
    }
    const sq = sqFrom(x, y); if (!sq) return;
    if (S.sel && S.sel !== sq && tryMove(S.sel, sq)) return;
    if (select(sq)) {
      drag = { from: sq, x, y, x0: x, y0: y, moved: false, id: e.pointerId };
      try { svg.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    } else { S.sel = null; S.targets = []; }
    render();
  });
  svg.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    const [x, y] = pt(e);
    drag.x = x; drag.y = y;
    if (!drag.moved && Math.hypot(x - drag.x0, y - drag.y0) > 12) { drag.moved = true; render(); }
    const im = svg.querySelector(`#drag-${svg.id}`);
    if (im) { im.setAttribute("x", x - 55); im.setAttribute("y", y - 55); }
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (d.moved) {
      const to = sqFrom(d.x, d.y);
      if (to && to !== d.from && tryMove(d.from, to)) return;
      if (to !== d.from) { S.sel = null; S.targets = []; }
    }
    render();
  };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", e => { if (drag) { drag = null; render(); } });
  svg.style.touchAction = "none";

  return {
    /** Stellung und Markierungen setzen. anim: { from, to } für eine kurze Zug-Animation */
    set(o, anim) { Object.assign(S, o); S.sel = null; S.targets = []; S.promo = null; drag = null; render(anim); },
    get flip() { return S.flip; },
    render
  };
}
