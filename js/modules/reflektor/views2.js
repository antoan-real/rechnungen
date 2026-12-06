// Lebensreflektor: Lebensrad (monatlich) und Leben in Wochen.
import { icon } from "../../core/icons.js";
import { $, $$, esc, toast } from "../../core/ui.js";
import { put, merge } from "../../core/data.js";
import { today, parseDay, daysBetween } from "../../core/dates.js";
import { lineChart, columnChart, seriesColor } from "../../core/chart.js";
import { areasOf, optionsOf, periodKey, gratitudeDone } from "../reflect-core.js";
import { lookbacks, randomMemory, fail, shortDay, monthName, autoGrow } from "./shared.js";

const fmt = (n, d = 1) => Number(n).toLocaleString("de-DE", { maximumFractionDigits: d });
const addMonths = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };

/* ---------- f) Lebensrad ---------- */
function radarSvg(areas, now, prev) {
  const S = 320, c = S / 2, R = 112, n = areas.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + Math.cos(a) * R * v / 10, c + Math.sin(a) * R * v / 10]; };
  const poly = sc => areas.map((a, i) => pt(i, sc[a.id] || 0).map(x => x.toFixed(1)).join(",")).join(" ");
  const rings = [2, 4, 6, 8, 10].map(v => `<polygon class="ring" points="${areas.map((_, i) => pt(i, v).join(",")).join(" ")}"/>`).join("");
  const axes = areas.map((_, i) => { const [x, y] = pt(i, 10); return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" class="ring"/>`; }).join("");
  const labels = areas.map((a, i) => {
    const [x, y] = pt(i, 12.2), anchor = Math.abs(x - c) < 8 ? "middle" : x > c ? "start" : "end";
    const words = a.name.split(" "), lines = words.length > 2 ? [words.slice(0, 2).join(" "), words.slice(2).join(" ")] : [a.name];
    return `<text x="${x}" y="${y + 4 - (lines.length - 1) * 6}" text-anchor="${anchor}">${lines.map((l, k) => `<tspan x="${x}" dy="${k ? 12 : 0}">${esc(l)}</tspan>`).join("")}</text>`;
  }).join("");
  return `<svg class="radar" viewBox="-110 -24 ${S + 220} ${S + 48}" role="img" aria-label="Lebensrad">${rings}${axes}
    ${prev ? `<polygon class="prev" points="${poly(prev)}"/>` : ""}
    ${now ? `<polygon class="now" points="${poly(now)}"/>${areas.map((a, i) => { const [x, y] = pt(i, now[a.id] || 0); return `<circle class="dot" cx="${x}" cy="${y}" r="4"/>`; }).join("")}` : ""}
    ${labels}</svg>`;
}

export function renderWheel(box, st, ctx, ui, nav) {
  const areas = areasOf(st.cfg), cur = periodKey("month", today());
  ui.month = ui.month || cur;
  const entry = st.wheel[ui.month];
  ui.draft = ui.draftFor === ui.month && ui.draft ? ui.draft : { ...(entry?.scores || {}) };
  ui.draftFor = ui.month;
  for (const a of areas) if (ui.draft[a.id] == null) ui.draft[a.id] = 5;
  const prevKey = Object.keys(st.wheel).filter(k => k < ui.month).sort().pop();
  const prev = prevKey ? st.wheel[prevKey].scores : null;
  const months = Object.keys(st.wheel).sort();
  box.innerHTML = `<div class="stack"><div class="rf-cols">
    <section class="card stack" style="align-items:center">
      <div class="row" style="justify-content:space-between;width:100%"><h2>${esc(monthName(ui.month))}</h2>
        <div class="row" style="gap:4px"><button type="button" class="btn icon small" id="lr-prev" aria-label="Vorheriger Monat">${icon("chevron-left")}</button><button type="button" class="btn icon small" id="lr-next" ${ui.month >= cur ? "disabled" : ""} aria-label="Nächster Monat">${icon("chevron-right")}</button></div></div>
      <div id="lr-radar" style="width:100%;max-width:420px">${radarSvg(areas, ui.draft, prev)}</div>
      <div class="legend-row"><span><i style="background:var(--rf-accent)"></i>${esc(monthName(ui.month))}${entry ? "" : " (Entwurf)"}</span>${prev ? `<span><i style="background:var(--muted)"></i>${esc(monthName(prevKey))}</span>` : ""}</div>
    </section>
    <section class="grp"><h2 class="sec-h">Wie zufrieden bist du gerade?</h2><div class="card stack">
      <div class="sliders" id="lr-sliders">${areas.map(a => `<label><span>${esc(a.name)}</span><b class="num" data-v="${esc(a.id)}">${ui.draft[a.id]}</b>
        <input type="range" min="1" max="10" step="1" value="${ui.draft[a.id]}" data-a="${esc(a.id)}" aria-label="${esc(a.name)}"></label>`).join("")}</div>
      <label class="field"><span>Gedanken dazu (optional)</span><textarea class="input" id="lr-note" rows="2">${esc(entry?.note || "")}</textarea></label>
      <div class="row"><button type="button" class="btn primary" id="lr-save">${entry ? "Änderungen speichern" : "Speichern"}</button>${entry ? `<span class="note">gespeichert</span>` : ""}</div>
    </div></section></div>
    <section class="grp"><h2 class="sec-h">Verlauf</h2><div class="card stack">${months.length >= 2 ? `<div id="lr-line"></div>` : `<p class="muted small" style="margin:0">Ab dem zweiten Monat siehst du hier, wie sich deine Bereiche entwickeln.</p>`}</div></section></div>`;
  autoGrow($("#lr-note", box));
  box.oninput = e => {
    const r = e.target.closest("[data-a]");
    if (r) { ui.draft[r.dataset.a] = +r.value; $(`[data-v="${CSS.escape(r.dataset.a)}"]`, box).textContent = r.value; $("#lr-radar", box).innerHTML = radarSvg(areas, ui.draft, prev); }
    if (e.target.tagName === "TEXTAREA") autoGrow(e.target);
  };
  $("#lr-prev", box).onclick = () => { ui.month = addMonths(ui.month, -1); nav.rerender(); };
  $("#lr-next", box).onclick = () => { ui.month = addMonths(ui.month, 1); nav.rerender(); };
  $("#lr-save", box).onclick = async () => {
    const scores = Object.fromEntries(areas.map(a => [a.id, ui.draft[a.id]]));
    await put("wheel", ui.month, { month: ui.month, scores, note: $("#lr-note", box).value.trim(), updatedAt: new Date().toISOString() }).catch(fail);
    toast("Lebensrad gespeichert.");
  };
  if (months.length >= 2) return lineChart($("#lr-line", box), {
    series: areas.map((a, i) => ({ name: a.name, color: seriesColor(i), points: months.filter(m => st.wheel[m].scores?.[a.id] != null).map(m => ({ date: m + "-01", y: st.wheel[m].scores[a.id] })) })),
    label: "Lebensrad-Verlauf", height: 240
  });
}

/* ---------- g) Leben in Wochen ---------- */
export function renderWeeks(box, st, ctx) {
  const birth = optionsOf(st.cfg).birthday;
  if (!birth) {
    box.innerHTML = `<section class="grp" style="max-width:520px"><h2 class="sec-h">Leben in Wochen</h2><div class="card stack">
      <p class="serif">Ein Kästchen für jede Woche eines 80-jährigen Lebens. Trag einmal dein Geburtsdatum ein.</p>
      <div class="row"><input class="input" type="date" id="lw-birth" style="max-width:200px" aria-label="Geburtsdatum"><button type="button" class="btn primary" id="lw-save">Speichern</button></div></div></section>`;
    $("#lw-save", box).onclick = () => { const v = $("#lw-birth", box).value; if (v) merge("settings", "reflect", { birthday: v }).catch(fail); };
    return;
  }
  const lived = Math.max(0, Math.floor(daysBetween(birth, today()) / 7)), TOTAL = 80 * 52;
  const years = Math.floor(lived / 52), weeks = lived % 52;
  box.innerHTML = `<section class="grp">
    <h2 class="sec-h">Leben in Wochen</h2><div class="card stack">
    <p class="serif" style="font-size:calc(18px * var(--fs))">Du bist ${years} Jahre und ${weeks} Woche${weeks === 1 ? "" : "n"} alt – Woche ${fmt(lived + 1, 0)} von ${fmt(TOTAL, 0)}. Jedes Kästchen ist eine Woche. Mach die nächste zu einer, an die du dich gern erinnerst.</p>
    <div class="legend-row"><span><i style="background:var(--muted)"></i>gelebt (${fmt(Math.min(100, lived / TOTAL * 100))} %)</span><span><i style="background:var(--rf-accent)"></i>diese Woche</span><span><i style="background:transparent;border:1px solid var(--line)"></i>noch vor dir</span></div>
    <div class="weeks-wrap"><canvas id="lw-canvas" role="img" aria-label="${fmt(lived, 0)} von ${fmt(TOTAL, 0)} Lebenswochen gelebt"></canvas></div>
    <p class="note">Geburtsdatum ändern: Einstellungen des Lebensreflektors.</p></div></section>`;
  const canvas = $("#lw-canvas", box), wrap = canvas.parentElement;
  const draw = () => {
    const cs = getComputedStyle(box), col = n => cs.getPropertyValue(n).trim();
    const labelW = 26, avail = Math.max(260, wrap.clientWidth) - labelW;
    const cell = Math.max(4, Math.min(12, Math.floor(avail / 52))), gap = cell >= 7 ? 2 : 1, size = cell - gap;
    const top = 6, w = labelW + 52 * cell, h = 80 * cell + top + 4, dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = w + "px"; canvas.style.height = h + "px";
    const g = canvas.getContext("2d"); g.scale(dpr, dpr);
    g.font = "10px " + (cs.getPropertyValue("--f-ui") || "sans-serif"); g.textAlign = "right"; g.textBaseline = "middle"; g.translate(0, top);
    for (let y = 0; y < 80; y++) {
      if (y % 10 === 0) { g.fillStyle = col("--muted"); g.fillText(String(y), labelW - 5, y * cell + size / 2); }
      for (let x = 0; x < 52; x++) {
        const i = y * 52 + x, px = labelW + x * cell, py = y * cell;
        if (i < lived) { g.fillStyle = col("--muted"); g.globalAlpha = 0.55; g.fillRect(px, py, size, size); g.globalAlpha = 1; }
        else if (i === lived) { g.fillStyle = col("--rf-accent"); g.fillRect(px - 0.5, py - 0.5, size + 1, size + 1); }
        else { g.strokeStyle = col("--line"); g.lineWidth = 1; g.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1); }
      }
    }
  };
  draw();
  const ro = new ResizeObserver(() => draw()); ro.observe(wrap);
  return () => ro.disconnect();
}
