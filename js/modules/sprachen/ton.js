// Abspielen der Sprachaufnahmen (neuronale Stimmen, erzeugt von .github/workflows/sprachen-audio.yml).
// Reihenfolge: jsDelivr-CDN → GitHub raw → Sprachausgabe des Geräts (nur als Notlösung).
import { fileFor, narratorFor, clean } from "./audio-keys.js";

const REPO = "antoan-real/rechnungen", BRANCH = "audio-data";
const BASES = [`https://cdn.jsdelivr.net/gh/${REPO}@${BRANCH}/`, `https://raw.githubusercontent.com/${REPO}/${BRANCH}/`];
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

let el = null, token = 0, lang = "bg";
const state = { ok: 0, failed: 0, fallback: 0 };
const listeners = new Set();
const emit = () => listeners.forEach(fn => fn({ ...state }));
export const onStatus = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const status = () => ({ ...state });

function audio() {
  if (!el) { el = new Audio(); el.preload = "auto"; }
  return el;
}
/** Im Klick aufrufen (z. B. „Lektion starten“): erlaubt iOS/Safari, danach ohne weiteren Klick abzuspielen */
export function unlock() { const a = audio(); a.src = SILENT; a.play().catch(() => {}); }

const urlsFor = (text, voice) => BASES.map(b => `${b}${lang}/${fileFor(text, voice)}`);

function playUrl(url, rate, my) {
  return new Promise((res, rej) => {
    const a = audio();
    const done = ok => { a.onended = a.onerror = null; clearTimeout(t); ok ? res() : rej(); };
    a.onended = () => done(true);
    a.onerror = () => done(false);
    const t = setTimeout(() => done(false), 8000);
    a.src = url;
    a.playbackRate = rate; a.defaultPlaybackRate = rate;
    if ("preservesPitch" in a) a.preservesPitch = true;
    a.play().then(() => { if (my !== token) done(true); }).catch(e => { if (e?.name === "NotAllowedError") { done(true); } else done(false); });
  });
}

/* ---------- Notlösung: Sprachausgabe des Geräts ---------- */
const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
function speakDevice(text, slow) {
  if (!synth) return Promise.resolve();
  const v = synth.getVoices().find(x => (x.lang || "").toLowerCase().startsWith("bg"));
  if (!v) return Promise.resolve();
  synth.cancel();
  return new Promise(res => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "bg-BG"; u.voice = v; u.rate = slow ? 0.6 : 0.9;
    u.onend = u.onerror = () => res();
    synth.speak(u);
    setTimeout(res, 1500 + text.length * 150);
  });
}

/** Text abspielen. voice: "w" | "m" (ohne Angabe: fester Sprecher je Text). slow: langsamer (0,7×). */
export async function say(text, { voice, slow = false } = {}) {
  const t = clean(text);
  if (!t) return;
  const my = ++token;
  synth?.cancel();
  const v = voice || narratorFor(t);
  for (const url of urlsFor(t, v)) {
    try { await playUrl(url, slow ? 0.7 : 1, my); state.ok++; emit(); return; }
    catch (e) { if (my !== token) return; }
  }
  state.failed++; state.fallback++; emit();
  await speakDevice(t, slow);
}
export function stop() { token++; if (el) { el.pause(); } synth?.cancel(); }

/** Aufnahmen vorab laden, damit sie ohne Verzögerung starten */
const warmed = new Set();
export function preload(list) {
  for (const { text, voice } of list.slice(0, 40)) {
    const t = clean(text); if (!t) continue;
    const url = urlsFor(t, voice || narratorFor(t))[0];
    if (warmed.has(url)) continue;
    warmed.add(url);
    fetch(url, { mode: "cors" }).catch(() => {});
  }
}
export const voiceOf = (text, voice) => voice || narratorFor(clean(text));

/* ---------- kurze Töne für richtig/falsch ---------- */
let ac = null;
export function tone(ok) {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const notes = ok ? [523, 784] : [311, 233];
    notes.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + i * 0.1;
      o.type = ok ? "triangle" : "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + 0.25);
    });
  } catch (e) { /* ohne Ton weiter */ }
}
