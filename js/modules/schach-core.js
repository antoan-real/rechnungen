// Schach: gemeinsame Logik für die App und scripts/send-reminders.js (ohne Browser-Abhängigkeiten).
// Daten: users/{uid}/settings/schach      { cc, li, mode, auto, board, sound, anim, puzzleReminder: { enabled, time } }
//        users/{uid}/settings/schachState { index: { [gameId]: Kurzinfo }, puzzles: [...], puzzleDay: { date, id, solved } }
//        users/{uid}/chessGames/{gameId}  { pgn, an, … } vollständige Analyse

export const DEFAULT_CFG = { cc: "", li: "", mode: "fast", auto: true, board: "gruen", sound: true, anim: true, live: true, puzzleReminder: { enabled: false, time: "18:00" } };
export const cfgOf = d => ({ ...DEFAULT_CFG, ...(d || {}), puzzleReminder: { ...DEFAULT_CFG.puzzleReminder, ...(d?.puzzleReminder || {}) } });

const hashStr = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h; };

/** Puzzle des Tages: bleibt den ganzen Tag gleich. Gibt { id, stored } zurück (stored = schon für heute gespeichert) */
export function dailyPuzzle(state, date) {
  if (state?.puzzleDay?.date === date && (state.puzzles || []).some(p => p.id === state.puzzleDay.id)) return { id: state.puzzleDay.id, stored: true };
  const open = (state?.puzzles || []).filter(p => !p.solved);
  if (!open.length) return { id: null, stored: false };
  return { id: open[hashStr(date) % open.length].id, stored: false };
}

/** Fällige Schach-Erinnerung (Puzzle des Tages) */
export function dueChess(cfgRaw, state, date, hhmm, sent = {}, catchUp = Infinity) {
  const r = cfgOf(cfgRaw).puzzleReminder;
  const min = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  if (!r.enabled || !r.time || r.time > hhmm || min(hhmm) - min(r.time) > catchUp || sent["schach-puzzle"]) return [];
  if (state?.puzzleDay?.date === date && state.puzzleDay.solved) return [];
  if (!(state?.puzzles || []).some(p => !p.solved)) return [];
  return [{ key: "schach-puzzle", title: "Schach: Puzzle des Tages", body: "Eine Stellung aus deinen eigenen Partien wartet. Findest du diesmal den besten Zug?" }];
}
