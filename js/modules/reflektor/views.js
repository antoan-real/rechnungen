// Lebensreflektor: Perspektiv-Karten und Rauszoomen.
import { icon } from "../../core/icons.js";
import { $, $$, esc, openSheet, toast } from "../../core/ui.js";
import { put, merge, remove, newId } from "../../core/data.js";
import { today, addDays, isoWeek, shortDate } from "../../core/dates.js";
import { matchCard, REFRAME_QUESTIONS, ENTRY_TYPES, terms, questionsFor, periodKey, reflectionId } from "../reflect-core.js";
import { cardHtml, autoGrow, fail, shortDay } from "./shared.js";

/* ---------- a) Perspektiv-Karten ---------- */
export function renderCards(box, st, ctx, ui) {
  ui.filter = ui.filter || "alle";
  const cats = [...new Set(st.cards.map(c => c.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de"));
  const q = (ui.q || "").toLowerCase();
  const list = st.cards.filter(c => (ui.filter === "alle" || (ui.filter === "fav" ? c.favorite : c.category === ui.filter))
    && (!q || (c.title + " " + c.text + " " + (c.notes || []).map(n => n.text).join(" ")).toLowerCase().includes(q)));
  box.innerHTML = `<div class="stack">
    <div class="row"><input class="input" type="search" id="ck-q" placeholder="In Karten und Notizen suchen …" value="${esc(ui.q || "")}" style="flex:1 1 220px;width:auto" aria-label="Karten durchsuchen">
      <button type="button" class="btn primary" id="ck-new">+ Karte</button></div>
    <div class="chips" id="ck-filter">${[["alle", `Alle (${st.cards.length})`], ["fav", `Favoriten (${st.cards.filter(c => c.favorite).length})`], ...cats.map(c => [c, c])].map(([v, l]) => `<button type="button" class="chip" data-f="${esc(v)}" aria-pressed="${ui.filter === v}">${esc(l)}</button>`).join("")}</div>
    <div class="cardlist">${list.map(c => cardHtml(c, { compact: true, button: true, actions: `${c.favorite ? `<span class="fav-mark">${icon("heart", { size: 14, fill: true })} Favorit</span>` : ""}${c.notes?.length ? `<span class="small muted">${c.notes.length} Notiz${c.notes.length === 1 ? "" : "en"}</span>` : ""}` })).join("")
      || `<div class="card empty">${st.cards.length ? "Keine Karte passt zur Auswahl." : "Noch keine Karten."}</div>`}</div></div>`;
  $("#ck-q", box).oninput = e => { ui.q = e.target.value; const p = e.target.selectionStart; renderCards(box, st, ctx, ui); const n = $("#ck-q", box); n.focus(); n.setSelectionRange(p, p); };
  $("#ck-filter", box).onclick = e => { const b = e.target.closest("[data-f]"); if (b) { ui.filter = b.dataset.f; renderCards(box, st, ctx, ui); } };
  $("#ck-new", box).onclick = () => editCard(st, null);
  box.onclick = e => { const c = e.target.closest("[data-card]"); if (c) openCard(st, c.dataset.card, ctx); };
  box.onkeydown = e => { const c = e.target.closest("[data-card]"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openCard(st, c.dataset.card, ctx); } };
}

/** Karte groß ansehen: Favorit, Quelle, Notizen „wo ist mir das begegnet“, bearbeiten/löschen */
export function openCard(st, id, ctx) {
  openSheet((s, close) => {
    s.classList.add("rf");
    const draw = () => {
      const c = st.cards.find(x => x.id === id); if (!c) { close(); return; }
      const notes = (c.notes || []).slice().sort((a, b) => b.date.localeCompare(a.date));
      const src = c.source ? (/^https?:\/\//.test(c.source) ? `<a href="${esc(c.source)}" target="_blank" rel="noopener" style="overflow-wrap:anywhere">${esc(c.source)}</a>` : esc(c.source)) : "";
      s.innerHTML = `${cardHtml(c, { actions: `<button type="button" class="fav" data-fav aria-pressed="${!!c.favorite}" aria-label="${c.favorite ? "Favorit entfernen" : "Als Favorit markieren"}">${icon("heart", { size: 22, fill: !!c.favorite })}</button>${src ? `<span class="small muted">Quelle: ${src}</span>` : ""}` })}
        <div class="stack"><h2>Wo ist mir das begegnet?</h2>
          <form class="stack" id="cn-form" style="gap:8px"><textarea class="input" id="cn-text" rows="2" placeholder="z. B. Heute stand ich im Stau, als ein Rettungswagen vorbeifuhr …" aria-label="Neue Notiz"></textarea>
            <div><button type="submit" class="btn small primary">Notiz hinzufügen</button></div></form>
          ${notes.length ? `<ul class="notes">${notes.map(n => `<li><small>${esc(shortDay(n.date))} <button type="button" class="linkbtn small" data-delnote="${esc(n.id)}" aria-label="Notiz löschen">löschen</button></small><p>${esc(n.text)}</p></li>`).join("")}</ul>` : `<p class="muted small" style="margin:0">Noch keine Notizen zu dieser Karte.</p>`}</div>
        <div class="sheet-foot"><button type="button" class="btn danger" data-del style="margin-right:auto">Löschen</button><button type="button" class="btn" data-edit>Bearbeiten</button><button type="button" class="btn primary" data-x>Schließen</button></div>`;
      $("#cn-text", s).oninput = e => autoGrow(e.target);
      $("[data-fav]", s).onclick = async () => { await merge("cards", c.id, { favorite: !c.favorite }).catch(fail); draw(); };
      $("#cn-form", s).onsubmit = async e => {
        e.preventDefault(); const text = $("#cn-text", s).value.trim(); if (!text) return;
        await merge("cards", c.id, { notes: [...(c.notes || []), { id: Date.now().toString(36), date: today(), text }] }).catch(fail);
        setTimeout(draw, 50);
      };
      s.querySelectorAll("[data-delnote]").forEach(b => b.onclick = () => ctx.confirmBox("Diese Notiz löschen?", "Löschen", async () => {
        await merge("cards", c.id, { notes: (c.notes || []).filter(n => n.id !== b.dataset.delnote) }).catch(fail); setTimeout(draw, 50);
      }, { danger: true }));
      $("[data-x]", s).onclick = close;
      $("[data-edit]", s).onclick = () => { close(); editCard(st, c); };
      $("[data-del]", s).onclick = () => ctx.confirmBox(`Karte „${c.title}“ mit allen Notizen löschen?`, "Löschen", () => { close(); remove("cards", c.id).then(() => toast("Karte gelöscht.")).catch(fail); }, { danger: true });
    };
    draw();
  }, { label: "Perspektiv-Karte", noFocus: true });
}

function editCard(st, c) {
  openSheet((s, close) => {
    s.classList.add("rf");
    const cats = [...new Set(st.cards.map(x => x.category).filter(Boolean))];
    s.innerHTML = `<div class="sheet-head"><h3>${c ? "Karte bearbeiten" : "Neue Perspektiv-Karte"}</h3></div>
      <label class="field"><span>Titel</span><input class="input" type="text" id="ce-title" value="${esc(c?.title || "")}"></label>
      <label class="field"><span>Gedanke – so lang, wie er sein muss</span><textarea class="input" id="ce-text" rows="8">${esc(c?.text || "")}</textarea></label>
      <div class="row" style="flex-wrap:nowrap"><label class="field" style="flex:1"><span>Kategorie (optional)</span><input class="input" type="text" id="ce-cat" list="ce-cats" value="${esc(c?.category || "")}"></label></div>
      <datalist id="ce-cats">${cats.map(x => `<option value="${esc(x)}">`).join("")}</datalist>
      <label class="field"><span>Quelle (optional, z. B. Link zu einem Video)</span><input class="input" type="text" id="ce-src" value="${esc(c?.source || "")}"></label>
      <div class="sheet-foot"><button type="button" class="btn" data-x>Abbrechen</button><button type="button" class="btn primary" data-save>Speichern</button></div>`;
    autoGrow($("#ce-text", s)); $("#ce-text", s).oninput = e => autoGrow(e.target);
    $("[data-x]", s).onclick = close;
    $("[data-save]", s).onclick = async () => {
      const title = $("#ce-title", s).value.trim(), text = $("#ce-text", s).value.trim();
      if (!title || !text) { toast("Bitte Titel und Gedanken eingeben.", { error: true }); return; }
      const data = { title, text, category: $("#ce-cat", s).value.trim(), source: $("#ce-src", s).value.trim() };
      try {
        if (c) await merge("cards", c.id, data);
        else await put("cards", newId("card"), { ...data, favorite: false, notes: [], createdAt: new Date().toISOString() });
        close(); toast("Karte gespeichert.");
      } catch (e) { fail(e); }
    };
  }, { label: "Karte bearbeiten" });
}

/* ---------- e) Rauszoomen (wöchentlich) ---------- */
export function renderZoom(box, st, ctx, ui) {
  const d = today(), key = periodKey("week", d), id = reflectionId("week", key), saved = st.reflections[id];
  const qs = saved ? saved.answers.map(a => a.q) : questionsFor("week", d, st.cfg);
  const mon = addDays(d, -((new Date().getDay() + 6) % 7));
  const past = Object.values(st.reflections).filter(r => r.id !== id).sort((a, b) => String(b.period).localeCompare(String(a.period)));
  box.innerHTML = `<div class="stack">
    <section class="grp">
      <h2 class="sec-h">Rauszoomen · KW ${isoWeek(d).week} · ${esc(shortDate(mon).slice(0, 6))}–${esc(shortDate(addDays(mon, 6)).slice(0, 6))}</h2><div class="card stack">
      ${qs.map((q, i) => `<label class="field"><span style="font-size:calc(18px * var(--fs));line-height:1.45;color:var(--ink);font-weight:500">${esc(q)}</span>
        <textarea class="input" rows="3" data-q="${i}">${esc(saved?.answers[i]?.a || "")}</textarea></label>`).join("")}
      <div class="row"><button type="button" class="btn primary" id="rz-save">${saved ? "Änderungen speichern" : "Speichern"}</button>
        <span class="note">${saved ? `Gespeichert am ${esc(shortDay(saved.date))}` : "Jede Woche drei wechselnde Fragen. Den Katalog änderst du in den Einstellungen."}</span></div>
    </div></section>
    ${past.length ? `<section class="grp"><h2 class="sec-h">Frühere Wochen</h2><div class="card stack">${past.slice(0, 30).map(r => `<details><summary style="cursor:pointer">${r.type === "month" ? "Monatsrückblick " : "KW "}${esc(r.type === "month" ? r.period : r.period.split("-W")[1] + " / " + r.period.split("-W")[0])} <span class="muted small">· ${esc(shortDay(r.date))}</span></summary>
      <ul class="notes" style="margin-top:10px">${r.answers.filter(a => a.a).map(a => `<li><small>${esc(a.q)}</small><p>${esc(a.a)}</p></li>`).join("")}</ul></details>`).join("")}</div></section>` : ""}
  </div>`;
  $$("textarea", box).forEach(autoGrow);
  box.oninput = e => { if (e.target.tagName === "TEXTAREA") autoGrow(e.target); };
  $("#rz-save", box).onclick = async () => {
    const answers = qs.map((q, i) => ({ q, a: box.querySelector(`[data-q="${i}"]`).value.trim() }));
    if (!answers.some(a => a.a)) { toast("Beantworte mindestens eine Frage."); return; }
    document.activeElement?.blur();
    await put("reflections", id, { type: "week", period: key, date: saved?.date || d, answers, updatedAt: new Date().toISOString() }).catch(fail);
    toast("Gespeichert.");
  };
}
