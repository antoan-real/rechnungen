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
  const all = state?.puzzles || [], open = all.filter(p => !p.solved), pool = open.length ? open : all;
  if (!pool.length) return { id: null, stored: false };
  return { id: pool[hashStr(date) % pool.length].id, stored: false };
}

/** Fällige Schach-Erinnerung (Puzzle des Tages) */
export function dueChess(cfgRaw, state, date, hhmm, sent = {}, catchUp = Infinity) {
  const r = cfgOf(cfgRaw).puzzleReminder;
  const min = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  if (!r.enabled || !r.time || r.time > hhmm || min(hhmm) - min(r.time) > catchUp || sent["schach-puzzle"]) return [];
  if (state?.puzzleDay?.date === date && state.puzzleDay.solved) return [];
  if (!(state?.puzzles || []).length) return [];
  const v = streakView(state?.streak, date);
  const tage = n => `${n} ${n === 1 ? "Tag" : "Tagen"}`;
  if (v.rescue) return [{ key: "schach-puzzle", title: "Schach: Serie retten", body: `Noch ${v.rescue.need - v.rescue.got} Puzzles, dann ist deine Serie von ${tage(v.rescue.prev)} zurück.` }];
  if (v.onIce) return [{ key: "schach-puzzle", title: "🧊 Deine Serie liegt auf Eis", body: v.stock ? `Serie von ${tage(v.cur)}: Heute rettet sie noch ein Eisblock – besser gleich lösen.` : `Serie von ${tage(v.cur)}: Heute das Puzzle lösen, sonst ist sie weg.` }];
  return [{ key: "schach-puzzle", title: "Schach: Puzzle des Tages", body: v.cur ? `Halte deine Serie von ${tage(v.cur)} am Leben.` : "Eine Stellung aus deinen eigenen Partien wartet. Findest du diesmal den besten Zug?" }];
}

/* ---------- Serie (Puzzle des Tages) ----------
   - Ein Tag zählt, wenn das Puzzle des Tages gelöst ist.
   - Ein verpasster Tag: Serie liegt „auf Eis“ (kostenlos). Zwei Tage in Folge verpasst: gebrochen –
     außer ein Eisblock rettet den zweiten (und jeden weiteren) Tag. Für je 7 Tage Serie gibt es einen Eisblock, höchstens 2.
   - Nachhol-Challenge: nach einem Bruch 48 Stunden (der Tag danach und der übernächste) Zeit, 10 Puzzles zu lösen;
     dann ist die alte Serie zurück (plus die Tage, die seitdem schon wieder gezählt haben).
   Gespeichert in settings/schachState.streak; settleStreak() rechnet die Tage seit dem letzten Stand nach. */
export const BLOCK_EVERY = 7, BLOCK_MAX = 2, RESCUE_NEED = 10;
const STREAK0 = { cur: 0, best: 0, stock: 0, toward: 0, miss: 0, checked: null, days: {}, frozen: {}, rescue: null, lastBreak: null };
export const addDays = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

function stepDay(s, d) {
  if (s.days[d]) {
    s.cur++; s.best = Math.max(s.best, s.cur); s.miss = 0;
    if (++s.toward >= BLOCK_EVERY) { s.toward = 0; s.stock = Math.min(BLOCK_MAX, s.stock + 1); }
    return;
  }
  if (!s.cur) { s.miss = 0; return; }
  s.miss++;
  if (s.miss === 1) { s.frozen[d] = "eis"; return; }
  if (s.stock > 0) { s.stock--; s.frozen[d] = "block"; return; }
  s.rescue = { prev: s.cur, from: d, lastDay: addDays(d, 2), got: 0, need: RESCUE_NEED };
  s.lastBreak = { date: d, len: s.cur };
  s.cur = 0; s.miss = 0; s.toward = 0;
}

/** Serie auf den Stand von `date` bringen (heute wird nur gezählt, wenn heute schon gelöst ist) */
export function settleStreak(raw, date) {
  const s = JSON.parse(JSON.stringify({ ...STREAK0, ...(raw || {}) }));
  s.days ||= {}; s.frozen ||= {};
  if (!s.checked) s.checked = addDays(Object.keys(s.days).sort()[0] || date, -1);
  const until = s.days[date] ? date : addDays(date, -1);
  for (let d = addDays(s.checked, 1); d <= until; d = addDays(d, 1)) stepDay(s, d);
  if (until > s.checked) s.checked = until;
  if (s.rescue && date > s.rescue.lastDay) s.rescue = null;
  return s;
}

/** Puzzle des Tages gelöst → Tag zählen */
export function streakSolvedDaily(raw, date) { const s = settleStreak(raw, date); s.days[date] = 1; return settleStreak(s, date); }

/** Irgendein Puzzle gelöst → zählt für die Nachhol-Challenge. Gibt { s, restored } zurück */
export function streakSolvedAny(raw, date) {
  const s = settleStreak(raw, date);
  if (!s.rescue) return { s, restored: false };
  s.rescue.got++;
  if (s.rescue.got < s.rescue.need) return { s, restored: false };
  s.cur = s.rescue.prev + s.cur; s.best = Math.max(s.best, s.cur); s.miss = 0; s.rescue = null; s.lastBreak = null;
  return { s, restored: true };
}

/** Anzeige: { cur, best, stock, toward, today, onIce, atRisk, rescue, week: [{ date, state }] } */
export function streakView(raw, date) {
  const s = settleStreak(raw, date), today = !!s.days[date];
  const onIce = !today && s.cur > 0 && s.miss >= 1;
  const dow = (new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7, mon = addDays(date, -dow);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(mon, i);
    return { date: d, state: d > date ? "future" : s.days[d] ? "done" : s.frozen[d] ? s.frozen[d] : d === date ? "open" : "miss" };
  });
  return { cur: s.cur, best: s.best, stock: s.stock, toward: s.toward, today, onIce, atRisk: onIce && !s.stock, rescue: s.rescue, lastBreak: s.lastBreak, week, s };
}
