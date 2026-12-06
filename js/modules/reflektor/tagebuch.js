// Lebensreflektor › Tagebuch: freie Einträge ohne Titel, nur Datum und Uhrzeit. Reinsprechen über die Spracherkennung
// des Browsers (kostenlos, Text erscheint live), dazu eine automatische Kurzfassung ohne KI: die wichtigsten Sätze und
// Stichworte werden aus dem Text selbst ausgewählt (extraktiv). Daten: users/{uid}/diary/{id}
//   { text, createdAt, updatedAt, summary: { sentences: [..], keywords: [..] } | null }
import { icon } from "../../core/icons.js";
import { $, $$, esc, toast } from "../../core/ui.js";
import { put, remove, newId } from "../../core/data.js";
import { autoGrow, fail } from "./shared.js";

const WD = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
export const stamp = iso => {
  const d = new Date(iso);
  return `${WD[d.getDay()]}, ${d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" })} · ${d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;
};
const monthOf = iso => new Date(iso).toLocaleDateString("de-DE", { month: "long", year: "numeric" });

/* ---------- Kurzfassung ohne KI ---------- */
const STOP = new Set(("aber alle allem allen aller alles als also am an ander andere anderen auch auf aus bei beim bin bis bist da dabei dadurch dafür dagegen daher damit dann dar daran darauf daraus darum das dass dasselbe dazu dem den denn der des deshalb dessen dich die dies diese diesem diesen dieser dieses dir doch dort du durch ein eine einem einen einer eines einfach einmal er es etwas euch euer für gab ganz gar gegen gehabt gehen geht gemacht gerade gestern gewesen gibt ging habe haben hat hatte hätte heute hier hin hinter ich ihm ihn ihnen ihr ihre im immer in irgendwie ist ja je jede jedem jeden jeder jetzt kam kann kaum kein keine keinen konnte könnte machen macht mal man manchmal mehr mein meine meinem meinen meiner mich mir mit morgen muss musste nach nachdem natürlich nein nicht nichts noch nun nur ob oder ohne schon sehr sei sein seine sich sie sind so sogar soll sollte sondern sonst über um und uns unser unter viel viele vom von vor wann war waren warum was weil weiter welche wenn wer werde werden wie wieder will wir wird wirklich wo wollte würde zu zum zur zwar zwischen eigentlich halt eben echt total ganz okay dann mal irgendwas bisschen heute heut morgens abends tag tage danach davor dafür woche wochenende sachen sache leute mensch menschen zeit gefühl").split(" "));
const words = s => (s.match(/[\p{L}][\p{L}\p{M}'-]*/gu) || []);
/** Text in Sätze teilen; diktierte Texte ohne Satzzeichen in Stücke von etwa 18 Wörtern */
function sentencesOf(text) {
  let parts = text.replace(/\s+/g, " ").split(/(?<=[.!?…])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  if (parts.length < 2 && words(text).length > 40) {
    const w = text.trim().split(/\s+/); parts = [];
    for (let i = 0; i < w.length; i += 18) parts.push(w.slice(i, i + 18).join(" "));
  }
  return parts;
}
export function summarize(text) {
  const all = words(text);
  if (all.length < 45) return null;  // kurze Einträge brauchen keine Kurzfassung
  const freq = new Map(), cap = new Map();
  for (const s of sentencesOf(text)) words(s).forEach((w, i) => {
    const k = w.toLowerCase();
    if (k.length < 3 || STOP.has(k)) return;
    freq.set(k, (freq.get(k) || 0) + 1);
    if (i > 0 && w[0] !== w[0].toLowerCase()) cap.set(k, (cap.get(k) || 0) + 1);  // großgeschrieben mitten im Satz: Nomen und Namen zählen mehr
  });
  const weight = k => (freq.get(k) || 0) * (cap.get(k) ? 1.4 : 1);
  const sents = sentencesOf(text);
  const scored = sents.map((s, i) => {
    const ws = words(s).map(w => w.toLowerCase()).filter(k => freq.has(k));
    const len = words(s).length;
    const score = ws.reduce((a, k) => a + weight(k), 0) / Math.sqrt(Math.max(4, len)) * (len < 6 ? .5 : 1) + (i === sents.length - 1 ? .2 : 0);
    return { s, i, score };
  });
  const n = all.length > 150 ? 3 : 2;
  const pick = [...scored].sort((a, b) => b.score - a.score).slice(0, n).sort((a, b) => a.i - b.i).map(x => x.s.replace(/^[a-zäöü]/, c => c.toUpperCase()));
  const keywords = [...freq.keys()].filter(k => cap.get(k) || freq.get(k) >= 3).sort((a, b) => (!!cap.get(b) - !!cap.get(a)) || weight(b) - weight(a)).slice(0, 5)
    .map(k => { const orig = all.find(w => w.toLowerCase() === k); return cap.get(k) ? orig[0].toUpperCase() + orig.slice(1) : k; });
  return { sentences: pick, keywords };
}

/* ---------- Spracherkennung ---------- */
const SR = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
/** Diktat in ein Textfeld: Endergebnisse werden angehängt (mit Satzanfang groß und Punkt), Zwischenstand live angezeigt */
function dictation(ta, liveEl, onState) {
  let rec = null, on = false;
  const append = chunk => {
    let t = chunk.trim(); if (!t) return;
    t = t[0].toUpperCase() + t.slice(1);
    if (!/[.!?…]$/.test(t)) t += ".";
    const cur = ta.value.replace(/\s+$/, "");
    ta.value = cur ? `${cur}${/[.!?…]$/.test(cur) ? "" : "."} ${t}` : t;
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const start = () => {
    rec = new SR(); rec.lang = "de-DE"; rec.continuous = true; rec.interimResults = true;
    rec.onresult = e => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) append(r[0].transcript); else interim += r[0].transcript;
      }
      liveEl.textContent = interim;
    };
    rec.onerror = e => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { toast("Mikrofon nicht erlaubt. Bitte im Browser freigeben – oder das Mikrofon der Tastatur nutzen."); stop(); }
      else if (e.error === "network") { toast("Spracherkennung braucht gerade Internet."); stop(); }
    };
    rec.onend = () => { liveEl.textContent = ""; if (on) { try { rec.start(); } catch (e) { stop(); } } };  // nach Sprechpausen weiter zuhören
    try { rec.start(); } catch (e) { toast("Spracherkennung konnte nicht starten."); on = false; onState(false); }
  };
  const stop = () => { on = false; onState(false); try { rec?.stop(); } catch (e) {} liveEl.textContent = ""; };
  return {
    toggle() { if (on) stop(); else { on = true; onState(true); start(); } },
    stop
  };
}

/* ---------- Ansicht ---------- */
export function renderDiary(box, st, ctx, ui, nav) {
  const again = () => nav.rerender();
  const q = (ui.q || "").trim().toLowerCase();
  const list = (st.diary || []).filter(e => !q || e.text.toLowerCase().includes(q));
  let lastMonth = "";
  const editing = ui.editId && st.diary.find(e => e.id === ui.editId);
  const entryHtml = e => {
    const m = monthOf(e.createdAt), head = m !== lastMonth ? `<h2 class="sec-h db-month">${esc(m)}</h2>` : "";
    lastMonth = m;
    if (editing && editing.id === e.id) return head + `<article class="card db-entry db-edit">${composer(ui.editText ?? e.text, e.createdAt, "db-e")}</article>`;
    const sum = e.summary, open = ui.open?.[e.id];
    return `${head}<article class="card db-entry">
      <header class="db-head"><time datetime="${esc(e.createdAt)}">${esc(stamp(e.createdAt))}</time>
        <span><button type="button" class="btn icon small ghost" data-edit="${esc(e.id)}" aria-label="Eintrag bearbeiten">${icon("pencil", { size: 17 })}</button>
        <button type="button" class="btn icon small ghost" data-del="${esc(e.id)}" aria-label="Eintrag löschen">${icon("trash", { size: 17 })}</button></span></header>
      ${sum ? `<div class="db-sum"><small>Kurz gefasst</small><ul>${sum.sentences.map(s => `<li>${esc(s)}</li>`).join("")}</ul>
          ${sum.keywords?.length ? `<div class="chips">${sum.keywords.map(k => `<span class="chip" aria-pressed="false">${esc(k)}</span>`).join("")}</div>` : ""}</div>
        <button type="button" class="linkbtn small" data-open="${esc(e.id)}" aria-expanded="${!!open}">${open ? "Ganzen Eintrag ausblenden" : "Ganzen Eintrag lesen"}</button>
        ${open ? `<p class="serif db-text">${esc(e.text)}</p>` : ""}`
        : `<p class="serif db-text">${esc(e.text)}</p>`}
    </article>`;
  };
  box.innerHTML = `<div class="stack db">
    ${editing ? "" : `<section class="card db-new">${composer(ui.draft || "", null, "db-n")}</section>`}
    ${st.diary.length > 3 ? `<input class="input" type="search" id="db-q" placeholder="Im Tagebuch suchen" value="${esc(ui.q || "")}" aria-label="Im Tagebuch suchen">` : ""}
    ${list.length ? list.map(entryHtml).join("") : st.diary.length ? `<div class="card empty">Nichts gefunden.</div>` : `<p class="muted" style="margin:0">Hier sammeln sich deine Einträge. Schreib oder sprich einfach drauflos – ohne Titel, nur mit Datum und Uhrzeit.</p>`}
  </div>`;

  function composer(text, createdAt, p) {
    return `<header class="db-head"><time id="${p}-time">${esc(stamp(createdAt || new Date().toISOString()))}</time></header>
      <textarea class="input db-ta" id="${p}-text" rows="4" placeholder="Was geht dir durch den Kopf?" aria-label="Tagebucheintrag">${esc(text)}</textarea>
      <p class="db-live" id="${p}-live" aria-live="polite"></p>
      <div class="row db-actions">
        ${SR ? `<button type="button" class="db-mic" id="${p}-mic" aria-pressed="false" aria-label="Reinsprechen">${icon("mic", { size: 24 })}</button>` : ""}
        <span style="flex:1"></span>
        ${createdAt ? `<button type="button" class="btn" id="${p}-cancel">Abbrechen</button>` : ""}
        <button type="button" class="btn primary" id="${p}-save">Speichern</button>
      </div>
      <p class="muted small db-hint" id="${p}-hint">${SR ? "Tippe aufs Mikrofon und sprich einfach." : "Tipp: Mit dem Mikrofon der Tastatur kannst du reinsprechen."}</p>`;
  }

  function wireComposer(p, entry) {
    const ta = $(`#${p}-text`, box); if (!ta) return null;
    autoGrow(ta);
    ta.oninput = () => { autoGrow(ta); if (entry) ui.editText = ta.value; else ui.draft = ta.value; };
    const mic = $(`#${p}-mic`, box), hint = $(`#${p}-hint`, box);
    const dict = mic ? dictation(ta, $(`#${p}-live`, box), on => { mic.setAttribute("aria-pressed", on); mic.classList.toggle("on", on); hint.textContent = on ? "Ich höre zu … Tippe nochmal zum Beenden." : "Tippe aufs Mikrofon und sprich einfach."; }) : null;
    if (mic) mic.onclick = () => dict.toggle();
    $(`#${p}-save`, box).onclick = async () => {
      dict?.stop();
      const text = ta.value.trim();
      if (!text) { toast("Der Eintrag ist noch leer."); return; }
      const now = new Date().toISOString();
      const id = entry?.id || newId("tb");
      const doc = { text, createdAt: entry?.createdAt || now, updatedAt: now, summary: summarize(text) };
      if (entry) { ui.editId = null; ui.editText = null; } else ui.draft = "";
      document.activeElement?.blur();
      await put("diary", id, doc).then(() => toast(entry ? "Eintrag aktualisiert." : "Gespeichert.")).catch(fail);
    };
    const cancel = $(`#${p}-cancel`, box);
    if (cancel) cancel.onclick = () => { dict?.stop(); ui.editId = null; ui.editText = null; again(); };
    return dict;
  }
  const dicts = [wireComposer("db-n", null), wireComposer("db-e", editing)].filter(Boolean);

  // Uhrzeit im neuen Eintrag mitlaufen lassen
  const clock = setInterval(() => { const t = $("#db-n-time", box); if (t) t.textContent = stamp(new Date().toISOString()); }, 20000);

  const qi = $("#db-q", box);
  if (qi) qi.oninput = () => { ui.q = qi.value; const pos = qi.selectionStart; again(); const n = $("#db-q", box); n.focus(); n.setSelectionRange(pos, pos); };
  box.onclick = e => {
    const b = e.target.closest("[data-edit], [data-del], [data-open]"); if (!b) return;
    if (b.dataset.edit) { ui.editId = b.dataset.edit; ui.editText = null; again(); $("#db-e-text", box)?.focus(); }
    if (b.dataset.open) { ui.open = { ...(ui.open || {}), [b.dataset.open]: !ui.open?.[b.dataset.open] }; again(); }
    if (b.dataset.del) ctx.confirmBox("Diesen Tagebucheintrag löschen?", "Löschen", () => remove("diary", b.dataset.del).catch(fail), { danger: true });
  };
  return () => { clearInterval(clock); dicts.forEach(d => d.stop()); };
}
