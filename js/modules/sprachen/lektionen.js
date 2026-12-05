// Aus den Kursdaten Lektionen und Übungen bauen. Übungstypen:
//   intro         neues Wort / neuer Buchstabe vorstellen
//   listenDe      Hören → deutsche Bedeutung wählen
//   listenBg      Hören → geschriebenes Wort wählen
//   readDe        Lesen → Bedeutung wählen
//   deBg          Deutsch → bulgarisches Wort wählen
//   match         Paare zuordnen
//   listenOrder   Hören → Satz aus Wortbausteinen legen (Diktat)
//   deOrder       Deutsch → Satz aus Wortbausteinen legen
//   listenMeaning Hören → richtige Übersetzung des Satzes wählen
//   letterPick    Laut/Umschrift → Buchstabe wählen
//   letterSound   Buchstabe → Laut wählen
//   firstLetter   Wort hören → Anfangsbuchstabe wählen
//   story         Geschichte Zeile für Zeile anhören, danach Fragen (question)
import { isDue } from "../sprachen-core.js";

const TR = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht", ъ: "a", ь: "y", ю: "yu", я: "ya" };
/** Lateinische Umschrift (bulgarisches Standardsystem) */
export function translit(s) {
  let out = "";
  for (const ch of s) {
    const lo = ch.toLowerCase(), t = TR[lo];
    if (t === undefined) { out += ch; continue; }
    out += ch !== lo ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }
  return out;
}

