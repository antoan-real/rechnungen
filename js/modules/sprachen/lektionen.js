// Aus den Kursdaten Abschnitte, Einheiten, Lektionen und Übungen bauen.
// Übungstypen:
//   intro          neues Wort / neuer Buchstabe vorstellen
//   listenDe       Hören → deutsche Bedeutung wählen
//   listenBg       Hören → geschriebenes Wort wählen
//   readDe         Lesen → Bedeutung wählen
//   deBg           Deutsch → bulgarisches Wort wählen
//   match          Paare zuordnen
//   listenOrder    Hören → Satz aus Wortbausteinen legen (Diktat)
//   deOrder        Deutsch → Satz aus Wortbausteinen legen
//   listenMeaning  Hören → richtige Übersetzung des Satzes wählen
//   chat           Ergänze das Gespräch: passende Antwort wählen
//   letterPick / letterSound / firstLetter   Alphabet
//   story          Gespräch Zeile für Zeile anhören, zwischendurch „Was sagt … als Nächstes?“, danach Fragen (question)
import { isDue } from "../sprachen-core.js";
import { narratorFor, tokens as tok } from "./audio-keys.js";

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
export const tokens = tok;
export const norm = s => tokens(s).join(" ").toLowerCase();

// Farben der Einheiten (weiße Schrift gut lesbar)
export const UNIT_COLORS = ["#16A34A", "#2563EB", "#7C3AED", "#EA580C", "#DB2777", "#0D9488", "#DC2626", "#0284C7", "#9333EA", "#4F46E5"];

/* ---------- Kurs aufbereiten ---------- */
export function prepare(course, speakers) {
  const items = new Map();
  let unitNo = 0;
  const sections = course.sections.map((sec, si) => {
    const units = sec.units.map(u => {
      const unit = { ...u, section: sec.id, sectionIndex: si, no: ++unitNo, color: UNIT_COLORS[(unitNo - 1) % UNIT_COLORS.length], lessons: [] };
      const L = unit.lessons;
      if (u.groups) {
        const groups = u.groups.flatMap(g => g.length > 7 ? [g.slice(0, Math.ceil(g.length / 2)), g.slice(Math.ceil(g.length / 2))] : [g]);
        groups.forEach((g, gi) => {
          const ids = g.map(([Lt, tr, hint, word, de]) => {
            const id = `l:${Lt}`;
            items.set(id, { id, kind: "letter", unit: u.id, L: Lt, l: Lt.toLowerCase(), tr, hint, word, wordDe: de, voice: narratorFor(word) });
            return id;
          });
          L.push({ key: `${u.id}:${gi}`, unit: u.id, type: "letters", title: g.map(x => x[0]).join(" "), ids });
        });
        L.push({ key: `${u.id}:mix`, unit: u.id, type: "mix", title: "Alles zusammen", ids: [...items.values()].filter(x => x.unit === u.id).map(x => x.id) });
        return unit;
      }
      const wids = (u.words || []).map(([bg, de]) => { const id = `w:${u.id}:${bg}`; items.set(id, { id, kind: "word", unit: u.id, bg, de, voice: narratorFor(bg) }); return id; });
      const sids = (u.sentences || []).map(([bg, de, ...alt], i) => { const id = `s:${u.id}:${i}`; items.set(id, { id, kind: "sentence", unit: u.id, bg, de, alt, voice: narratorFor(bg) }); return id; });
      (u.dialogs || []).forEach((d, di) => d.lines.forEach(([who, bg, de], li) => {
        const id = `d:${u.id}:${di}:${li}`;
        items.set(id, { id, kind: "line", unit: u.id, bg, de, who, voice: speakers[who] || narratorFor(who), dialog: di, line: li });
      }));
      const chunk = (ids, size) => { const n = Math.max(1, Math.round(ids.length / size)); return Array.from({ length: n }, (_, i) => ids.slice(Math.round(i * ids.length / n), Math.round((i + 1) * ids.length / n))); };
      const wl = chunk(wids, 5).map((ids, i) => ({ key: `${u.id}:w${i}`, unit: u.id, type: "words", title: `Wörter ${i + 1}`, ids }));
      const sl = sids.length ? chunk(sids, 4).map((ids, i) => ({ key: `${u.id}:s${i}`, unit: u.id, type: "sentences", title: `Sätze ${i + 1}`, ids })) : [];
      const dl = (u.dialogs || []).map((d, i) => ({ key: `${u.id}:d${i}`, unit: u.id, type: "dialog", title: d.title, ids: d.lines.map((_, li) => `d:${u.id}:${i}:${li}`), dialog: d, dialogIndex: i }));
      // verzahnt: Wörter, Sätze, Gespräch, wieder Wörter … und am Ende alles gemischt
      const queues = [wl, sl, dl];
      while (queues.some(q => q.length)) for (const q of queues) if (q.length) L.push(q.shift());
      L.push({ key: `${u.id}:mix`, unit: u.id, type: "mix", title: "Alles zusammen", ids: [...wids, ...sids] });
      return unit;
    });
    return { ...sec, index: si, units };
  });
  const units = sections.flatMap(s => s.units);
  const lessons = units.flatMap(u => u.lessons);
  lessons.forEach((l, i) => { l.index = i; l.ids.forEach(id => { const it = items.get(id); if (it.order === undefined) it.order = i; }); });
  return { ...course, sections, units, lessons, items };
}

