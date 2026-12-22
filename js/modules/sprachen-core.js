// Sprachen: gemeinsame Logik für die App und scripts/send-reminders.js (ohne Browser-Abhängigkeiten).
// Daten: users/{uid}/settings/sprachen
//   { cfg: { placed, goal, translit, focus, slow, sounds, reminder: { enabled, time } },
//     bg: { xp, days: { "YYYY-MM-DD": xp }, done: { lessonKey: anzahl }, items: { itemId: { b, due, n, w } } } }
// items: Lernstand je Wort/Satz/Buchstabe nach dem Karteikasten-Prinzip (b = Fach 0–6, due = nächste Wiederholung).

export const DEFAULT_CFG = { placed: false, goal: 20, translit: true, focus: true, slow: false, sounds: true, reminder: { enabled: false, time: "19:00" },
  warn: { enabled: false, times: ["10:00", "14:00", "18:00", "21:30"] } };
const OLD_WARN = "20:00,22:00,23:30";  // frühere Standardzeiten (nur abends) → auf die neuen, über den Tag verteilten umstellen
export const AUTO_ON_LESSONS = 3;       // ab so vielen abgeschlossenen Lektionen schalten sich die Erinnerungen von selbst ein
/** Anzahl abgeschlossener Lektionen (Bulgarisch) */
export const lessonsDone = d => Object.keys(d?.bg?.done || {}).length;
/** Einstellungen mit Standardwerten. Erinnerungen: warn.choice ist die eigene Wahl (true/false); ohne eigene Wahl
 *  sind sie aus und gehen nach AUTO_ON_LESSONS Lektionen automatisch an. warn.enabled ist der wirksame Zustand. */
export const cfgOf = d => {
  const warn = { ...DEFAULT_CFG.warn, ...(d?.cfg?.warn || {}) };
  if ((warn.times || []).join(",") === OLD_WARN) warn.times = [...DEFAULT_CFG.warn.times];
  warn.enabled = typeof warn.choice === "boolean" ? warn.choice : lessonsDone(d) >= AUTO_ON_LESSONS;
  return { ...DEFAULT_CFG, ...(d?.cfg || {}), reminder: { ...DEFAULT_CFG.reminder, ...(d?.cfg?.reminder || {}) }, warn };
};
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

const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
/** Restzeit bis Mitternacht als Text, z. B. „2 Std. 15 Min.“ */
export function leftText(hhmm) {
  const left = 24 * 60 - toMin(hhmm), h = Math.floor(left / 60), m = left % 60;
  return h ? `${h} Std.${m ? ` ${m} Min.` : ""}` : `${m} Min.`;
}

/** Fällige Erinnerungen: über den Tag verteilt (cfg.warn.times), solange heute noch nicht gelernt wurde, abends mit
 *  Restzeit bis Mitternacht; dazu optional das Tagesziel. Pro Aufruf höchstens eine Nachricht: Verpasstes wird zusammengefasst.
 *  Rückgabe: [{ key, keys, tag, title, body }] – keys werden als verschickt markiert, gleiche tag ersetzt die alte Nachricht. */
export function dueLang(doc, date, hhmm, sent = {}, catchUp = Infinity) {
  const cfg = cfgOf(doc), p = progOf(doc, "bg"), xp = p.days[date] || 0, streak = streakOf(p.days, date), out = [];
  const r = cfg.reminder;
  const goalDue = r.enabled && r.time && r.time <= hhmm && toMin(hhmm) - toMin(r.time) <= catchUp && !sent["lang-goal"] && xp < cfg.goal;
  const due = cfg.warn.enabled && !xp ? [...cfg.warn.times].sort().filter(t => t && t <= hhmm && toMin(hhmm) - toMin(t) <= catchUp && !sent[`lang-warn-${t}`]) : [];
  if (due.length) {
    const left = 24 * 60 - toMin(hhmm), evening = toMin(hhmm) >= 19 * 60;
    const days = `${streak} ${streak === 1 ? "Tag" : "Tagen"}`;
    out.push({
      key: `lang-warn-${due[due.length - 1]}`, keys: [...due.map(t => `lang-warn-${t}`), ...(sent["lang-goal"] ? [] : ["lang-goal"])], tag: `lang-day-${date}`,
      title: streak && left <= 60 ? `Nur noch ${left} Minuten für deine Serie!` : streak && evening ? `Deine ${streak}-Tage-Serie ist in Gefahr` : "Zeit für Bulgarisch",
      body: streak && evening ? `Noch ${leftText(hhmm)} bis Mitternacht. Eine kurze Lektion rettet deine Serie.`
        : streak ? `Halte deine Serie von ${days}: eine kurze Lektion reicht.` : "Drei Minuten reichen für eine Lektion."
    });
  } else if (goalDue) {
    out.push({ key: "lang-goal", keys: ["lang-goal"], tag: `lang-day-${date}`, title: "Bulgarisch: Tagesziel",
      body: xp ? `Noch ${cfg.goal - xp} XP bis zu deinem Tagesziel.` : streak ? `Halte deine Serie von ${streak} ${streak === 1 ? "Tag" : "Tagen"}: eine kurze Lektion reicht.` : "Zeit für eine kurze Lektion. Drei Minuten reichen." });
  }
  return out;
}
