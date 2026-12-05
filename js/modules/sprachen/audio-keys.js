// Sprachaufnahmen: Dateinamen und Liste aller Texte, die vertont werden. Ohne Browser-Abhängigkeiten, damit
// scripts/sprachen-audio.mjs (GitHub Actions) und die App dieselben Namen berechnen.
// Aufnahmen liegen im Branch „audio-data“ unter <sprache>/<stimme>-<hash>.mp3 und werden über jsDelivr geladen.
export const VOICES = { w: "bg-BG-KalinaNeural", m: "bg-BG-BorislavNeural" };

export const clean = s => String(s || "").replace(/\s+/g, " ").trim();
// zwei FNV-1a-Durchläufe → 16 Hex-Zeichen
function fnv(s, seed) { let h = seed >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); }
export const hashText = s => fnv(s, 2166136261) + fnv(s, 0x9747b28c);
export const fileFor = (text, voice) => `${voice}-${hashText(clean(text))}.mp3`;
/** Sprecher für Wörter und Sätze ohne festen Sprecher: abwechselnd Frau/Mann, aber immer gleich je Text */
export const narratorFor = text => parseInt(hashText(clean(text)).slice(-1), 16) % 2 ? "m" : "w";
export const tokens = s => s.replace(/[.,!?;:„“"…–]/g, " ").split(/\s+/).filter(Boolean);

/** Alle zu vertonenden Texte eines Kurses: [{ text, voice, file }] ohne Doppelte */
export function audioJobs(course, speakers) {
  const out = new Map();
  const add = (text, voice) => { const t = clean(text); if (!t) return; const f = fileFor(t, voice); if (!out.has(f)) out.set(f, { text: t, voice, file: f }); };
  const addN = text => add(text, narratorFor(text));
  for (const sec of course.sections) for (const u of sec.units) {
    for (const g of u.groups || []) for (const l of g) addN(l[3]);
    for (const [bg] of u.words || []) { addN(bg); for (const t of tokens(bg)) addN(t); }
    for (const [bg, , ...alt] of u.sentences || []) { addN(bg); for (const t of tokens(bg)) addN(t); for (const a of alt) for (const t of tokens(a)) addN(t); }
    for (const d of u.dialogs || []) for (const [who, bg] of d.lines) { add(bg, speakers[who] || narratorFor(who)); for (const t of tokens(bg)) addN(t); }
  }
  return [...out.values()];
}
