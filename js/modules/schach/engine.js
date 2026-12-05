// Stockfish 19 (Lite, ein Thread, WebAssembly) aus vendor/stockfish, je Engine ein Web Worker.
// - createPool(): mehrere Engines parallel für die Auswertung ganzer Partien
// - createLive(): eine Engine für die laufende Stellung (Top-Varianten, wird bei jedem Stellungswechsel neu gestartet)
// Bewertungen werden immer aus Sicht von Weiß zurückgegeben: { cp, mate } (mate > 0: Weiß setzt matt).
const SF_URL = new URL("../../../vendor/stockfish/stockfish-19-lite-single.js", import.meta.url).href;

export const MODES = {
  fast: { label: "Schnell", depth: 12, movetime: 2500 },
  deep: { label: "Gründlich", depth: 17, movetime: 8000 }
};

function parseInfo(line, stm) {
  if (!line.startsWith("info") || !line.includes(" pv ") || line.includes("bound")) return null;
  const d = line.match(/ depth (\d+)/), s = line.match(/ score (cp|mate) (-?\d+)/), m = line.match(/ multipv (\d+)/);
  if (!d || !s) return null;
  const v = +s[2] * stm;
  return { depth: +d[1], multipv: m ? +m[1] : 1, cp: s[1] === "cp" ? v : 0, mate: s[1] === "mate" ? v : null, pv: line.split(" pv ")[1].trim().split(" ") };
}

class Engine {
  constructor() {
    this.w = new Worker(SF_URL);
    this.lis = null; this.queue = Promise.resolve(); this.mpv = 1;
    this.w.onmessage = e => { if (typeof e.data === "string" && this.lis) this.lis(e.data); };
    this.ready = new Promise((res, rej) => {
      const to = setTimeout(() => rej(new Error("timeout")), 45000);
      this.lis = l => { if (l.startsWith("uciok")) this.w.postMessage("isready"); else if (l.startsWith("readyok")) { clearTimeout(to); this.lis = null; res(); } };
      this.w.onerror = e => { clearTimeout(to); rej(new Error(e.message || "load")); };
      this.w.postMessage("uci");
    });
  }
  /** Eine Suche; onInfo(lines) bei jedem neuen Zwischenstand. Ergebnis: { best, lines: [{ cp, mate, pv, depth }] } */
  run(fen, { depth = 12, movetime = 0, multipv = 1 } = {}, onInfo) {
    return new Promise(res => {
      const stm = fen.split(" ")[1] === "w" ? 1 : -1, lines = [];
      let depthSeen = 0;
      this.lis = l => {
        const i = parseInfo(l, stm);
        if (i) {
          if (i.multipv === 1 && i.depth > depthSeen) depthSeen = i.depth;
          lines[i.multipv - 1] = i;
          if (onInfo && i.multipv === Math.min(multipv, lines.filter(Boolean).length)) onInfo(lines.filter(Boolean));
        } else if (l.startsWith("bestmove")) {
          this.lis = null;
          const best = l.split(" ")[1];
          res({ best: best && best !== "(none)" ? best : null, lines: lines.filter(Boolean) });
        }
      };
      if (this.mpv !== multipv) { this.w.postMessage(`setoption name MultiPV value ${multipv}`); this.mpv = multipv; }
      this.w.postMessage("position fen " + fen);
      this.w.postMessage(`go depth ${depth}${movetime ? " movetime " + movetime : ""}`);
    });
  }
  search(fen, opts, onInfo) { const p = this.queue.then(() => this.run(fen, opts, onInfo)); this.queue = p.catch(() => {}); return p; }
  stop() { this.w.postMessage("stop"); }
  quit() { try { this.w.terminate(); } catch (e) {} }
}

/** Mehrere Engines (je Prozessorkern eine; Handy 2, PC bis 4) */
export function createPool() {
  const cores = navigator.hardwareConcurrency || 2, touch = matchMedia("(pointer: coarse)").matches;
  const n = Math.max(1, Math.min(touch ? 2 : 4, cores - 1));
  const engines = [];
  for (let i = 0; i < n; i++) { try { engines.push(new Engine()); } catch (e) { break; } }
  const ready = Promise.allSettled(engines.map(e => e.ready)).then(r => {
    const ok = engines.filter((e, i) => r[i].status === "fulfilled");
    engines.filter(e => !ok.includes(e)).forEach(e => e.quit());
    if (!ok.length) throw new Error("engine");
    return ok;
  });
  return { ready, size: n, stop() { engines.forEach(e => e.stop()); }, quit() { engines.forEach(e => e.quit()); } };
}

/** Engine für die angezeigte Stellung. analyse(fen, cb) bricht die vorige Suche ab. cb({ lines, depth, done }) */
export function createLive() {
  let eng = null, busy = false, want = null, alive = true;
  const start = () => { if (!eng) { eng = new Engine(); eng.ready.catch(() => {}); } return eng.ready; };
  async function loop() {
    if (busy) return;
    busy = true;
    try {
      await start();
      while (want && alive) {
        const job = want; want = null;
        const res = await eng.search(job.fen, { depth: job.depth, multipv: job.multipv }, lines => { if (!want) job.cb({ lines, depth: lines[0]?.depth || 0, done: false }); });
        if (!want && alive) job.cb({ lines: res.lines, best: res.best, depth: res.lines[0]?.depth || 0, done: true });
      }
    } catch (e) { want?.cb?.({ error: true }); }
    busy = false;
  }
  return {
    analyse(fen, cb, { depth = 20, multipv = 3 } = {}) { want = { fen, cb, depth, multipv }; if (busy && eng) eng.stop(); loop(); },
    stop() { want = null; if (eng) eng.stop(); },
    quit() { alive = false; want = null; eng?.quit(); }
  };
}