export const nextLesson = (C, prog) => C.lessons.find(l => !prog.done[l.key]) || null;
export const unitById = (C, id) => C.units.find(u => u.id === id);

/* ---------- Antwortmöglichkeiten ---------- */
const poolOf = (C, it) => [...C.items.values()].filter(x => x.kind === it.kind && x.id !== it.id);
function options(C, it, field, n = 4, clash) {
  const ok = x => x[field] !== it[field] && (!clash || x[clash] !== it[clash]);
  const pool = poolOf(C, it).filter(ok);
  const tiers = [pool.filter(x => x.order === it.order), pool.filter(x => x.order < it.order && x.unit === it.unit),
    pool.filter(x => x.unit === it.unit), pool.filter(x => x.order < it.order), pool];
  const picks = [];
  for (const x of tiers.flatMap(shuffle)) { if (picks.length >= n - 1) break; if (!picks.includes(x[field])) picks.push(x[field]); }
  return shuffle([it[field], ...picks]);
}
function tileSet(C, it) {
  const own = tokens(it.bg);
  const ownLow = new Set(own.map(t => t.toLowerCase()));
  const near = [...C.items.values()].filter(x => (x.kind === "word" || x.kind === "sentence") && x.unit === it.unit && x.id !== it.id).flatMap(x => tokens(x.bg));
  const extra = [...new Set(near.filter(t => !ownLow.has(t.toLowerCase())))];
  return shuffle([...own, ...sample(extra, Math.min(4, Math.max(2, 7 - own.length)))]);
}
const sentenceAnswers = it => [it.bg, ...(it.alt || [])].map(norm);

/** Passende Antwort im Gespräch wählen: vorige Zeile + richtige Fortsetzung + 2 andere Zeilen */
export function chatStep(C, line) {
  const prev = C.items.get(`d:${line.unit}:${line.dialog}:${line.line - 1}`);
  if (!prev) return null;
  const others = [...C.items.values()].filter(x => x.kind === "line" && x.bg !== line.bg && !(x.unit === line.unit && x.dialog === line.dialog));
  const near = shuffle(others.filter(x => x.unit === line.unit)), far = shuffle(others);
  const picks = [];
  for (const x of [...near, ...far]) { if (picks.length >= 2) break; if (!picks.includes(x.bg)) picks.push(x.bg); }
  return { type: "chat", item: line.id, prev: { who: prev.who, bg: prev.bg, de: prev.de, voice: prev.voice }, who: line.who, voice: line.voice, opts: shuffle([line.bg, ...picks]), answer: line.bg };
}

/** Eine Abfrage zu einem Eintrag. mode: "lesson" | "listen" (nur Hören) | "test" */
export function questionFor(C, it, cfg, mode = "lesson") {
  const listenOnly = mode === "listen";
  if (it.kind === "letter") {
    const t = sample(["letterPick", "letterSound", "firstLetter"], 1)[0];
    if (t === "letterPick") return { type: t, item: it.id, prompt: it.tr, hint: it.hint, opts: options(C, it, "L", 4, "tr"), answer: it.L };
    if (t === "letterSound") return { type: t, item: it.id, prompt: it.L + " " + it.l, opts: options(C, it, "tr"), answer: it.tr };
    return { type: t, item: it.id, say: it.word, voice: it.voice, opts: options(C, it, "L"), answer: it.L };
  }
  if (it.kind === "line") {
    const c = !listenOnly && it.line > 0 && Math.random() < .5 ? chatStep(C, it) : null;
    return c || { type: "listenMeaning", item: it.id, say: it.bg, voice: it.voice, who: it.who, opts: options(C, it, "de", 3), answer: it.de };
  }
  if (it.kind === "word") {
    const types = listenOnly ? ["listenDe", "listenBg"] : cfg.focus ? ["listenDe", "listenDe", "listenBg", "readDe", "deBg"] : ["listenDe", "listenBg", "readDe", "deBg", "deBg"];
    const t = sample(types, 1)[0];
    if (t === "listenDe") return { type: t, item: it.id, say: it.bg, voice: it.voice, opts: options(C, it, "de"), answer: it.de };
    if (t === "listenBg") return { type: t, item: it.id, say: it.bg, voice: it.voice, opts: options(C, it, "bg"), answer: it.bg };
    if (t === "readDe") return { type: t, item: it.id, prompt: it.bg, say: it.bg, voice: it.voice, opts: options(C, it, "de"), answer: it.de };
    return { type: t, item: it.id, prompt: it.de, opts: options(C, it, "bg"), answer: it.bg, speakOpts: true };
  }
  const types = listenOnly ? ["listenOrder", "listenMeaning"] : cfg.focus ? ["listenOrder", "listenOrder", "listenMeaning", "deOrder"] : ["listenOrder", "listenMeaning", "deOrder", "deOrder"];
  const t = sample(types, 1)[0];
  if (t === "listenMeaning") return { type: t, item: it.id, say: it.bg, voice: it.voice, opts: options(C, it, "de", 3), answer: it.de };
  return { type: t, item: it.id, say: t === "listenOrder" ? it.bg : null, voice: it.voice, prompt: t === "deOrder" ? it.de : null, tiles: tileSet(C, it), answers: sentenceAnswers(it), answer: it.bg };
}

