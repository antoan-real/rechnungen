// Einstellungen: Name, Design, Navigation, Dashboard-Kacheln, Benachrichtigungen, Installation, Konto.
import { $, $$, esc } from "../core/ui.js";
import { navLayout, dashboardLayout, applyTheme, getView, applyView, ZOOM, FONT } from "../core/settings.js";
import { icon, moduleIcon } from "../core/icons.js";
import { moduleById, BAR_MAX } from "./registry.js";
import { editBar } from "./mehr.js";
import { PALETTES, DEFAULT_PALETTE, applyPalette } from "../core/palettes.js";
import { auth, sendPasswordResetEmail } from "../firebase.js";
import { pushConfigured, pushSupported, pushOnHere, enablePush, disablePush } from "../core/push.js";
import { watchDoc, merge } from "../core/data.js";
import { cfgOf, lessonsDone, AUTO_ON_LESSONS } from "./sprachen-core.js";

export function mount(el, ctx) {
  const s = ctx.settings();
  el.innerHTML = `
    <div class="page-head"><div><h1>Einstellungen</h1><p>Änderungen werden sofort gespeichert.</p></div></div>
    <div class="grid-2">
      <section class="grp">
        <h2 class="sec-h">Allgemein</h2><div class="card stack">
        <label class="field"><span>Dein Name</span><input class="input" type="text" id="st-name" autocomplete="given-name"></label>
        <div class="field"><span>Farben</span>
          <div class="pal-grid" id="st-pal" role="radiogroup" aria-label="Farbdesign">${PALETTES.map((p, i) => `
            <button type="button" role="radio" class="pal" data-pal="${p.id}" aria-checked="false" title="${esc(p.desc)}">
              <span class="pal-sw"><i style="background:${p.light.bg}"><b style="background:${p.light.a}"></b><b style="background:${p.light.b}"></b></i><i style="background:${p.dark.bg}"><b style="background:${p.dark.a}"></b><b style="background:${p.dark.b}"></b></i></span>
              <span class="pal-name">${i + 1} · ${esc(p.name)}</span></button>`).join("")}
          </div></div>
        <div class="field"><span>Hell oder Dunkel</span>
          <div class="seg full" id="st-theme" role="group" aria-label="Hell oder Dunkel">
            <button type="button" data-v="light">Hell</button><button type="button" data-v="dark">Dunkel</button><button type="button" data-v="system">Automatisch</button>
          </div></div>
        <div class="field"><span>Anzeigegröße</span>
          <div class="scale-row"><button type="button" class="btn icon small" data-step="zoom:-1" aria-label="Anzeige verkleinern">${icon("minus")}</button>
          <input type="range" id="st-zoom" min="${ZOOM.min}" max="${ZOOM.max}" step="${ZOOM.step}" aria-label="Anzeigegröße">
          <button type="button" class="btn icon small" data-step="zoom:1" aria-label="Anzeige vergrößern">${icon("plus")}</button><b class="num" id="st-zoom-v"></b></div></div>
        <div class="field"><span>Schriftgröße</span>
          <div class="scale-row"><button type="button" class="btn icon small" data-step="font:-1" aria-label="Schrift verkleinern">${icon("minus")}</button>
          <input type="range" id="st-font" min="${FONT.min}" max="${FONT.max}" step="${FONT.step}" aria-label="Schriftgröße">
          <button type="button" class="btn icon small" data-step="font:1" aria-label="Schrift vergrößern">${icon("plus")}</button><b class="num" id="st-font-v"></b></div></div>
        <div class="row" style="justify-content:space-between"><p class="note">Anzeigegröße wirkt wie Strg + Mausrad: kleiner = mehr passt auf den Bildschirm. Gilt nur für dieses Gerät.</p><button type="button" class="linkbtn" id="st-view-reset">Zurücksetzen</button></div>
      </div></section>

      <section class="grp" id="notif">
        <h2 class="sec-h">Benachrichtigungen</h2><div class="card stack">
        <p class="note" id="nt-state"></p>
        <div class="row"><button type="button" class="btn" id="nt-ask">Benachrichtigungen erlauben</button><button type="button" class="btn" id="nt-test">Test senden</button></div>
        <div class="row" style="justify-content:space-between;flex-wrap:nowrap;border-top:1px solid var(--line);padding-top:12px"><div><b>Sprache lernen</b><p class="note" id="lang-note" style="margin-top:2px"></p></div>
          <label class="switch"><input type="checkbox" id="lang-on" aria-label="Erinnerungen fürs Sprachenlernen"><span></span></label></div>
        <p class="note">Erinnerungen für Gewohnheiten stellst du bei jeder Gewohnheit ein.</p>
        <div class="stack" style="border-top:1px solid var(--line);padding-top:12px">
          <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div><b>Push auch bei geschlossener App</b><p class="note" id="push-state" style="margin-top:2px"></p></div>
          <label class="switch"><input type="checkbox" id="push-on" aria-label="Push auf diesem Gerät"><span></span></label></div>
          <p class="note">Ein Dienst prüft mehrmals am Tag, ob Erinnerungen fällig sind. Sie können deshalb auch etwas später als eingestellt kommen. Jedes Gerät wird einzeln eingeschaltet.</p>
        </div>
      </div></section>

      <section class="grp">
        <h2 class="sec-h">Tab-Leiste</h2><div class="card stack"><div><p class="note">Am Handy stehen bis zu 4 eingeschaltete Bereiche unten in der Tab-Leiste, alle anderen unter „Mehr“. Am Computer zeigt die Seitenleiste alle Bereiche in dieser Reihenfolge.</p></div>
        <button type="button" class="btn block" id="st-bar">${icon("grip", { size: 18 })} Leiste unten anpassen</button>
        <ul class="sortlist" id="st-nav"></ul>
      </div></section>

      <section class="grp" id="dashboard">
        <h2 class="sec-h">Heute</h2><div class="card stack"><div><p class="note">Welche Kacheln auf „Heute“ erscheinen und in welcher Reihenfolge.</p></div>
        <ul class="sortlist" id="st-dash"></ul>
      </div></section>

      <section class="grp">
        <h2 class="sec-h">App installieren</h2><div class="card stack">
        <p class="note" id="inst-text"></p>
        <button type="button" class="btn" id="inst-btn" hidden>Auf diesem Gerät installieren</button>
      </div></section>

      <section class="grp">
        <h2 class="sec-h">Konto</h2><div class="card stack">
        <p style="margin:0">Angemeldet als <b id="acc-mail"></b></p>
        <p class="note" style="margin:0">Konto-Code: <b id="acc-code" style="font-family:var(--f-mono, monospace);letter-spacing:.08em"></b> · brauchst du nur, wenn etwas repariert werden muss (z. B. eine Serie).</p>
        <div class="row"><button type="button" class="btn" id="acc-pw">Passwort ändern</button><button type="button" class="btn danger" id="acc-out">Abmelden</button></div>
      </div></section>
    </div>`;

  /* Allgemein */
  const name = $("#st-name", el);
  name.value = s.name || "";
  name.addEventListener("change", () => ctx.saveSettings({ name: name.value.trim() }));
  const drawTheme = th => $$("#st-theme button", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === (th || "system"))));
  drawTheme(s.theme);
  $("#st-theme", el).addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    drawTheme(b.dataset.v); applyTheme(b.dataset.v); ctx.saveSettings({ theme: b.dataset.v });
  });
  const drawPal = id => $$("#st-pal .pal", el).forEach(b => b.setAttribute("aria-checked", String(b.dataset.pal === (id || DEFAULT_PALETTE))));
  drawPal(s.palette);
  $("#st-pal", el).addEventListener("click", e => {
    const b = e.target.closest("[data-pal]"); if (!b) return;
    drawPal(b.dataset.pal); applyPalette(b.dataset.pal); ctx.saveSettings({ palette: b.dataset.pal });
  });
  // Umschalten über die Kopfleiste spiegeln
  const onTheme = () => drawTheme(document.documentElement.dataset.theme || "system");
  document.addEventListener("db-theme", onTheme);

  /* Anzeigegröße und Schriftgröße (pro Gerät) */
  const pct = v => Math.round(v * 100) + " %";
  function drawView() {
    const v = getView();
    $("#st-zoom", el).value = v.zoom; $("#st-zoom-v", el).textContent = pct(v.zoom);
    $("#st-font", el).value = v.font; $("#st-font-v", el).textContent = pct(v.font);
  }
  const setView = patch => { applyView({ ...getView(), ...patch }); drawView(); };
  // Anzeigegröße erst beim Loslassen anwenden, sonst springt der Regler unter dem Finger weg
  $("#st-zoom", el).addEventListener("input", e => { $("#st-zoom-v", el).textContent = pct(+e.target.value); });
  $("#st-zoom", el).addEventListener("change", e => setView({ zoom: +e.target.value }));
  $("#st-font", el).addEventListener("input", e => setView({ font: +e.target.value }));
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-step]"); if (!b) return;
    const [k, d] = b.dataset.step.split(":"), lim = k === "zoom" ? ZOOM : FONT, v = getView()[k];
    setView({ [k]: Math.min(lim.max, Math.max(lim.min, v + Number(d) * lim.step)) });
  });
  $("#st-view-reset", el).onclick = () => setView({ zoom: 1, font: 1 });
  drawView();

  /* Navigation */
  function drawNav() {
    const { order, bar } = navLayout(ctx.settings());
    $("#st-nav", el).innerHTML = order.map((id, i) => {
      const m = moduleById(id);
      return `<li data-id="${id}">
        ${moduleIcon(m)}<span class="name">${esc(m.title)}${m.soon ? `<small>kommt in ${esc(m.soon)}</small>` : ""}</span>
        <button type="button" class="btn icon small" data-mv="-1" ${i === 0 ? "disabled" : ""} aria-label="${esc(m.title)} nach oben">${icon("arrow-up")}</button>
        <button type="button" class="btn icon small" data-mv="1" ${i === order.length - 1 ? "disabled" : ""} aria-label="${esc(m.title)} nach unten">${icon("arrow-down")}</button>
        <label class="switch" title="In der Tab-Leiste"><input type="checkbox" ${bar.includes(id) ? "checked" : ""} aria-label="${esc(m.title)} in der Tab-Leiste"><span></span></label>
      </li>`;
    }).join("");
  }
  $("#st-bar", el).onclick = () => editBar(ctx);
  $("#st-nav", el).addEventListener("click", e => {
    const b = e.target.closest("button[data-mv]"); if (!b) return;
    const { order, bar } = navLayout(ctx.settings());
    const i = order.indexOf(b.closest("li").dataset.id), j = i + Number(b.dataset.mv);
    [order[i], order[j]] = [order[j], order[i]];
    ctx.saveSettings({ nav: { order, bar } });
  });
  $("#st-nav", el).addEventListener("change", e => {
    const id = e.target.closest("li").dataset.id;
    const { order, bar } = navLayout(ctx.settings());
    if (e.target.checked && bar.length >= BAR_MAX) {
      e.target.checked = false;
      ctx.toast(`In der Tab-Leiste ist Platz für ${BAR_MAX} Bereiche. Schalte zuerst einen anderen aus.`);
      return;
    }
    const next = e.target.checked ? [...bar, id] : bar.filter(x => x !== id);
    ctx.saveSettings({ nav: { order, bar: next } });
  });

  /* Startseite */
  function drawDash() {
    const list = dashboardLayout(ctx.settings());
    $("#st-dash", el).innerHTML = list.map((w, i) => `<li data-id="${w.id}">
        <span class="name">${esc(w.title)}${w.soon ? `<small>kommt in ${esc(w.soon)}</small>` : ""}</span>
        <button type="button" class="btn icon small" data-mv="-1" ${i === 0 ? "disabled" : ""} aria-label="${esc(w.title)} nach oben">${icon("arrow-up")}</button>
        <button type="button" class="btn icon small" data-mv="1" ${i === list.length - 1 ? "disabled" : ""} aria-label="${esc(w.title)} nach unten">${icon("arrow-down")}</button>
        <label class="switch"><input type="checkbox" ${w.visible ? "checked" : ""} ${w.soon ? "disabled" : ""} aria-label="${esc(w.title)} anzeigen"><span></span></label>
      </li>`).join("");
  }
  const dashState = () => { const l = dashboardLayout(ctx.settings()); return { order: l.map(w => w.id), hidden: ctx.settings().dashboard?.hidden || [] }; };
  $("#st-dash", el).addEventListener("click", e => {
    const b = e.target.closest("button[data-mv]"); if (!b) return;
    const st = dashState();
    const i = st.order.indexOf(b.closest("li").dataset.id), j = i + Number(b.dataset.mv);
    [st.order[i], st.order[j]] = [st.order[j], st.order[i]];
    ctx.saveSettings({ dashboard: st });
  });
  $("#st-dash", el).addEventListener("change", e => {
    const id = e.target.closest("li").dataset.id, st = dashState();
    st.hidden = e.target.checked ? st.hidden.filter(x => x !== id) : [...new Set([...st.hidden, id])];
    ctx.saveSettings({ dashboard: st });
  });

  /* Benachrichtigungen */
  function drawNotif() {
    const p = "Notification" in window ? Notification.permission : "unsupported";
    $("#nt-state", el).textContent = {
      granted: "Erlaubt auf diesem Gerät.",
      denied: "Blockiert. Du kannst sie in den Browser- bzw. Systemeinstellungen für diese Seite wieder erlauben.",
      default: "Noch nicht erlaubt.",
      unsupported: "Dieser Browser kann keine Benachrichtigungen anzeigen. Auf dem iPhone geht das erst, wenn die App auf dem Home-Bildschirm installiert ist."
    }[p];
    $("#nt-ask", el).hidden = p !== "default";
    $("#nt-test", el).hidden = p !== "granted";
  }
  $("#nt-ask", el).onclick = async () => { await Notification.requestPermission(); drawNotif(); };
  $("#nt-test", el).onclick = async () => {
    const reg = await navigator.serviceWorker?.getRegistration();
    const opt = { body: "So sehen deine Erinnerungen aus.", icon: "icons/icon-192.png" };
    if (reg) reg.showNotification("Daily Begleiter", opt); else new Notification("Daily Begleiter", opt);
  };

  /* Push */
  function drawPush() {
    const box = $("#push-on", el), state = $("#push-state", el);
    box.checked = pushOnHere();
    box.disabled = !pushConfigured() || !pushSupported();
    state.textContent = !pushConfigured() ? "Noch nicht eingerichtet: Der Web-Push-Schlüssel fehlt in js/firebase.js."
      : !pushSupported() ? "Dieser Browser kann keine Push-Nachrichten empfangen. Auf dem iPhone zuerst die App zum Home-Bildschirm hinzufügen."
      : pushOnHere() ? "Auf diesem Gerät eingeschaltet." : "Auf diesem Gerät aus.";
  }
  $("#push-on", el).addEventListener("change", async e => {
    const on = e.target.checked; e.target.disabled = true;
    try { on ? await enablePush() : await disablePush(); ctx.toast(on ? "Push-Erinnerungen eingeschaltet." : "Push-Erinnerungen ausgeschaltet."); }
    catch (ex) { ctx.toast(ex.message, { error: true }); }
    drawPush(); drawNotif();
  });

  /* Installation */
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  $("#inst-text", el).textContent = standalone ? "Die App ist installiert und läuft im eigenen Fenster."
    : ios ? "Auf dem iPhone: In Safari unten auf „Teilen“ tippen und „Zum Home-Bildschirm“ wählen."
    : "Auf Android und am PC: Im Browser-Menü „App installieren“ bzw. „Zum Startbildschirm hinzufügen“ wählen.";
  const prompt = window.__installPrompt;
  if (prompt && !standalone) {
    $("#inst-btn", el).hidden = false;
    $("#inst-btn", el).onclick = async () => { prompt.prompt(); await prompt.userChoice; window.__installPrompt = null; $("#inst-btn", el).hidden = true; };
  }

  /* Konto */
  $("#acc-mail", el).textContent = ctx.user?.email || "";
  $("#acc-code", el).textContent = (ctx.user?.uid || "").slice(0, 6).toUpperCase();
  $("#acc-pw", el).onclick = async () => {
    try { await sendPasswordResetEmail(auth, ctx.user.email); ctx.toast(`Link zum Ändern des Passworts an ${ctx.user.email} gesendet.`); }
    catch (e) { ctx.toast(e.message, { error: true }); }
  };
  $("#acc-out", el).onclick = () => ctx.confirmBox("Wirklich abmelden?", "Abmelden", ctx.logout);

  drawNav(); drawDash(); drawNotif(); drawPush();
  if (location.hash === "#einstellungen" && sessionStorage.getItem("db-scroll") === "dashboard") { sessionStorage.removeItem("db-scroll"); $("#dashboard", el).scrollIntoView(); }
  const stop = ctx.onSettings(() => { drawNav(); drawDash(); });
  // Sprache lernen: Erinnerungen an/aus (gleicher Schalter wie in Sprachen → Profil → Einstellungen)
  let langDoc = null;
  const langBox = $("#lang-on", el), langNote = $("#lang-note", el);
  const stopLang = watchDoc("settings", "sprachen", d => {
    langDoc = d; const w = cfgOf(d).warn, n = lessonsDone(d);
    langBox.checked = w.enabled;
    langNote.textContent = typeof w.choice === "boolean" ? (w.enabled ? "Erinnert über den Tag, solange du heute noch nicht gelernt hast." : "Aus.")
      : w.enabled ? "Automatisch eingeschaltet, weil du schon gelernt hast." : `Schaltet sich nach ${AUTO_ON_LESSONS} Lektionen von selbst ein (bisher ${n}).`;
  });
  langBox.addEventListener("change", () => {
    const warn = { ...cfgOf(langDoc).warn, choice: langBox.checked };
    merge("settings", "sprachen", { cfg: { warn } }).then(() => ctx.toast(langBox.checked ? "Sprach-Erinnerungen an." : "Sprach-Erinnerungen aus.")).catch(() => ctx.toast("Speichern hat nicht geklappt."));
  });

  return () => { stop(); stopLang(); document.removeEventListener("db-theme", onTheme); };
}
