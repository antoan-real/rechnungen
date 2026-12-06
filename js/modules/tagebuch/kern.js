// Tagebuch – Kern: Zeitstempel, Kurzfassung ohne KI (extraktiv: wichtigste Sätze und Stichworte aus dem Text selbst)
// und Diktat über die Spracherkennung des Browsers. Daten: users/{uid}/diary/{id}
//   { text, createdAt, updatedAt, summary: { sentences: [..], keywords: [..] } | null }
import { toast } from "../../core/ui.js";

const WD = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
export const stamp = iso => {
  const d = new Date(iso);
  return `${WD[d.getDay()]}, ${d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" })} · ${d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;
};

/* ---------- Kurzfassung ohne KI ---------- */
const STOP = new Set(("aber alle allem allen aller alles als also am an ander andere anderen auch auf aus bei beim bin bis bist da dabei dadurch dafür dagegen daher damit dann dar daran darauf daraus darum das dass dasselbe dazu dem den denn der des deshalb dessen dich die dies diese diesem diesen dieser dieses dir doch dort du durch ein eine einem einen einer eines einfach einmal er es etwas euch euer für gab ganz gar gegen gehabt gehen geht gemacht gerade gestern gewesen gibt ging habe haben hat hatte hätte heute hier hin hinter ich ihm ihn ihnen ihr ihre im immer in irgendwie ist ja je jede jedem jeden jeder jetzt kam kann kaum kein keine keinen konnte könnte machen macht mal man manchmal mehr mein meine meinem meinen meiner mich mir mit morgen muss musste nach nachdem natürlich nein nicht nichts noch nun nur ob oder ohne schon sehr sei sein seine sich sie sind so sogar soll sollte sondern sonst über um und uns unser unter viel viele vom von vor wann war waren warum was weil weiter welche wenn wer werde werden wie wieder will wir wird wirklich wo wollte würde zu zum zur zwar zwischen eigentlich halt eben echt total ganz okay dann mal irgendwas bisschen heute heut morgens abends tag tage danach davor dafür woche wochenende sachen sache leute mensch menschen zeit gefühl").split(" "));
const words = s => (s.match(/[\p{L}][\p{L}\p{M}'-]*/gu) || []);
/** Text in Sätze teilen; diktierte Texte ohne Satzzeichen in Stücke von etwa 18 Wörtern */
function sentencesOf(text) {
  let parts = text.replace(/\s+/g, " ").split(/(?<=[.!?…])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  if (parts.length < 2 && words(text).length > 40) {
    const w = text.trim().split(/\s+/); parts = [];
    for (let i = 0; i < w.length; i += 18) parts.push(w.slice(i, i + 18).join(" "));
  }
  return parts;
}
export function summarize(text) {
  const all = words(text);
  if (all.length < 45) return null;  // kurze Einträge brauchen keine Kurzfassung
  const freq = new Map(), cap = new Map();
  for (const s of sentencesOf(text)) words(s).forEach((w, i) => {
    const k = w.toLowerCase();
    if (k.length < 3 || STOP.has(k)) return;
    freq.set(k, (freq.get(k) || 0) + 1);
    if (i > 0 && w[0] !== w[0].toLowerCase()) cap.set(k, (cap.get(k) || 0) + 1);  // großgeschrieben mitten im Satz: Nomen und Namen zählen mehr
  });
  const weight = k => (freq.get(k) || 0) * (cap.get(k) ? 1.4 : 1);
  const sents = sentencesOf(text);
  const scored = sents.map((s, i) => {
    const ws = words(s).map(w => w.toLowerCase()).filter(k => freq.has(k));
    const len = words(s).length;
    const score = ws.reduce((a, k) => a + weight(k), 0) / Math.sqrt(Math.max(4, len)) * (len < 6 ? .5 : 1) + (i === sents.length - 1 ? .2 : 0);
    return { s, i, score };
  });
  const n = all.length > 150 ? 3 : 2;
  const pick = [...scored].sort((a, b) => b.score - a.score).slice(0, n).sort((a, b) => a.i - b.i).map(x => x.s.replace(/^[a-zäöü]/, c => c.toUpperCase()));
  const keywords = [...freq.keys()].filter(k => cap.get(k) || freq.get(k) >= 3).sort((a, b) => (!!cap.get(b) - !!cap.get(a)) || weight(b) - weight(a)).slice(0, 5)
    .map(k => { const orig = all.find(w => w.toLowerCase() === k); return cap.get(k) ? orig[0].toUpperCase() + orig.slice(1) : k; });
  return { sentences: pick, keywords };
}

/* ---------- Spracherkennung ---------- */
export const SR = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
/** Diktat in ein Textfeld: Endergebnisse werden angehängt (mit Satzanfang groß und Punkt), Zwischenstand live angezeigt */
export function dictation(ta, liveEl, onState) {
  let rec = null, on = false;
  const append = chunk => {
    let t = chunk.trim(); if (!t) return;
    t = t[0].toUpperCase() + t.slice(1);
    if (!/[.!?…]$/.test(t)) t += ".";
    const cur = ta.value.replace(/\s+$/, "");
    ta.value = cur ? `${cur}${/[.!?…]$/.test(cur) ? "" : "."} ${t}` : t;
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const start = () => {
    rec = new SR(); rec.lang = "de-DE"; rec.continuous = true; rec.interimResults = true;
    rec.onresult = e => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) append(r[0].transcript); else interim += r[0].transcript;
      }
      liveEl.textContent = interim;
    };
    rec.onerror = e => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { toast("Mikrofon nicht erlaubt. Bitte im Browser freigeben – oder das Mikrofon der Tastatur nutzen."); stop(); }
      else if (e.error === "network") { toast("Spracherkennung braucht gerade Internet."); stop(); }
    };
    rec.onend = () => { liveEl.textContent = ""; if (on) { try { rec.start(); } catch (e) { stop(); } } };  // nach Sprechpausen weiter zuhören
    try { rec.start(); } catch (e) { toast("Spracherkennung konnte nicht starten."); on = false; onState(false); }
  };
  const stop = () => { on = false; onState(false); try { rec?.stop(); } catch (e) {} liveEl.textContent = ""; };
  return {
    toggle() { if (on) stop(); else { on = true; onState(true); start(); } },
    stop
  };
}

