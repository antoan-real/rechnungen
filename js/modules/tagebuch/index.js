// Tagebuch: freie Einträge ohne Titel, nur Datum und Uhrzeit, neueste oben. Über dem neuesten Eintrag eine Leiste
// „Neuer Eintrag“, die sich zum Schreibfeld öffnet; reinsprechen per Mikrofon, beim Speichern eine Kurzfassung.
import { icon } from "../../core/icons.js";
import { $, esc, toast } from "../../core/ui.js";
import { watchCollection, put, remove, newId } from "../../core/data.js";
import { stamp, summarize, SR, dictation } from "./kern.js";

function ensureCss() {
  if (document.getElementById("tb-css")) return;
  const l = document.createElement("link"); l.id = "tb-css"; l.rel = "stylesheet";
  l.href = new URL("./tagebuch.css", import.meta.url).href;
  document.head.appendChild(l);
}
const fail = e => { console.error(e); toast("Speichern hat nicht geklappt. Bitte nochmal versuchen."); };
const grow = ta => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; };

export function mount(el, ctx) {
  ensureCss();
  let list = null, pending = false, dict = null, clock = null;
  const ui = { composing: false, draft: sessionStorage.getItem("tb-draft") || "", editId: null, open: {} };
  el.innerHTML = `<div class="page-head"><div><h1>Tagebuch</h1><p>Schreib oder sprich einfach drauflos.</p></div></div><div id="tb-body" class="db"><div class="empty">Lade …</div></div>`;
  const box = $("#tb-body", el);
  const stop = watchCollection("diary", l => { list = l.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))); render(); });

  const busy = () => ui.composing || ui.editId;
  function render(force) {
    if (!list) return;
    if (!force && busy()) { pending = true; return; }
    pending = false;
    dict?.stop(); dict = null; clearInterval(clock);
    const top = ui.composing
      ? `<section class="card db-new">${composer(ui.draft, null, "db-n")}</section>`
      : `<div class="db-bar"><button type="button" class="db-open" id="db-open"><span>Neuer Eintrag …</span><small>${esc(stamp(new Date().toISOString()))}</small></button>
          ${SR ? `<button type="button" class="db-mic small" id="db-open-mic" aria-label="Neuen Eintrag einsprechen">${icon("mic", { size: 20 })}</button>` : ""}</div>`;
    box.innerHTML = `<div class="stack">${top}
      ${list.length ? list.map(entryHtml).join("") : `<p class="muted" style="margin:4px 2px">Noch keine Einträge. Tipp oben auf „Neuer Eintrag“.</p>`}</div>`;
    if (ui.composing) wire("db-n", null);
    if (ui.editId) wire("db-e", list.find(e => e.id === ui.editId));
    clock = setInterval(() => { const t = $("#db-n-time", box) || $("#db-open small", box); if (t) t.textContent = stamp(new Date().toISOString()); }, 20000);
  }

  function entryHtml(e) {
    if (e.id === ui.editId) return `<article class="card db-entry">${composer(e.text, e.createdAt, "db-e")}</article>`;
    const sum = e.summary, open = ui.open[e.id];
    return `<article class="card db-entry">
      <header class="db-head"><time datetime="${esc(e.createdAt)}">${esc(stamp(e.createdAt))}</time>
        <span><button type="button" class="btn icon small ghost" data-edit="${esc(e.id)}" aria-label="Eintrag bearbeiten">${icon("pencil", { size: 17 })}</button>
        <button type="button" class="btn icon small ghost" data-del="${esc(e.id)}" aria-label="Eintrag löschen">${icon("trash", { size: 17 })}</button></span></header>
      ${sum ? `<div class="db-sum"><small>Kurz gefasst</small><ul>${sum.sentences.map(s => `<li>${esc(s)}</li>`).join("")}</ul>
          ${sum.keywords?.length ? `<div class="chips">${sum.keywords.map(k => `<span class="chip">${esc(k)}</span>`).join("")}</div>` : ""}</div>
        <button type="button" class="linkbtn small" data-open="${esc(e.id)}" aria-expanded="${!!open}">${open ? "Ganzen Eintrag ausblenden" : "Ganzen Eintrag lesen"}</button>
        ${open ? `<p class="serif db-text">${esc(e.text)}</p>` : ""}`
        : `<p class="serif db-text">${esc(e.text)}</p>`}
    </article>`;
  }

  function composer(text, createdAt, p) {
    return `<header class="db-head"><time id="${p}-time">${esc(stamp(createdAt || new Date().toISOString()))}</time></header>
      <textarea class="input db-ta" id="${p}-text" rows="4" placeholder="Was geht dir durch den Kopf?" aria-label="Tagebucheintrag">${esc(text)}</textarea>
      <p class="db-live" id="${p}-live" aria-live="polite"></p>
      <div class="row db-actions">
        ${SR ? `<button type="button" class="db-mic" id="${p}-mic" aria-pressed="false" aria-label="Reinsprechen">${icon("mic", { size: 24 })}</button>` : ""}
        <span style="flex:1"></span>
        <button type="button" class="btn" id="${p}-cancel">Abbrechen</button>
        <button type="button" class="btn primary" id="${p}-save">Speichern</button>
      </div>
      <p class="muted small db-hint" id="${p}-hint">${SR ? "Tippe aufs Mikrofon und sprich einfach." : "Tipp: Mit dem Mikrofon der Tastatur kannst du reinsprechen."}</p>`;
  }

  function close() { dict?.stop(); ui.composing = false; ui.editId = null; render(true); }
  function wire(p, entry) {
    const ta = $(`#${p}-text`, box); if (!ta) return;
    grow(ta);
    ta.oninput = () => { grow(ta); if (!entry) { ui.draft = ta.value; sessionStorage.setItem("tb-draft", ta.value); } };
    const mic = $(`#${p}-mic`, box), hint = $(`#${p}-hint`, box);
    if (mic) {
      dict = dictation(ta, $(`#${p}-live`, box), on => {
        mic.setAttribute("aria-pressed", on); mic.classList.toggle("on", on);
        hint.textContent = on ? "Ich höre zu … Tippe nochmal zum Beenden." : "Tippe aufs Mikrofon und sprich einfach.";
      });
      mic.onclick = () => dict.toggle();
    }
    $(`#${p}-cancel`, box).onclick = close;
    $(`#${p}-save`, box).onclick = async () => {
      dict?.stop();
      const text = ta.value.trim();
      if (!text) { toast("Der Eintrag ist noch leer."); return; }
      const now = new Date().toISOString(), id = entry?.id || newId("tb");
      const doc = { text, createdAt: entry?.createdAt || now, updatedAt: now, summary: summarize(text) };
      if (!entry) { ui.draft = ""; sessionStorage.removeItem("tb-draft"); }
      close();
      await put("diary", id, doc).then(() => toast(entry ? "Eintrag aktualisiert." : "Gespeichert.")).catch(fail);
    };
  }

  box.onclick = e => {
    if (e.target.closest("#db-open, #db-open-mic")) {
      ui.composing = true; ui.editId = null; render(true);
      const ta = $("#db-n-text", box); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
      if (e.target.closest("#db-open-mic")) dict?.toggle();
      return;
    }
    const b = e.target.closest("[data-edit], [data-del], [data-open]"); if (!b) return;
    if (b.dataset.edit) { ui.editId = b.dataset.edit; ui.composing = false; render(true); $("#db-e-text", box)?.focus(); }
    if (b.dataset.open) { ui.open[b.dataset.open] = !ui.open[b.dataset.open]; render(true); }
    if (b.dataset.del) ctx.confirmBox("Diesen Tagebucheintrag löschen?", "Löschen", () => remove("diary", b.dataset.del).catch(fail), { danger: true });
  };
  return () => { dict?.stop(); clearInterval(clock); stop(); };
}