const matchStep = its => ({ type: "match", letters: its[0].kind === "letter", pairs: its.map(x => x.kind === "letter" ? { id: x.id, bg: x.L, de: x.tr } : { id: x.id, bg: x.bg, de: x.de, voice: x.voice }) });
const unitLines = (C, unit) => [...C.items.values()].filter(x => x.kind === "line" && x.unit === unit && x.line > 0);

/** Übungsfolge einer Lektion */
export function buildLesson(C, lesson, cfg) {
  const its = lesson.ids.map(id => C.items.get(id));
  if (lesson.type === "dialog") {
    const d = lesson.dialog;
    // zwischendurch raten, was als Nächstes gesagt wird (ab Zeile 3 jede zweite)
    const steps = [{ type: "story", title: d.title, lines: its.map((x, i) => ({ who: x.who, bg: x.bg, de: x.de, voice: x.voice, id: x.id, chat: i >= 2 && i % 2 === 0 ? chatStep(C, x) : null })) }];
    d.questions.forEach((q, i) => steps.push({ type: "question", item: null, prompt: q.q, opts: shuffle(q.o), answer: q.o[q.a], qid: i }));
    for (const x of sample(its, 2)) steps.push({ type: "listenMeaning", item: x.id, say: x.bg, voice: x.voice, who: x.who, opts: options(C, x, "de", 3), answer: x.de });
    return steps;
  }
  if (lesson.type === "sentences") {
    const steps = [];
    for (const it of shuffle(its)) steps.push(questionFor(C, it, cfg));
    for (const it of sample(its, Math.min(its.length, 4))) steps.push(questionFor(C, it, cfg));
    for (const l of sample(unitLines(C, lesson.unit), 2)) { const c = chatStep(C, l); if (c) steps.push(c); }
    return shuffle(steps);
  }
  if (lesson.type === "mix") {
    const pool = shuffle(its);
    const steps = pool.slice(0, 10).map(it => questionFor(C, it, cfg));
    for (const l of sample(unitLines(C, lesson.unit), 2)) { const c = chatStep(C, l); if (c) steps.push(c); }
    const words = pool.filter(x => x.kind === "word" || x.kind === "letter");
    if (words.length >= 4) steps.push(matchStep(sample(words, 5)));
    return shuffle(steps);
  }
  // Wörter und Buchstaben: vorstellen, gleich abfragen, am Ende gemischt wiederholen
  const steps = [];
  its.forEach((it, i) => {
    steps.push({ type: "intro", item: it.id });
    if (i % 2 === 1 || i === its.length - 1) for (const x of its.slice(i % 2 === 1 ? i - 1 : i, i + 1)) steps.push(questionFor(C, x, cfg));
  });
  for (const it of shuffle(its)) steps.push(questionFor(C, it, cfg));
  if (its.length >= 3) steps.push(matchStep(sample(its, Math.min(5, its.length))));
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

/** Hörtraining: nur Übungen mit Audio, bevorzugt Sätze und Gesprächszeilen */
export function buildListening(C, prog, cfg, n = 12) {
  const seen = [...C.items.values()].filter(it => it.kind !== "letter" && prog.items[it.id]?.n > 0);
  const long = shuffle(seen.filter(it => it.kind === "sentence" || it.kind === "line")), words = shuffle(seen.filter(it => it.kind === "word"));
  const pick = [...long.slice(0, Math.ceil(n * .6)), ...words].slice(0, n);
  return shuffle(pick).map(it => questionFor(C, it, cfg, "listen"));
}
export const listenableCount = (C, prog) => [...C.items.values()].filter(it => it.kind !== "letter" && prog.items[it.id]?.n > 0).length;

/** Test über Einheiten (Einstufung, Überspringen): gemischte Fragen ohne Vorstellung */
export function buildTest(C, unitIds, cfg, n = 10) {
  const its = [...C.items.values()].filter(it => unitIds.includes(it.unit) && it.kind !== "line");
  const byUnit = unitIds.map(id => shuffle(its.filter(it => it.unit === id)));
  const pick = [];
  for (let r = 0; pick.length < n && r < 50; r++) for (const list of byUnit) { if (pick.length >= n) break; if (list[r]) pick.push(list[r]); }
  return shuffle(pick).map(it => ({ ...questionFor(C, it, { ...cfg, focus: true }, "test"), test: true }));
}
