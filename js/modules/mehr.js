// „Mehr“ (Handy): alle Bereiche, die nicht in der Tab-Leiste stehen, als gruppierte Liste; dazu „Leiste anpassen“,
// Einstellungen und Abmelden.
import { esc } from "../core/ui.js";
import { icon, moduleIcon } from "../core/icons.js";
import { navLayout } from "../core/settings.js";
import { moduleById, BAR_MAX } from "./registry.js";

/** Auswahl, welche Bereiche unten in der Tab-Leiste stehen (höchstens BAR_MAX), Reihenfolge mit Pfeilen */
export function editBar(ctx) {
  let { order, bar } = navLayout(ctx.settings());
  bar = [...bar];
  ctx.openSheet((s, close) => {
    const draw = () => {
      const chosen = bar.map(id => moduleById(id)), rest = order.filter(id => !bar.includes(id)).map(id => moduleById(id));
      s.innerHTML = `<div class="sheet-head"><h3>Leiste unten</h3><button type="button" class="btn icon ghost" data-x aria-label="Schließen">${icon("x")}</button></div>
        <div class="bar-preview" aria-hidden="true">${chosen.map(m => `<span>${icon(m.icon, { size: 22 })}<small>${esc(m.title)}</small></span>`).join("")}<span>${icon("more", { size: 22 })}<small>Mehr</small></span></div>
        <h2 class="sec-h" style="padding-left:16px">In der Leiste (${bar.length} von ${BAR_MAX})</h2>
        <div class="list">${chosen.map((m, i) => `<div class="cell has-ico">${moduleIcon(m)}<span class="c-main">${esc(m.title)}</span>
          <button type="button" class="btn icon small ghost" data-up="${i}" ${i ? "" : "disabled"} aria-label="${esc(m.title)} nach links">${icon("arrow-up", { size: 18 })}</button>
          <button type="button" class="btn icon small ghost" data-rm="${m.id}" aria-label="${esc(m.title)} entfernen" style="color:var(--danger)">${icon("minus", { size: 18 })}</button></div>`).join("") || `<div class="cell muted">Noch nichts gewählt</div>`}</div>
        <h2 class="sec-h" style="padding-left:16px">Weitere Bereiche</h2>
        <div class="list">${rest.map(m => `<button type="button" class="cell has-ico" data-add="${m.id}" ${bar.length >= BAR_MAX ? 'aria-disabled="true"' : ""}>${moduleIcon(m)}<span class="c-main">${esc(m.title)}</span><span style="color:var(--ok)">${icon("plus", { size: 20 })}</span></button>`).join("")}</div>
        <p class="sec-f">Am Computer zeigt die Seitenleiste immer alle Bereiche.</p>`;
      s.querySelector("[data-x]").onclick = close;
      s.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { bar = bar.filter(id => id !== b.dataset.rm); save(); });
      s.querySelectorAll("[data-up]").forEach(b => b.onclick = () => { const i = +b.dataset.up; [bar[i - 1], bar[i]] = [bar[i], bar[i - 1]]; save(); });
      s.querySelectorAll("[data-add]").forEach(b => b.onclick = () => {
        if (bar.length >= BAR_MAX) { ctx.toast(`Unten ist Platz für ${BAR_MAX} Bereiche. Entferne zuerst einen.`); return; }
        bar.push(b.dataset.add); save();
      });
    };
    // Reihenfolge der Leiste = Reihenfolge der gewählten Bereiche in der Gesamtliste
    const save = () => {
      const others = order.filter(id => !bar.includes(id));
      order = [...bar, ...others];
      ctx.saveSettings({ nav: { order, bar } }).catch(() => ctx.toast("Speichern fehlgeschlagen", { error: true }));
      draw();
    };
    draw();
  }, { label: "Leiste unten anpassen" });
}

export function mount(el, ctx) {
  const draw = () => {
    const { more } = navLayout(ctx.settings());
    const row = (m, extra = "") => `<a class="cell has-ico" href="#${m.id}">${moduleIcon(m)}<span class="c-main">${esc(m.title)}</span>${extra}<span class="chev">${icon("chevron-right", { size: 18 })}</span></a>`;
    el.innerHTML = `<div class="page-head"><h1>Mehr</h1></div>
      ${more.length ? `<div class="list">${more.map(id => { const m = moduleById(id); return row(m, m.soon ? `<span class="c-val">bald</span>` : ""); }).join("")}</div>` : ""}
      <div class="sec-h" style="margin-top:28px"></div>
      <div class="list"><button type="button" class="cell has-ico" id="mh-bar"><span class="ico" style="background:var(--c-blue)">${icon("grip", { size: 18 })}</span><span class="c-main">Leiste unten anpassen</span><span class="chev">${icon("chevron-right", { size: 18 })}</span></button>
        ${row(moduleById("einstellungen"))}
        <button type="button" class="cell danger" id="mh-out"><span class="c-main">Abmelden</span></button></div>`;
    el.querySelector("#mh-out").onclick = () => ctx.confirmBox("Wirklich abmelden?", "Abmelden", ctx.logout);
    el.querySelector("#mh-bar").onclick = () => editBar(ctx);
  };
  draw();
  return ctx.onSettings(draw);
}
