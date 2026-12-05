// Sprachen: gemeinsame Logik für die App und scripts/send-reminders.js (ohne Browser-Abhängigkeiten).
// Daten: users/{uid}/settings/sprachen
//   { cfg: { placed, goal, translit, focus, slow, sounds, reminder: { enabled, time } },
//     bg: { xp, days: { "YYYY-MM-DD": xp }, done: { lessonKey: anzahl }, items: { itemId: { b, due, n, w } } } }
// items: Lernstand je Wort/Satz/Buchstabe nach dem Karteikasten-Prinzip (b = Fach 0–6, due = nächste Wiederholung).

export const DEFAULT_CFG = { placed: false, goal: 20, translit: true, focus: true, slow: false, sounds: true, reminder: { enabled: false, time: "19:00" } };
export const cfgOf = d => ({ ...DEFAULT_CFG, ...(d?.cfg || {}), reminder: { ...DEFAULT_CFG.reminder, ...(d?.cfg?.reminder || {}) } });
export const progOf = (d, lang) => ({ xp: 0, days: {}, done: {}, items: {}, ...(d?.[lang] || {}) });

// Abstände in Tagen je Fach (Fach 0 = heute noch einmal)
export const INTERVALS = [0, 1, 2, 4, 7, 14, 30];

const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const plusDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };

/** Serie: Tage in Folge mit mindestens einer Lektion; heute zählt mit, ein noch offener heutiger Tag bricht sie nicht */
export function streakOf(days, date) {
  let n = 0, d = days?.[date] ? date : plusDays(date, -1);
  while (days?.[d] > 0) { n++; d = plusDays(d, -1); }
  return n;
}

/** Lernstand eines Eintrags nach einer Antwort aktualisieren (erster Versuch zählt) */
export function grade(item, ok, date) {
  const it = { b: 0, n: 0, w: 0, ...(item || {}) };
  it.n++;
  if (ok) it.b = Math.min(INTERVALS.length - 1, it.b + 1);
  else { it.w++; it.b = Math.max(0, it.b - 2); }
  it.due = plusDays(date, INTERVALS[it.b]);
  return it;
}
export const isDue = (it, date) => it && it.n > 0 && (it.due || "") <= date;

/** Fällige Erinnerung „Tagesziel Sprachen“ */
export function dueLang(doc, date, hhmm, sent = {}, catchUp = Infinity) {
  const cfg = cfgOf(doc), r = cfg.reminder;
  const min = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  if (!r.enabled || !r.time || r.time > hhmm || min(hhmm) - min(r.time) > catchUp || sent["lang-goal"]) return [];
  const p = progOf(doc, "bg"), xp = p.days[date] || 0;
  if (xp >= cfg.goal) return [];
  const streak = streakOf(p.days, date);
  return [{
    key: "lang-goal", title: "Bulgarisch: Tagesziel",
    body: xp ? `Noch ${cfg.goal - xp} XP bis zu deinem Tagesziel.` : streak ? `Halte deine Serie von ${streak} ${streak === 1 ? "Tag" : "Tagen"}: eine kurze Lektion reicht.` : "Zeit für eine kurze Lektion. Drei Minuten reichen."
  }];
}
