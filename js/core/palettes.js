// Farbdesigns: nur Farben, Aufbau und Schrift bleiben gleich. Jedes Design hat eine helle und eine dunkle Variante.
// Hell/Dunkel/Automatisch wird wie bisher über data-theme gesteuert; das Design überschreibt nur die Farb-Variablen.
// Gespeichert in settings/app.palette (Standard: "ozean"); lokal gemerkt, damit beim Start nichts aufblitzt.

export const PALETTES = [
  { id: "ozean", name: "Ozean", desc: "Ruhiges Blau mit Türkis",
    light: { bg: "#EEF5FA", card: "#FFFFFF", text: "#0B2233", muted: "#5B7083", a: "#0A6FD6", b: "#14A3A0", on: "#FFFFFF" },
    dark: { bg: "#0B1620", card: "#13222F", text: "#E6F0F7", muted: "#8399AB", a: "#4CB3FF", b: "#2EC4B6", on: "#06121C" } },
  { id: "salbei", name: "Salbei", desc: "Gedecktes Grün, warm und natürlich",
    light: { bg: "#F1F4EE", card: "#FFFFFF", text: "#1F2A1F", muted: "#667064", a: "#4F7D4D", b: "#B8925A", on: "#FFFFFF" },
    dark: { bg: "#111611", card: "#1A211A", text: "#E7EDE5", muted: "#8D998A", a: "#8DBE8A", b: "#D9B57A", on: "#0E150E" } },
  { id: "sonnenuntergang", name: "Sonnenuntergang", desc: "Koralle und Orange",
    light: { bg: "#FFF5F0", card: "#FFFFFF", text: "#2A1712", muted: "#7A625A", a: "#E8553A", b: "#F59E0B", on: "#FFFFFF" },
    dark: { bg: "#18100D", card: "#251813", text: "#F7E9E3", muted: "#A68C82", a: "#FF8466", b: "#FBBF5A", on: "#1A0D08" } },
  { id: "lavendel", name: "Lavendel", desc: "Violett mit einem Hauch Rosa",
    light: { bg: "#F5F2FF", card: "#FFFFFF", text: "#1E1838", muted: "#6B6488", a: "#6D4AE8", b: "#E0569C", on: "#FFFFFF" },
    dark: { bg: "#110E1D", card: "#1B172D", text: "#ECE8FA", muted: "#948DB3", a: "#A48BFF", b: "#F48AC0", on: "#120B2B" } },
  { id: "smaragd", name: "Smaragd", desc: "Frisches Grün mit Himmelblau",
    light: { bg: "#EEF9F4", card: "#FFFFFF", text: "#0E2A20", muted: "#5A7568", a: "#0F9D6E", b: "#0E8FD0", on: "#FFFFFF" },
    dark: { bg: "#07130F", card: "#0F1F19", text: "#E2F4EC", muted: "#7F9C8F", a: "#34D399", b: "#4FC3F7", on: "#04140D" } },
  { id: "terrakotta", name: "Terrakotta", desc: "Sand, Ton und Erdtöne",
    light: { bg: "#F6F0E7", card: "#FFFCF7", text: "#2B2118", muted: "#7A6A5B", a: "#B8461A", b: "#8A6A1F", on: "#FFFFFF" },
    dark: { bg: "#16120E", card: "#221B15", text: "#F2E8DC", muted: "#A49482", a: "#E07A4F", b: "#D4B26A", on: "#1A0E07" } },
  { id: "mitternacht", name: "Mitternacht", desc: "Tiefes Navy mit Gold",
    light: { bg: "#F3F4F9", card: "#FFFFFF", text: "#141B34", muted: "#5E6584", a: "#1E3A8A", b: "#B8860B", on: "#FFFFFF" },
    dark: { bg: "#0A0F21", card: "#131A33", text: "#E8EBF7", muted: "#8A92B2", a: "#F2C14E", b: "#7AA2FF", on: "#1A1300" } },
  { id: "kirschbluete", name: "Kirschblüte", desc: "Pink und Beere",
    light: { bg: "#FFF1F5", card: "#FFFFFF", text: "#2E1220", muted: "#7F6070", a: "#D0186B", b: "#9B5DE5", on: "#FFFFFF" },
    dark: { bg: "#190D13", card: "#25141C", text: "#F8E6EE", muted: "#A9879A", a: "#FF5C9A", b: "#B98CF5", on: "#1F0611" } },
  { id: "graphit", name: "Graphit", desc: "Anthrazit mit Limette",
    light: { bg: "#F2F3F1", card: "#FFFFFF", text: "#17181A", muted: "#62666B", a: "#3F6E0C", b: "#1F2328", on: "#FFFFFF" },
    dark: { bg: "#101113", card: "#1B1C1F", text: "#ECEDEF", muted: "#8D9096", a: "#A3E635", b: "#E4E4E7", on: "#14200A" } },
  // Das ursprüngliche Schwarz-Weiß: keine Überschreibungen, es gelten die Werte aus app.css
  { id: "klassisch", name: "Klassisch", desc: "Schwarz und Weiß wie bisher",
    light: { bg: "#F2F2F7", card: "#FFFFFF", text: "#000000", muted: "#6C6C70", a: "#0066CC", b: "#34C759", on: "#FFFFFF" },
    dark: { bg: "#000000", card: "#1C1C1E", text: "#FFFFFF", muted: "#98989F", a: "#0A84FF", b: "#30D158", on: "#FFFFFF" }, plain: true }
];
export const DEFAULT_PALETTE = "ozean";
export const paletteById = id => PALETTES.find(p => p.id === id) || PALETTES.find(p => p.id === DEFAULT_PALETTE);

