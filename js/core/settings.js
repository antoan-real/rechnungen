// App-Einstellungen (Navigation, Dashboard, Design, Name) in users/{uid}/settings/app.
import { watchDoc, merge } from "./data.js";
import { MODULES, WIDGETS, DEFAULT_BAR, BAR_MAX } from "../modules/registry.js";
import { applyPalette, paletteById } from "./palettes.js";

let current = null;
const listeners = new Set();

export function startSettings() {
  return new Promise(resolve => {
    let first = true;
    const stop = watchDoc("settings", "app", data => {
      current = data || {};
      applyPalette(current.palette);
      applyTheme(current.theme);
      listeners.forEach(fn => fn(current));
      if (first) { first = false; resolve(stop); }
    });
  });
}
export const getSettings = () => current || {};
export function onSettings(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const saveSettings = patch => merge("settings", "app", patch);

/** Hintergrundfarbe der Statusleiste: kommt aus dem gewählten Farbdesign */
const themeBg = () => { const p = paletteById(current?.palette); return { light: p.light.bg, dark: p.dark.bg }; };
const darkQuery = matchMedia("(prefers-color-scheme: dark)");
/** Tatsächlich sichtbares Design: "light" oder "dark" */
export const effectiveTheme = () => document.documentElement.dataset.theme || (darkQuery.matches ? "dark" : "light");
export function onSystemTheme(fn) { darkQuery.addEventListener("change", fn); return () => darkQuery.removeEventListener("change", fn); }

/** theme: "light" | "dark" | "" (Automatisch = wie das System). Merkt es sich lokal, damit beim Start nichts aufblitzt. */
export function applyTheme(theme) {
  const t = theme === "light" || theme === "dark" ? theme : "";
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  try { if (t) localStorage.setItem("db-theme", t); else localStorage.removeItem("db-theme"); } catch (e) {}
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
    const bg = themeBg(); m.content = t ? bg[t] : bg[m.media.includes("dark") ? "dark" : "light"];
  });
  document.dispatchEvent(new CustomEvent("db-theme"));
}

/** Reihenfolge aller Bereiche und welche davon in der Leiste stehen (neue Bereiche werden angehängt). */
export function navLayout(s = getSettings()) {
  const ids = MODULES.map(m => m.id);
  const order = (s.nav?.order || []).filter(id => ids.includes(id));
  // Neue Bereiche einfügen: Hauptbereiche (main) gleich hinter „Heute“, alle anderen ans Ende
  for (const m of MODULES) if (!order.includes(m.id)) { if (m.main) order.splice(Math.min(1, order.length), 0, m.id); else order.push(m.id); }
  const stored = s.nav?.bar || DEFAULT_BAR;
  const barSet = new Set(stored.filter(id => ids.includes(id)));
  // Wurde ein Bereich aus der Leiste entfernt (z. B. Schach), rückt der nächste Bereich nach
  if (stored.some(id => !ids.includes(id))) for (const id of order) { if (barSet.size >= BAR_MAX) break; barSet.add(id); }
  // Tab-Leiste: höchstens BAR_MAX Bereiche (in der gewählten Reihenfolge), alle übrigen unter „Mehr“
  const bar = order.filter(id => barSet.has(id)).slice(0, BAR_MAX);
  return { order, bar, more: order.filter(id => !bar.includes(id)) };
}

/** Kacheln in Reihenfolge mit Sichtbarkeit. Noch nicht gebaute Kacheln sind nie sichtbar. */
export function dashboardLayout(s = getSettings()) {
  const ids = WIDGETS.map(w => w.id);
  const saved = (s.dashboard?.order || []).filter(id => ids.includes(id));
  const order = [...saved, ...ids.filter(id => !saved.includes(id))];
  const hidden = new Set(s.dashboard?.hidden || []);
  return order.map(id => { const w = WIDGETS.find(x => x.id === id); return { ...w, visible: !w.soon && !hidden.has(id) }; });
}

/* ---------- Anzeigegröße (wie Strg + Mausrad) und Schriftgröße, gespeichert pro Gerät ---------- */
export const ZOOM = { min: 0.6, max: 1.5, step: 0.05 };
export const FONT = { min: 0.8, max: 1.4, step: 0.05 };
const readNum = (k, d) => { try { const n = parseFloat(localStorage.getItem(k)); return n > 0 ? n : d; } catch (e) { return d; } };
export const getView = () => ({ zoom: readNum("db-zoom", 1), font: readNum("db-fs", 1) });
export function applyView({ zoom, font } = getView()) {
  const r = document.documentElement;
  const z = Math.min(ZOOM.max, Math.max(ZOOM.min, Math.round(zoom * 100) / 100));
  const f = Math.min(FONT.max, Math.max(FONT.min, Math.round(font * 100) / 100));
  r.style.zoom = z === 1 ? "" : z;
  if (f === 1) r.style.removeProperty("--fs"); else r.style.setProperty("--fs", f);
  try {
    z === 1 ? localStorage.removeItem("db-zoom") : localStorage.setItem("db-zoom", z);
    f === 1 ? localStorage.removeItem("db-fs") : localStorage.setItem("db-fs", f);
  } catch (e) {}
  window.dispatchEvent(new Event("resize")); // Diagramme passen sich an
}
