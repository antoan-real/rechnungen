// Abspielen der Sprachaufnahmen (neuronale Stimmen, erzeugt von .github/workflows/sprachen-audio.yml).
// Aufnahmen werden einmal geladen und dekodiert (Web Audio) und starten danach ohne Verzögerung.
// Quellen: jsDelivr-CDN → GitHub raw → Sprachausgabe des Geräts (nur als Notlösung).
import { fileFor, narratorFor, clean } from "./audio-keys.js";

const REPO = "antoan-real/rechnungen", BRANCH = "audio-data";
const BASES = [`https://cdn.jsdelivr.net/gh/${REPO}@${BRANCH}/`, `https://raw.githubusercontent.com/${REPO}/${BRANCH}/`];
let lang = "bg", ctx = null, current = null, el = null, token = 0, goodBase = 0;
const state = { ok: 0, failed: 0, fallback: 0 };
export const status = () => ({ ...state });

function audioCtx() {
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); }
  return ctx;
}
function element() { if (!el) { el = new Audio(); el.preload = "auto"; } return el; }

/** Im Klick aufrufen (z. B. „Lektion starten“): schaltet den Ton frei, damit iPhone/Safari später ohne Klick abspielen */
export function unlock() {
  const c = audioCtx();
  if (c) {
    c.resume?.();
    try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) {}
  }
  const a = element();
  a.muted = true; a.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
  a.play().catch(() => {}).finally(() => { a.muted = false; });
}

/* ---------- Laden: Bytes und dekodierte Puffer je Datei ---------- */
const cache = new Map(); // key → Promise<{ bytes: ArrayBuffer, buffer: AudioBuffer|null }>
async function fetchBytes(file) {
  const order = [goodBase, ...BASES.keys()].filter((v, i, a) => a.indexOf(v) === i);
  for (const i of order) {
    try {
      const r = await fetch(`${BASES[i]}${lang}/${file}`);
      if (r.ok) { goodBase = i; return await r.arrayBuffer(); }
    } catch (e) { /* nächste Quelle */ }
  }
  throw new Error("Aufnahme nicht erreichbar");
}
function load(text, voice) {
  const file = fileFor(text, voice);
  if (!cache.has(file)) {
    const p = fetchBytes(file).then(async bytes => {
      const c = audioCtx();
      let buffer = null;
      if (c) try { buffer = await new Promise((res, rej) => { const r = c.decodeAudioData(bytes.slice(0), res, rej); if (r?.then) r.then(res, rej); }); } catch (e) { buffer = null; }
      return { bytes, buffer, url: null };
    });
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return cache.get(file);
}

/** Aufnahmen vorab laden (z. B. alle einer Lektion), damit sie sofort starten */
export function preload(list) {
  const todo = list.filter(Boolean).map(x => ({ t: clean(x.text), v: x.voice })).filter(x => x.t);
  let i = 0;
  const next = () => { if (i >= todo.length) return; const { t, v } = todo[i++]; load(t, v || narratorFor(t)).catch(() => {}).finally(next); };
  for (let k = 0; k < 6; k++) next();
}

/* ---------- Abspielen ---------- */
function stopCurrent() { try { current?.stop(); } catch (e) {} current = null; if (el && !el.paused) el.pause(); }

function playBuffer(buffer, my) {
  const c = audioCtx();
  return new Promise(res => {
    if (my !== token) return res();
    const s = c.createBufferSource(); s.buffer = buffer; s.connect(c.destination);
    s.onended = () => res();
    current = s;
    if (c.state === "suspended") c.resume?.();
    s.start(0);
  });
}
function playSlow(rec, my) {
  // langsam über <audio>, damit die Tonhöhe gleich bleibt
  return new Promise(res => {
    if (my !== token) return res();
    rec.url ||= URL.createObjectURL(new Blob([rec.bytes], { type: "audio/mpeg" }));
    const a = element();
    a.onended = a.onerror = () => res();
    a.src = rec.url; a.playbackRate = 0.72; a.defaultPlaybackRate = 0.72;
    if ("preservesPitch" in a) a.preservesPitch = true;
    a.play().catch(() => res());
  });
}

const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
function speakDevice(text, slow) {
  const v = synth?.getVoices().find(x => (x.lang || "").toLowerCase().startsWith("bg"));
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

/** Text abspielen. voice: "w" | "m" (ohne Angabe: fester Sprecher je Text). slow: langsamer. */
export async function say(text, { voice, slow = false } = {}) {
  const t = clean(text);
  if (!t) return;
  const my = ++token;
  stopCurrent(); synth?.cancel();
  audioCtx()?.resume?.();
  try {
    const rec = await load(t, voice || narratorFor(t));
    if (my !== token) return;
    state.ok++;
    if (slow || !rec.buffer) await playSlow(rec, my);   // ohne Web Audio: <audio> in normaler Geschwindigkeit wäre auch ok
    else await playBuffer(rec.buffer, my);
  } catch (e) {
    if (my !== token) return;
    state.failed++; state.fallback++;
    await speakDevice(t, slow);
  }
}
export function stop() { token++; stopCurrent(); synth?.cancel(); }
export const voiceOf = (text, voice) => voice || narratorFor(clean(text));

/* ---------- kurze Töne für richtig/falsch ---------- */
export function tone(ok) {
  try {
    const c = audioCtx(); if (!c) return;
    const notes = ok ? [523, 784] : [311, 233];
    notes.forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + i * 0.1;
      o.type = ok ? "triangle" : "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + 0.25);
    });
  } catch (e) { /* ohne Ton weiter */ }
}
