// Eigene, einfache Figuren als SVG: Sprecher in Übungen und Gesprächen. Jede Person hat ein festes Aussehen.
const SKIN = ["#F2C7A5", "#E8B48F", "#D9A07A", "#C68863", "#F5D3B8"];
const SHIRTS = ["#F97316", "#2563EB", "#16A34A", "#DB2777", "#7C3AED", "#0D9488", "#DC2626", "#0284C7", "#9333EA", "#EA580C"];
const HAIRS = ["#3B2A20", "#111827", "#B45309", "#D4A017", "#5B3A29", "#7C2D12"];

// Aussehen: hair = short | long | bob | bun | curly, extras = glasses | mustache | beard
const CAST = {
  "Мила": { g: "w", hair: "long", hc: "#5B3A29", shirt: "#F97316", skin: 0 },
  "Боби": { g: "m", hair: "short", hc: "#111827", shirt: "#2563EB", skin: 1, glasses: true },
  "Тони": { g: "m", hair: "short", hc: "#3B2A20", shirt: "#16A34A", skin: 0 },
  "Ани": { g: "w", hair: "bob", hc: "#B45309", shirt: "#DB2777", skin: 4 },
  "Мария": { g: "w", hair: "long", hc: "#111827", shirt: "#7C3AED", skin: 1 },
  "Елена": { g: "w", hair: "long", hc: "#D4A017", shirt: "#0D9488", skin: 4 },
  "Мама": { g: "w", hair: "bob", hc: "#4B2E1E", shirt: "#DC2626", skin: 0 },
  "Баба": { g: "w", hair: "bun", hc: "#CBD5E1", shirt: "#9333EA", skin: 4, glasses: true },
  "Дядо": { g: "m", hair: "short", hc: "#CBD5E1", shirt: "#92400E", skin: 2, mustache: true },
  "Иван": { g: "m", hair: "short", hc: "#D4A017", shirt: "#0284C7", skin: 4 },
  "Георги": { g: "m", hair: "curly", hc: "#1F2937", shirt: "#EA580C", skin: 2, beard: true },
  "Татко": { g: "m", hair: "short", hc: "#374151", shirt: "#4F46E5", skin: 1, mustache: true }
};
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

export function look(name, gender = "w") {
  if (CAST[name]) return CAST[name];
  const h = hash(name || "?");
  return { g: gender, hair: gender === "m" ? (h % 3 ? "short" : "curly") : ["long", "bob", "bun"][h % 3], hc: HAIRS[h % HAIRS.length], shirt: SHIRTS[h % SHIRTS.length], skin: h % SKIN.length, glasses: h % 5 === 0, mustache: gender === "m" && h % 4 === 1 };
}
/** Erzähler für Wörter/Sätze je nach Stimme */
export const narrator = voice => voice === "m" ? "Боби" : "Мила";

export function figure(name, gender, size = 72) {
  const f = look(name, gender), skin = SKIN[f.skin] || SKIN[0], hc = f.hc;
  const back = { long: `<path d="M23 48 Q21 15 50 15 Q79 15 77 48 L79 80 Q66 76 63 62 L37 62 Q34 76 21 80 Z" fill="${hc}"/>`,
    bob: `<path d="M23 50 Q21 15 50 15 Q79 15 77 50 L77 63 Q70 66 66 58 L34 58 Q30 66 23 63 Z" fill="${hc}"/>`,
    bun: `<circle cx="50" cy="15" r="10" fill="${hc}"/>` }[f.hair] || "";
  const front = {
    short: `<path d="M25 44 Q24 16 50 16 Q76 16 75 44 Q70 30 52 29 Q34 29 25 44 Z" fill="${hc}"/>`,
    long: `<path d="M26 42 Q28 19 50 19 Q72 19 74 42 Q62 29 46 31 Q34 33 26 42 Z" fill="${hc}"/>`,
    bob: `<path d="M26 44 Q27 18 50 18 Q73 18 74 44 Q66 30 50 30 Q36 30 26 44 Z" fill="${hc}"/>`,
    bun: `<path d="M26 42 Q28 21 50 21 Q72 21 74 42 Q64 30 50 30 Q36 30 26 42 Z" fill="${hc}"/>`,
    curly: [[30, 30], [38, 23], [48, 20], [58, 21], [66, 26], [72, 34], [27, 39]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${hc}"/>`).join("")
  }[f.hair];
  const extras = (f.glasses ? `<g fill="none" stroke="#1F2937" stroke-width="2.2"><circle cx="41" cy="47" r="6.5"/><circle cx="59" cy="47" r="6.5"/><path d="M47.5 47 h5"/></g>` : "")
    + (f.mustache ? `<path d="M41 57 Q50 52 59 57 Q50 56 41 57 Z" fill="${hc}" stroke="${hc}" stroke-width="2" stroke-linejoin="round"/>` : "")
    + (f.beard ? `<path d="M28 50 Q30 72 50 74 Q70 72 72 50 Q66 64 50 64 Q34 64 28 50 Z" fill="${hc}"/>` : "");
  return `<svg class="sp-fig" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    ${back}
    <path d="M18 100 Q18 76 50 76 Q82 76 82 100 Z" fill="${f.shirt}"/>
    <rect x="44" y="64" width="12" height="14" rx="5" fill="${skin}"/>
    <circle cx="50" cy="46" r="24" fill="${skin}"/>
    ${front}
    <ellipse cx="41" cy="47" rx="2.6" ry="3.3" fill="#1F2937"/><ellipse cx="59" cy="47" rx="2.6" ry="3.3" fill="#1F2937"/>
    <circle cx="35" cy="55" r="3.6" fill="#F472B6" opacity=".35"/><circle cx="65" cy="55" r="3.6" fill="#F472B6" opacity=".35"/>
    <path d="M43 ${f.mustache ? 60 : 56} Q50 ${f.mustache ? 65 : 62} 57 ${f.mustache ? 60 : 56}" fill="none" stroke="#7F1D1D" stroke-width="2.4" stroke-linecap="round"/>
    ${extras}
  </svg>`;
}

/** Kleine Flagge Bulgariens */
export const flagBg = (w = 28) => `<svg width="${w}" height="${Math.round(w * .7)}" viewBox="0 0 30 21" aria-hidden="true" class="sp-flag"><rect width="30" height="7" fill="#fff"/><rect y="7" width="30" height="7" fill="#00966E"/><rect y="14" width="30" height="7" fill="#D62612"/></svg>`;
export const flagEn = (w = 28) => `<svg width="${w}" height="${Math.round(w * .7)}" viewBox="0 0 30 21" aria-hidden="true" class="sp-flag"><rect width="30" height="21" fill="#012169"/><path d="M0 0L30 21M30 0L0 21" stroke="#fff" stroke-width="4"/><path d="M0 0L30 21M30 0L0 21" stroke="#C8102E" stroke-width="1.6"/><path d="M15 0v21M0 10.5h30" stroke="#fff" stroke-width="6"/><path d="M15 0v21M0 10.5h30" stroke="#C8102E" stroke-width="3.4"/></svg>`;