const vars = (c, dark) => `--bg:${c.bg};--surface:${c.card};--ink:${c.text};--muted:${c.muted};
  --surface-2:color-mix(in srgb,${c.muted} ${dark ? 24 : 13}%,transparent);--surface-3:color-mix(in srgb,${c.muted} ${dark ? 22 : 14}%,${c.card});
  --line:color-mix(in srgb,${c.muted} ${dark ? 34 : 30}%,${c.card});--border:color-mix(in srgb,${c.muted} ${dark ? 34 : 30}%,${c.card});
  --muted-2:color-mix(in srgb,${c.muted} 45%,${c.bg});
  --accent:${c.a};--accent-soft:color-mix(in srgb,${c.a} ${dark ? 20 : 12}%,transparent);
  --primary:${c.a};--primary-ink:${c.on};--sel:${c.a};--sel-ink:${c.on};--accent-2:${c.b};
  --seg-on:${dark ? `color-mix(in srgb,${c.muted} 40%,${c.card})` : c.card};
  --chart-on:${c.a};--chart-off:color-mix(in srgb,${c.muted} 30%,${c.card});
  --tabbar:color-mix(in srgb,${dark ? c.bg : c.card} 94%,transparent);--check:${c.b};`;

/** CSS, das die Farb-Variablen für Hell, Dunkel und Automatisch setzt */
export function paletteCss(id) {
  const p = paletteById(id);
  if (p.plain) return "";
  return `:root{${vars(p.light, false)}}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${vars(p.dark, true)}}}
:root[data-theme="dark"]{${vars(p.dark, true)}}`;
}

/** Design anwenden; merkt sich CSS und Hintergrundfarben lokal für den nächsten Start (siehe index.html) */
export function applyPalette(id) {
  const p = paletteById(id), css = paletteCss(p.id);
  let el = document.getElementById("palette-css");
  if (!el) { el = document.createElement("style"); el.id = "palette-css"; document.head.appendChild(el); }
  el.textContent = css;
  try { localStorage.setItem("db-palette-css", css); localStorage.setItem("db-palette-bg", JSON.stringify({ light: p.light.bg, dark: p.dark.bg })); } catch (e) {}
  return p;
}
