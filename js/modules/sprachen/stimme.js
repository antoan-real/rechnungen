// Aussprache über die im Gerät eingebaute Sprachausgabe (Web Speech API): kostenlos, offline, ohne Server.
// Ohne bulgarische Stimme auf dem Gerät klingt die Ausgabe falsch oder bleibt stumm; dann zeigt die App eine Anleitung.
const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
let voice = null, listeners = new Set();

function pick() {
  if (!synth) return;
  const vs = synth.getVoices();
  const bg = vs.filter(v => (v.lang || "").toLowerCase().replace("_", "-").startsWith("bg"));
  // lokale Stimmen bevorzugen (funktionieren offline), dann die mit „Premium/Enhanced“ im Namen
  bg.sort((a, b) => (b.localService - a.localService) || (/premium|enhanced|natural/i.test(b.name) - /premium|enhanced|natural/i.test(a.name)));
  voice = bg[0] || null;
  listeners.forEach(fn => fn());
}
if (synth) { pick(); synth.addEventListener?.("voiceschanged", pick); }

export const supported = () => !!synth;
export const hasVoice = () => !!voice;
export const voiceName = () => voice ? `${voice.name}` : "";
export function onVoices(fn) { listeners.add(fn); return () => listeners.delete(fn); }
/** Stimmen neu suchen (manche Browser liefern sie erst nach einer Weile) */
export const refresh = () => pick();

/** Text sprechen. slow = langsam zum genauen Hinhören. Gibt ein Promise zurück, das am Ende auflöst. */
export function say(text, { slow = false } = {}) {
  if (!synth || !text) return Promise.resolve();
  if (!voice) pick();
  synth.cancel();
  return new Promise(res => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "bg-BG";
    if (voice) u.voice = voice;
    u.rate = slow ? 0.55 : 0.9;
    u.onend = u.onerror = () => res();
    synth.speak(u);
    // Sicherheitsnetz, falls ein Browser kein „end“ meldet
    setTimeout(res, 1500 + text.length * (slow ? 180 : 110));
  });
}
export const stop = () => synth?.cancel();

/* ---------- kurze Töne für richtig/falsch ---------- */
let ac = null;
export function tone(ok) {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const notes = ok ? [660, 880] : [330, 247];
    notes.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.11;
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.2);
    });
  } catch (e) { /* ohne Ton weiter */ }
}