export const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const sample = (a, n) => shuffle(a).slice(0, n);
export const tokens = s => s.replace(/[.,!?;:„“"…]/g, " ").split(/\s+/).filter(Boolean);
export const norm = s => tokens(s).join(" ").toLowerCase();

/* ---------- Kurs aufbereiten ---------- */
export function prepare(course) {
  const items = new Map();   // id → Eintrag
  const units = course.units.map(u => {
    const lessons = [];
    if (u.groups) {
      // lange Gruppen teilen, damit eine Lektion kurz bleibt (höchstens 7 Buchstaben)
      const groups = u.groups.flatMap(g => g.length > 7 ? [g.slice(0, Math.ceil(g.length / 2)), g.slice(Math.ceil(g.length / 2))] : [g]);
      groups.forEach((g, gi) => {
        const ids = g.map(([L, tr, hint, word, de]) => {
          const id = `l:${L}`;
          items.set(id, { id, kind: "letter", unit: u.id, L, l: L.toLowerCase(), tr, hint, word, wordDe: de });
          return id;
        });
        lessons.push({ key: `${u.id}:${gi}`, unit: u.id, type: "letters", title: g.map(x => x[0]).join(" "), ids });
      });
    } else {
      const wids = u.words.map(([bg, de]) => { const id = `w:${u.id}:${bg}`; items.set(id, { id, kind: "word", unit: u.id, bg, de }); return id; });
      // Wörter in Häppchen zu 4–6
      const n = Math.max(1, Math.round(wids.length / 5));
      for (let i = 0; i < n; i++) {
        const ids = wids.slice(Math.round(i * wids.length / n), Math.round((i + 1) * wids.length / n));
        lessons.push({ key: `${u.id}:${i}`, unit: u.id, type: "words", title: `Wörter ${i + 1}`, ids });
      }
      const sids = (u.sentences || []).map(([bg, de, ...alt], i) => { const id = `s:${u.id}:${i}`; items.set(id, { id, kind: "sentence", unit: u.id, bg, de, alt }); return id; });
      if (sids.length) lessons.push({ key: `${u.id}:saetze`, unit: u.id, type: "sentences", title: "Sätze", ids: sids });
      if (u.story) lessons.push({ key: `${u.id}:story`, unit: u.id, type: "story", title: "Geschichte", ids: [], story: u.story });
    }
    return { ...u, lessons };
  });
  const lessons = units.flatMap(u => u.lessons);
  // Reihenfolge merken: Antwortmöglichkeiten kommen bevorzugt aus der eigenen und früheren Lektionen
  lessons.forEach((l, i) => l.ids.forEach(id => { items.get(id).order = i; }));
  return { ...course, units, lessons, items };
}

/** Nächste empfohlene Lektion: die erste noch nicht abgeschlossene */
export const nextLesson = (C, prog) => C.lessons.find(l => !prog.done[l.key]) || null;
export const lessonIndex = (C, key) => C.lessons.findIndex(l => l.key === key);

/* ---------- Übungen ---------- */
const wordPool = (C, it) => [...C.items.values()].filter(x => x.kind === it.kind && x.id !== it.id);
function options(C, it, field, n = 4, clash) {
  // clash: Einträge auslassen, die im Abfragefeld gleich wären (z. B. А und Ъ haben beide die Umschrift „a“)
  const ok = x => x[field] !== it[field] && (!clash || x[clash] !== it[clash]);
  const pool = wordPool(C, it).filter(ok);
  const tiers = [pool.filter(x => x.order === it.order), pool.filter(x => x.order < it.order && x.unit === it.unit),
    pool.filter(x => x.order < it.order), pool.filter(x => x.unit === it.unit), pool];
  const picks = [];
  for (const x of tiers.flatMap(shuffle)) { if (picks.length >= n - 1) break; if (!picks.includes(x[field])) picks.push(x[field]); }
  return shuffle([it[field], ...picks]);
}
function tileSet(C, it) {
  const own = tokens(it.bg);
  const pool = [...C.items.values()].filter(x => (x.kind === "word" || x.kind === "sentence") && x.unit === it.unit && x.id !== it.id).flatMap(x => tokens(x.bg));
  const ownLow = new Set(own.map(t => t.toLowerCase()));
  const extra = [...new Set(pool.filter(t => !ownLow.has(t.toLowerCase())))];
  return shuffle([...own, ...sample(extra, Math.min(3, Math.max(2, 6 - own.length)))]);
}
const sentenceAnswers = it => [it.bg, ...(it.alt || [])].map(norm);

/** Eine Abfrage zu einem Eintrag. mode: "lesson" | "listen" (nur Hören) */
export function questionFor(C, it, cfg, mode = "lesson") {
  const listenOnly = mode === "listen";
  if (it.kind === "letter") {
    const t = sample(["letterPick", "letterSound", "firstLetter"], 1)[0];
    if (t === "letterPick") return { type: t, item: it.id, prompt: it.tr, hint: it.hint, opts: options(C, it, "L", 4, "tr"), answer: it.L };
    if (t === "letterSound") return { type: t, item: it.id, prompt: it.L + " " + it.l, opts: options(C, it, "tr"), answer: it.tr };
    return { type: t, item: it.id, say: it.word, opts: options(C, it, "L"), answer: it.L, extra: `${it.word} – ${it.wordDe}` };
  }
  if (it.kind === "word") {
    const types = listenOnly ? ["listenDe", "listenBg"] : cfg.focus ? ["listenDe", "listenDe", "listenBg", "readDe", "deBg"] : ["listenDe", "listenBg", "readDe", "deBg", "deBg"];
    const t = sample(types, 1)[0];
    if (t === "listenDe") return { type: t, item: it.id, say: it.bg, opts: options(C, it, "de"), answer: it.de };
    if (t === "listenBg") return { type: t, item: it.id, say: it.bg, opts: options(C, it, "bg"), answer: it.bg };
    if (t === "readDe") return { type: t, item: it.id, prompt: it.bg, say: it.bg, opts: options(C, it, "de"), answer: it.de };
    return { type: t, item: it.id, prompt: it.de, opts: options(C, it, "bg"), answer: it.bg, speakOpts: true };
  }
  // Satz
  const types = listenOnly ? ["listenOrder", "listenMeaning"] : cfg.focus ? ["listenOrder", "listenOrder", "listenMeaning", "deOrder"] : ["listenOrder", "listenMeaning", "deOrder", "deOrder"];
  const t = sample(types, 1)[0];
  if (t === "listenMeaning") return { type: t, item: it.id, say: it.bg, opts: options(C, it, "de", 3), answer: it.de };
  return { type: t, item: it.id, say: t === "listenOrder" ? it.bg : null, prompt: t === "deOrder" ? it.de : null, tiles: tileSet(C, it), answers: sentenceAnswers(it), answer: it.bg };
}

/** Übungsfolge einer Lektion */
export function buildLesson(C, lesson, cfg) {
  const its = lesson.ids.map(id => C.items.get(id));
  if (lesson.type === "story") {
    return [{ type: "story", story: lesson.story }, ...lesson.story.questions.map((q, i) => ({ type: "question", item: null, prompt: q.q, opts: q.o, answer: q.o[q.a], qid: i }))];
  }
  if (lesson.type === "sentences") {
    const steps = [];
    for (const it of shuffle(its)) steps.push(questionFor(C, it, cfg));
    for (const it of sample(its, Math.min(its.length, 5))) steps.push(questionFor(C, it, cfg));
    return steps;
  }
  // Wörter und Buchstaben: vorstellen, gleich abfragen, am Ende gemischt wiederholen
  const steps = [];
  its.forEach((it, i) => {
    steps.push({ type: "intro", item: it.id });
    if (i % 2 === 1 || i === its.length - 1) for (const x of its.slice(i % 2 === 1 ? i - 1 : i, i + 1)) steps.push(questionFor(C, x, cfg));
  });
  for (const it of shuffle(its)) steps.push(questionFor(C, it, cfg));
  if (lesson.type === "words" && its.length >= 3) steps.push({ type: "match", pairs: sample(its, Math.min(5, its.length)).map(x => ({ id: x.id, bg: x.bg, de: x.de })) });
  if (lesson.type === "letters") steps.push({ type: "match", letters: true, pairs: sample(its, Math.min(5, its.length)).map(x => ({ id: x.id, bg: x.L, de: x.tr })) });
  return steps;
}

/** Wiederholung: fällige und schwache Einträge */
export function buildReview(C, prog, cfg, date, n = 12) {
  const seen = [...C.items.values()].filter(it => prog.items[it.id]?.n > 0);
  const due = seen.filter(it => isDue(prog.items[it.id], date)).sort((a, b) => (prog.items[a.id].b - prog.items[b.id].b) || ((prog.items[a.id].due || "").localeCompare(prog.items[b.id].due || "")));
  const rest = shuffle(seen.filter(it => !due.includes(it))).sort((a, b) => prog.items[a.id].b - prog.items[b.id].b);
  return [...due, ...rest].slice(0, n).map(it => questionFor(C, it, cfg));
}
export const dueCount = (C, prog, date) => [...C.items.values()].filter(it => isDue(prog.items[it.id], date)).length;

/** Hörtraining: nur Übungen mit Audio, bevorzugt Sätze */
export function buildListening(C, prog, cfg, n = 12) {
  const seen = [...C.items.values()].filter(it => it.kind !== "letter" && prog.items[it.id]?.n > 0);
  const sent = shuffle(seen.filter(it => it.kind === "sentence")), words = shuffle(seen.filter(it => it.kind === "word"));
  const pick = [...sent.slice(0, Math.ceil(n * .6)), ...words].slice(0, n);
  return shuffle(pick).map(it => questionFor(C, it, cfg, "listen"));
}
export const listenableCount = (C, prog) => [...C.items.values()].filter(it => it.kind !== "letter" && prog.items[it.id]?.n > 0).length;
