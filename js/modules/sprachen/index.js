// Sprachen: Bulgarisch lernen nach dem Prinzip kurzer Lektionen auf einem Lernpfad, mit Schwerpunkt Hören und
// Verstehen. Ansichten: Lernen (Pfad, Weiterlernen, Wiederholen, Hörtraining) · Wörter · Einstellungen.
// Englisch folgt später. Daten: settings/sprachen (siehe ../sprachen-core.js), Inhalte: ./kurs-bg.js
import { esc, confirmBox } from "../../core/ui.js";
import { icon } from "../../core/icons.js";
import { watchDoc, put } from "../../core/data.js";
import { today } from "../../core/dates.js";
import { cfgOf, progOf, grade, streakOf, plusDays, DEFAULT_CFG } from "../sprachen-core.js";
import { KURS_BG } from "./kurs-bg.js";
import { prepare, nextLesson, lessonIndex, buildLesson, buildReview, buildListening, dueCount, listenableCount, translit, shuffle, tokens, norm } from "./lektionen.js";
import * as V from "./stimme.js";

const C = prepare(KURS_BG);
const LANG = "bg";

function ensureCss() {
  if (document.getElementById("sp-css")) return;
  const l = document.createElement("link"); l.id = "sp-css"; l.rel = "stylesheet";
  l.href = new URL("./sprachen.css", import.meta.url).href;
  document.head.appendChild(l);
}

/* ---------- gemeinsamer Datenstand ---------- */
let doc = null;
const subs = new Set();
let stopWatch = null;
function subscribe(fn) {
  subs.add(fn);
  if (!stopWatch) stopWatch = watchDoc("settings", "sprachen", d => { doc = d || {}; subs.forEach(f => f()); });
  else if (doc) fn();
  return () => { subs.delete(fn); if (!subs.size) { stopWatch(); stopWatch = null; doc = null; } };
}
const cfg = () => cfgOf(doc);
const prog = () => progOf(doc, LANG);
async function save(patch) {
  const next = { ...(doc || {}), ...patch, updated: Date.now() };
  doc = next;
  subs.forEach(f => f());
  await put("settings", "sprachen", next);
}
const saveCfg = p => save({ cfg: { ...cfg(), ...p } }).catch(() => {});

const wordsLearned = p => [...C.items.values()].filter(it => it.kind === "word" && p.items[it.id]?.n > 0).length;
const unitOf = id => C.units.find(u => u.id === id);
const lessonTitle = l => `${unitOf(l.unit).title}: ${l.title}`;

/* ---------- Ansicht ---------- */
export function mount(el, ctx) {
  ensureCss();
  let tab = sessionStorage.getItem("sp-tab") || "lernen", search = "", runner = null;
  const unsub = subscribe(() => { if (!runner) draw(); });
  const stopVoices = V.onVoices(() => { if (!runner && doc) draw(); });
  el.innerHTML = `<div class="empty">Lade …</div>`;

  function draw() {
    const p = prog(), c = cfg(), d = today();
    const scrollY = window.scrollY;
    el.innerHTML = `<div class="page-head"><div><h1>Sprachen</h1></div></div>
      <div class="sp-langs" role="group" aria-label="Sprache">
        <button type="button" class="chip" aria-pressed="true">Bulgarisch</button>
        <button type="button" class="chip" data-en>Englisch <span class="muted">· bald</span></button>
      </div>
      <div class="seg full sp-tabs" role="tablist">
        ${[["lernen", "Lernen"], ["woerter", "Wörter"], ["einst", "Einstellungen"]].map(([id, t]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${tab === id}">${t}</button>`).join("")}
      </div>
      <div id="sp-body"></div>`;
    el.querySelector("[data-en]").onclick = () => ctx.toast("Englisch kommt später. Bulgarisch ist zuerst dran.");
    el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; sessionStorage.setItem("sp-tab", tab); draw(); });
    const body = el.querySelector("#sp-body");
    if (tab === "lernen") drawLearn(body, p, c, d);
    else if (tab === "woerter") drawWords(body, p, c, d);
    else drawSettings(body, p, c);
    window.scrollTo(0, scrollY);
  }

  function voiceNote() {
    if (V.supported() && V.hasVoice()) return "";
    return `<div class="card sp-warn"><b>${V.supported() ? "Keine bulgarische Stimme gefunden" : "Dieser Browser kann nicht vorlesen"}</b>
      <p class="note">Für die Hörübungen braucht dein Gerät eine bulgarische Stimme. Bis dahin zeigt die App den Text zusätzlich an.
      <button type="button" class="linkbtn" data-goto-voice>So richtest du sie ein</button></p></div>`;
  }

  function drawLearn(body, p, c, d) {
    const next = nextLesson(C, p), nextIdx = next ? lessonIndex(C, next.key) : C.lessons.length;
    const xpToday = p.days[d] || 0, streak = streakOf(p.days, d), due = dueCount(C, p, d), canListen = listenableCount(C, p);
    const pct = Math.min(100, Math.round(xpToday / c.goal * 100));
    body.innerHTML = `${voiceNote()}
      <div class="card sp-stats">
        <div class="ring" style="--p:${pct};--rc:var(--accent)" aria-hidden="true"><span>${pct} %</span></div>
        <div class="sp-kpis">
          <div><b class="num">${xpToday}<small>/${c.goal}</small></b><span>XP heute</span></div>
          <div><b class="num">${icon("flame", { size: 18 })} ${streak}</b><span>${streak === 1 ? "Tag" : "Tage"} Serie</span></div>
          <div><b class="num">${wordsLearned(p)}</b><span>Wörter</span></div>
        </div>
      </div>
      <div class="stack sp-actions">
        ${next ? `<button type="button" class="btn primary block" data-start="${next.key}">${p.xp ? "Weiterlernen" : "Loslegen"}<small>${esc(lessonTitle(next))}</small></button>`
          : `<div class="card"><b>Kurs geschafft.</b><p class="note">Du hast alle Lektionen abgeschlossen. Wiederholen und Hörtraining halten alles frisch.</p></div>`}
        <div class="sp-two">
          <button type="button" class="btn" data-review ${p.xp ? "" : "disabled"}>${icon("refresh", { size: 18 })} Wiederholen${due ? ` <span class="sp-badge">${due}</span>` : ""}</button>
          <button type="button" class="btn" data-listen ${canListen >= 4 ? "" : "disabled"}>${icon("headphones", { size: 18 })} Hörtraining</button>
        </div>
      </div>
      ${C.units.map(u => {
        const done = u.lessons.filter(l => p.done[l.key]).length;
        return `<section class="grp"><h2 class="sec-h"><span>${esc(u.title)}</span><span>${done}/${u.lessons.length}</span></h2>
          <div class="card sp-unit"><p class="note">${esc(u.sub)}</p>${u.tip && !done ? `<p class="sp-tip">${esc(u.tip)}</p>` : ""}
            <div class="sp-path">${u.lessons.map((l, i) => {
              const idx = lessonIndex(C, l.key), state = p.done[l.key] ? "done" : idx === nextIdx ? "cur" : idx > nextIdx ? "lock" : "open";
              const ic = state === "done" ? icon("check", { size: 26, stroke: 3 }) : state === "lock" ? icon("lock", { size: 22 })
                : l.type === "story" ? icon("headphones", { size: 24 }) : l.type === "sentences" ? icon("message-circle", { size: 24 }) : l.type === "letters" ? `<span class="sp-abc">${esc(l.title.split(" ")[0])}</span>` : icon("star", { size: 24 });
              return `<div class="sp-node-wrap" style="--x:${[0, 44, 66, 44, 0, -44, -66, -44][i % 8]}px">
                <button type="button" class="sp-node ${state}" data-start="${l.key}" aria-label="${esc(l.title)}${state === "done" ? ", abgeschlossen" : state === "lock" ? ", gesperrt" : ""}">${ic}</button>
                <span class="sp-node-l">${esc(l.type === "letters" ? l.title : l.title)}</span></div>`;
            }).join("")}</div></div></section>`;
      }).join("")}`;
    body.querySelectorAll("[data-start]").forEach(b => b.onclick = () => {
      const l = C.lessons.find(x => x.key === b.dataset.start);
      if (lessonIndex(C, l.key) > nextIdx) confirmBox("Diese Lektion ist noch gesperrt. Trotzdem starten?", "Starten", () => startLesson(l));
      else startLesson(l);
    });
    body.querySelector("[data-review]").onclick = () => run(buildReview(C, prog(), cfg(), today()), { kind: "review", title: "Wiederholen" });
    body.querySelector("[data-listen]").onclick = () => run(buildListening(C, prog(), cfg()), { kind: "listen", title: "Hörtraining" });
    body.querySelector("[data-goto-voice]") && (body.querySelector("[data-goto-voice]").onclick = () => { tab = "einst"; sessionStorage.setItem("sp-tab", tab); draw(); });
  }

  function drawWords(body, p, c, d) {
    const q = search.trim().toLowerCase();
    const strength = it => { const s = p.items[it.id]; if (!s?.n) return `<span class="muted small">neu</span>`; return `<span class="sp-dots" aria-label="Lernstand ${s.b} von 6">${[1, 2, 3, 4, 5, 6].map(k => `<i class="${s.b >= k ? "on" : ""}"></i>`).join("")}</span>`; };
    const all = [...C.items.values()];
    const learned = all.filter(it => p.items[it.id]?.n > 0).length;
    body.innerHTML = `<input class="input sp-search" type="search" placeholder="Suchen (Bulgarisch, Umschrift oder Deutsch)" value="${esc(search)}" aria-label="Wörter suchen">
      <p class="sec-f" style="padding-top:8px">${learned} von ${all.length} Einträgen gelernt. Tippe auf ein Wort, um es zu hören.</p>
      ${C.units.map(u => {
        const its = all.filter(it => it.unit === u.id).filter(it => !q || [it.bg, it.de, it.L, it.tr, it.word, it.wordDe, it.bg && translit(it.bg)].some(x => x && x.toLowerCase().includes(q)));
        if (!its.length) return "";
        return `<section class="grp"><h2 class="sec-h">${esc(u.title)}</h2><div class="list">${its.map(it => {
          const bg = it.kind === "letter" ? `${it.L} ${it.l}` : it.bg, sayTxt = it.kind === "letter" ? it.word : it.bg;
          const sub = it.kind === "letter" ? `${esc(it.tr)} · ${esc(it.hint)} · ${esc(it.word)} = ${esc(it.wordDe)}` : `${c.translit ? esc(translit(it.bg)) + " · " : ""}${esc(it.de)}`;
          return `<button type="button" class="cell" data-say="${esc(sayTxt)}"><span class="sp-say">${icon("volume", { size: 18 })}</span><span class="c-main"><span lang="bg">${esc(bg)}</span><small>${sub}</small></span><span class="c-val">${strength(it)}</span></button>`;
        }).join("")}</div></section>`;
      }).join("") || `<div class="card empty">Nichts gefunden.</div>`}`;
    const inp = body.querySelector(".sp-search");
    inp.oninput = () => { search = inp.value; const pos = inp.selectionStart; draw(); const n = el.querySelector(".sp-search"); n.focus(); n.setSelectionRange(pos, pos); };
    body.querySelectorAll("[data-say]").forEach(b => b.onclick = () => V.say(b.dataset.say, { slow: cfg().slow }));
  }

  function drawSettings(body, p, c) {
    const sw = (key, on) => `<label class="switch"><input type="checkbox" data-sw="${key}" ${on ? "checked" : ""}><span></span></label>`;
    body.innerHTML = `<section class="grp"><h2 class="sec-h">Lernen</h2><div class="list">
        <div class="cell"><span class="c-main"><span>Tagesziel</span><small>XP pro Tag, eine Lektion bringt 10–15 XP</small></span></div>
        <div class="cell" style="padding-bottom:12px"><div class="seg full" role="group" aria-label="Tagesziel">${[10, 20, 30, 50].map(g => `<button type="button" data-goal="${g}" aria-pressed="${c.goal === g}">${g} XP</button>`).join("")}</div></div>
        <div class="cell"><span class="c-main"><span>Hörfokus</span><small>Mehr Hörübungen, Text in Geschichten erst auf Wunsch</small></span>${sw("focus", c.focus)}</div>
        <div class="cell"><span class="c-main"><span>Umschrift anzeigen</span><small>Lateinische Buchstaben unter dem Kyrillischen</small></span>${sw("translit", c.translit)}</div>
        <div class="cell"><span class="c-main"><span>Immer langsam vorlesen</span><small>Sonst gibt es bei jeder Übung einen Knopf „Langsam“</small></span>${sw("slow", c.slow)}</div>
        <div class="cell"><span class="c-main"><span>Töne bei richtig/falsch</span></span>${sw("sounds", c.sounds)}</div>
      </div></section>
      <section class="grp"><h2 class="sec-h">Erinnerung</h2><div class="list">
        <div class="cell"><span class="c-main"><span>Tägliche Erinnerung</span><small>Nur wenn das Tagesziel noch offen ist</small></span>${sw("reminder", c.reminder.enabled)}</div>
        <label class="cell"><span class="c-main"><span>Uhrzeit</span></span><input class="input" type="time" id="sp-time" value="${esc(c.reminder.time)}" style="width:auto"></label>
      </div><p class="sec-f">Bei geschlossener App kommt die Erinnerung als Push-Nachricht, wenn sie in den Einstellungen der App eingeschaltet ist.</p></section>
      <section class="grp"><h2 class="sec-h">Stimme</h2><div class="list">
        <div class="cell"><span class="c-main"><span>${V.hasVoice() ? "Bulgarische Stimme gefunden" : "Keine bulgarische Stimme"}</span><small>${V.hasVoice() ? esc(V.voiceName()) : V.supported() ? "Ohne Stimme klingt die Aussprache falsch oder bleibt stumm" : "Dieser Browser hat keine Sprachausgabe"}</small></span>
          <button type="button" class="btn small" id="sp-test">${icon("volume", { size: 16 })} Testen</button></div>
      </div>
      <div class="card sp-help"><p class="note">Die Aussprache kommt von der Sprachausgabe deines Geräts, kostenlos und offline. Fehlt die bulgarische Stimme, lädst du sie einmal nach:</p>
        <ul>
          <li><b>iPhone/iPad:</b> Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Bulgarisch → Stimme laden</li>
          <li><b>Android:</b> Einstellungen → Sprachausgabe (Text-in-Sprache) → Google-Sprachausgabe → Sprachdaten installieren → Bulgarisch</li>
          <li><b>Mac:</b> Systemeinstellungen → Bedienungshilfen → Gesprochene Inhalte → Systemstimme → Stimmen verwalten → Bulgarisch</li>
          <li><b>Windows:</b> Einstellungen → Zeit und Sprache → Sprache → Bulgarisch hinzufügen (mit Sprachausgabe)</li>
        </ul><p class="note">Danach die App neu laden.</p></div></section>
      <section class="grp"><h2 class="sec-h">Fortschritt</h2><div class="list">
        <div class="cell"><span class="c-main"><span>Gesamt</span></span><span class="c-val num">${p.xp} XP · ${Object.keys(p.done).length}/${C.lessons.length} Lektionen</span></div>
        <button type="button" class="cell danger" id="sp-reset">Bulgarisch-Fortschritt zurücksetzen</button>
      </div></section>`;
    body.querySelectorAll("[data-goal]").forEach(b => b.onclick = () => saveCfg({ goal: +b.dataset.goal }));
    body.querySelectorAll("[data-sw]").forEach(i => i.onchange = () => {
      if (i.dataset.sw === "reminder") saveCfg({ reminder: { ...cfg().reminder, enabled: i.checked } });
      else saveCfg({ [i.dataset.sw]: i.checked });
    });
    body.querySelector("#sp-time").onchange = e => saveCfg({ reminder: { ...cfg().reminder, time: e.target.value || DEFAULT_CFG.reminder.time } });
    body.querySelector("#sp-test").onclick = () => { V.refresh(); V.say("Здравей! Как си?"); };
    body.querySelector("#sp-reset").onclick = () => confirmBox("Den gesamten Bulgarisch-Fortschritt (XP, Serie, Lernstand) löschen?", "Zurücksetzen", () => save({ [LANG]: { xp: 0, days: {}, done: {}, items: {} } }).catch(() => {}), { danger: true });
  }

  /* ---------- Lektion spielen ---------- */
  function startLesson(l) { run(buildLesson(C, l, cfg()), { kind: "lesson", lesson: l, title: lessonTitle(l) }); }

  function run(steps, meta) {
    if (!steps.length) { ctx.toast("Gerade gibt es dazu nichts zu üben."); return; }
    const c = cfg();
    const root = document.createElement("div");
    root.className = "sp-run"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", meta.title);
    document.getElementById("overlay-root").appendChild(root);
    document.body.classList.add("sp-locked");
    runner = root;
    const queue = steps.map(s => ({ ...s })), first = new Map(), qFirst = new Map();
    let pos = 0, mistakes = 0, phase = "ask", sel = null, picked = [], storyLine = 0, finished = false;
    const slow = () => cfg().slow;

    root.innerHTML = `<div class="sp-top"><button type="button" class="btn icon ghost" data-close aria-label="Beenden">${icon("x", { size: 22 })}</button>
        <div class="sp-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>
      <div class="sp-body" aria-live="polite"></div>
      <div class="sp-foot"><div class="sp-fb"></div><button type="button" class="btn primary block" data-main></button></div>`;
    const bodyEl = root.querySelector(".sp-body"), foot = root.querySelector(".sp-foot"), fb = root.querySelector(".sp-fb"), main = root.querySelector("[data-main]");
    const close = () => { V.stop(); root.remove(); document.body.classList.remove("sp-locked"); document.removeEventListener("keydown", onKey); runner = null; draw(); };
    root.querySelector("[data-close]").onclick = () => finished ? close() : confirmBox("Lektion beenden? Der Fortschritt dieser Lektion geht verloren.", "Beenden", close);
    const onKey = e => {
      if (e.key === "Escape") { root.querySelector("[data-close]").click(); return; }
      if (/^[1-4]$/.test(e.key) && phase === "ask") { root.querySelector(`[data-opt="${+e.key - 1}"]`)?.click(); return; }
      if (e.key === "Enter" && !main.disabled && !(e.target.tagName === "BUTTON" && e.target !== main)) { e.preventDefault(); main.click(); }
    };
    document.addEventListener("keydown", onKey);

    const audioBtns = (text, withText = true) => `<div class="sp-audio"><button type="button" class="sp-play" data-play="${esc(text)}" aria-label="Anhören">${icon("volume", { size: 34 })}</button>
      <button type="button" class="btn small" data-play-slow="${esc(text)}">Langsam</button></div>${V.hasVoice() || !withText ? "" : `<p class="sp-novoice" lang="bg">${esc(text)}</p>`}`;
    const bgLine = (bg, extra = "") => `<span class="sp-bg" lang="bg">${esc(bg)}</span>${cfg().translit ? `<span class="sp-tr">${esc(translit(bg))}</span>` : ""}${extra}`;
    const wire = () => {
      bodyEl.querySelectorAll("[data-play]").forEach(b => b.onclick = () => V.say(b.dataset.play, { slow: slow() }));
      bodyEl.querySelectorAll("[data-play-slow]").forEach(b => b.onclick = () => V.say(b.dataset.playSlow, { slow: true }));
    };
    const setProg = () => { const p = Math.round(pos / queue.length * 100); root.querySelector(".sp-prog i").style.width = p + "%"; root.querySelector(".sp-prog").setAttribute("aria-valuenow", p); };
    const ITEM = id => C.items.get(id);

    function show() {
      setProg();
      if (pos >= queue.length) { finish(); return; }
      const s = queue[pos];
      phase = "ask"; sel = null; picked = []; foot.className = "sp-foot"; fb.innerHTML = "";
      main.disabled = true; main.textContent = "Prüfen";
      if (s.type === "intro") return showIntro(s);
      if (s.type === "match") return showMatch(s);
      if (s.type === "story") return showStory(s);
      if (s.type === "listenOrder" || s.type === "deOrder") return showOrder(s);
      return showChoice(s);
    }

    function showIntro(s) {
      const it = ITEM(s.item);
      if (it.kind === "letter") {
        bodyEl.innerHTML = `<p class="sp-kicker">Neuer Buchstabe</p><div class="sp-letter" lang="bg">${esc(it.L)} ${esc(it.l)}</div>
          <p class="sp-big">${esc(it.tr)}</p><p class="note sp-center">${esc(it.hint)}</p>
          <div class="sp-ex">${audioBtns(it.word, false)}<div>${bgLine(it.word)}<span class="sp-de">${esc(it.wordDe)}</span></div></div>`;
        V.say(it.word, { slow: slow() });
      } else {
        bodyEl.innerHTML = `<p class="sp-kicker">Neues Wort</p><div class="sp-intro">${audioBtns(it.bg, false)}${bgLine(it.bg)}<span class="sp-de">${esc(it.de)}</span></div>`;
        V.say(it.bg, { slow: slow() });
      }
      wire();
      main.disabled = false; main.textContent = "Weiter"; phase = "next";
    }

    const TITLES = { listenDe: "Was hörst du?", listenBg: "Welches Wort hörst du?", readDe: "Was bedeutet das?", deBg: "Wie sagt man das auf Bulgarisch?",
      listenMeaning: "Was bedeutet der Satz?", letterPick: "Welcher Buchstabe ist das?", letterSound: "Wie spricht man diesen Buchstaben?", firstLetter: "Mit welchem Buchstaben beginnt das Wort?", question: "Frage zur Geschichte" };
    function showChoice(s) {
      const bgOpts = ["listenBg", "deBg", "letterPick", "firstLetter"].includes(s.type);
      const listen = s.say && ["listenDe", "listenBg", "listenMeaning", "firstLetter"].includes(s.type);
      bodyEl.innerHTML = `<h2 class="sp-q">${TITLES[s.type]}</h2>
        ${listen ? audioBtns(s.say) : ""}
        ${s.prompt ? `<div class="sp-prompt ${s.type === "readDe" || s.type === "letterSound" ? "bg" : ""}" ${s.type === "readDe" || s.type === "letterSound" ? 'lang="bg"' : ""}>${s.type === "readDe" ? bgLine(s.prompt) : esc(s.prompt)}
          ${s.type === "readDe" ? `<button type="button" class="btn small" data-play="${esc(s.prompt)}">${icon("volume", { size: 16 })} Anhören</button>` : ""}</div>` : ""}
        ${s.hint ? `<p class="note sp-center">${esc(s.hint)}</p>` : ""}
        ${s.type === "question" ? `<button type="button" class="btn small sp-again" data-replay>${icon("headphones", { size: 16 })} Geschichte noch einmal hören</button>` : ""}
        <div class="sp-opts ${s.opts.every(o => o.length <= 3) ? "short" : ""}">${s.opts.map((o, i) => `<button type="button" class="sp-opt" data-opt="${i}" aria-pressed="false" ${bgOpts ? 'lang="bg"' : ""}><span class="sp-k">${i + 1}</span><span>${esc(o)}${bgOpts && s.type === "deBg" && cfg().translit ? `<small>${esc(translit(o))}</small>` : ""}</span></button>`).join("")}</div>`;
      wire();
      bodyEl.querySelector("[data-replay]") && (bodyEl.querySelector("[data-replay]").onclick = () => playStory(queue.find(x => x.type === "story")?.story));
      bodyEl.querySelectorAll("[data-opt]").forEach(b => b.onclick = () => {
        if (phase !== "ask") return;
        bodyEl.querySelectorAll("[data-opt]").forEach(x => x.setAttribute("aria-pressed", x === b));
        sel = s.opts[+b.dataset.opt]; main.disabled = false;
        if (s.speakOpts) V.say(sel, { slow: slow() });
      });
      if (listen) setTimeout(() => V.say(s.say, { slow: slow() }), 250);
    }

    function showOrder(s) {
      const tiles = shuffle(s.tiles.map((t, i) => ({ t, i })));
      const drawTiles = () => {
        bodyEl.querySelector(".sp-answer").innerHTML = picked.map(i => `<button type="button" class="sp-tile" data-back="${i}" lang="bg">${esc(tiles.find(x => x.i === i).t)}</button>`).join("") || `<span class="sp-ph">Tippe die Wörter in der richtigen Reihenfolge an</span>`;
        bodyEl.querySelector(".sp-bank").innerHTML = tiles.map(x => `<button type="button" class="sp-tile ${picked.includes(x.i) ? "used" : ""}" data-take="${x.i}" lang="bg" ${picked.includes(x.i) ? 'disabled aria-hidden="true"' : ""}>${esc(x.t)}</button>`).join("");
        bodyEl.querySelectorAll("[data-take]").forEach(b => b.onclick = () => { if (phase !== "ask") return; picked.push(+b.dataset.take); V.say(tiles.find(x => x.i === +b.dataset.take).t); drawTiles(); });
        bodyEl.querySelectorAll("[data-back]").forEach(b => b.onclick = () => { if (phase !== "ask") return; picked = picked.filter(i => i !== +b.dataset.back); drawTiles(); });
        main.disabled = !picked.length;
      };
      bodyEl.innerHTML = `<h2 class="sp-q">${s.type === "listenOrder" ? "Schreib auf, was du hörst" : "Übersetze den Satz"}</h2>
        ${s.say ? audioBtns(s.say) : `<div class="sp-prompt">${esc(s.prompt)}</div>`}
        <div class="sp-answer" aria-label="Deine Antwort"></div><div class="sp-bank" aria-label="Wörter"></div>`;
      wire(); drawTiles();
      sel = () => picked.map(i => tiles.find(x => x.i === i).t).join(" ");
      if (s.say) setTimeout(() => V.say(s.say, { slow: slow() }), 250);
    }

    function showMatch(s) {
      const left = shuffle(s.pairs), right = shuffle(s.pairs);
      let a = null, b = null, doneIds = new Set(), errs = 0;
      bodyEl.innerHTML = `<h2 class="sp-q">Finde die Paare</h2><div class="sp-match">
        <div>${left.map(x => `<button type="button" class="sp-opt" data-l="${esc(x.id)}" lang="bg"><span>${esc(x.bg)}</span></button>`).join("")}</div>
        <div>${right.map(x => `<button type="button" class="sp-opt" data-r="${esc(x.id)}"><span>${esc(x.de)}</span></button>`).join("")}</div></div>`;
      const check = () => {
        if (!a || !b) return;
        const la = bodyEl.querySelector(`[data-l="${CSS.escape(a)}"]`), rb = bodyEl.querySelector(`[data-r="${CSS.escape(b)}"]`);
        if (a === b) { doneIds.add(a); [la, rb].forEach(x => { x.classList.add("ok"); x.disabled = true; x.setAttribute("aria-pressed", "false"); }); if (cfg().sounds) V.tone(true); }
        else { errs++; [la, rb].forEach(x => { x.classList.add("bad"); setTimeout(() => { x.classList.remove("bad"); x.setAttribute("aria-pressed", "false"); }, 500); }); if (cfg().sounds) V.tone(false); }
        a = b = null;
        if (doneIds.size === s.pairs.length) { mistakes += errs ? 1 : 0; main.disabled = false; main.textContent = "Weiter"; phase = "next"; foot.className = "sp-foot ok"; fb.innerHTML = `<b>${errs ? "Geschafft!" : "Alle Paare richtig!"}</b>`; }
      };
      bodyEl.querySelectorAll("[data-l]").forEach(x => x.onclick = () => { bodyEl.querySelectorAll("[data-l]").forEach(y => !y.disabled && y.setAttribute("aria-pressed", y === x)); a = x.dataset.l; if (!s.letters) V.say(x.textContent, { slow: slow() }); check(); });
      bodyEl.querySelectorAll("[data-r]").forEach(x => x.onclick = () => { bodyEl.querySelectorAll("[data-r]").forEach(y => !y.disabled && y.setAttribute("aria-pressed", y === x)); b = x.dataset.r; check(); });
    }

    async function playStory(story) {
      if (!story) return;
      for (const [, bg] of story.lines) { if (!runner) return; await V.say(bg, { slow: slow() }); }
    }
    function showStory(s) {
      const st = s.story, focus = cfg().focus;
      storyLine = 0;
      const line = i => {
        const [who, bg, de] = st.lines[i];
        return `<div class="sp-line ${i % 2 ? "r" : ""}"><span class="sp-who">${esc(who)}</span>
          <div class="sp-bubble"><button type="button" class="sp-play sm" data-play="${esc(bg)}" aria-label="Anhören">${icon("volume", { size: 20 })}</button>
          <div class="sp-ltxt"><span class="sp-hide ${focus && V.hasVoice() ? "" : "shown"}" lang="bg">${esc(bg)}${cfg().translit ? `<small>${esc(translit(bg))}</small>` : ""}</span>
          <span class="sp-tl" hidden>${esc(de)}</span>
          <span class="sp-lbtns">${focus && V.hasVoice() ? `<button type="button" class="linkbtn" data-reveal>Text</button>` : ""}<button type="button" class="linkbtn" data-trans>Übersetzung</button></span></div></div></div>`;
      };
      const render = () => {
        bodyEl.innerHTML = `<p class="sp-kicker">Geschichte</p><h2 class="sp-q">${esc(st.title)}</h2><p class="note sp-center">${focus ? "Hör erst nur zu. Text und Übersetzung kannst du einblenden." : "Hör zu und lies mit."}</p>
          <div class="sp-story">${st.lines.slice(0, storyLine + 1).map((_, i) => line(i)).join("")}</div>`;
        wire();
        bodyEl.querySelectorAll("[data-reveal]").forEach(b => b.onclick = () => { b.closest(".sp-ltxt").querySelector(".sp-hide").classList.add("shown"); b.remove(); });
        bodyEl.querySelectorAll("[data-trans]").forEach(b => b.onclick = () => { const t = b.closest(".sp-ltxt").querySelector(".sp-tl"); t.hidden = !t.hidden; });
        bodyEl.querySelector(".sp-line:last-child")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        V.say(st.lines[storyLine][1], { slow: slow() });
        main.disabled = false; phase = "next";
        main.textContent = storyLine < st.lines.length - 1 ? "Weiter" : "Zu den Fragen";
      };
      render();
      s.nextLine = () => { if (storyLine < st.lines.length - 1) { storyLine++; render(); return true; } return false; };
    }

    function evaluate() {
      const s = queue[pos];
      const answer = typeof sel === "function" ? sel() : sel;
      const ok = s.answers ? s.answers.includes(norm(answer)) : answer === s.answer;
      if (s.item && !first.has(s.item)) first.set(s.item, ok);
      if (s.type === "question" && !qFirst.has(s.qid)) qFirst.set(s.qid, ok);
      if (!ok) { mistakes++; queue.push({ ...s, tiles: s.tiles ? shuffle(s.tiles) : s.tiles }); }
      if (cfg().sounds) V.tone(ok);
      bodyEl.querySelectorAll("[data-opt]").forEach(b => { const o = s.opts[+b.dataset.opt]; if (o === s.answer) b.classList.add("ok"); else if (b.getAttribute("aria-pressed") === "true") b.classList.add("bad"); b.disabled = true; });
      const it = s.item ? ITEM(s.item) : null;
      const info = it && it.kind !== "letter" ? `<div class="sp-sol"><button type="button" class="sp-play sm" data-play="${esc(it.bg)}" aria-label="Anhören">${icon("volume", { size: 18 })}</button><div>${bgLine(it.bg)}<span class="sp-de">${esc(it.de)}</span></div></div>`
        : it ? `<div class="sp-sol"><div><span class="sp-bg">${esc(it.L)} = ${esc(it.tr)}</span><span class="sp-de">${esc(it.word)} – ${esc(it.wordDe)}</span></div></div>` : "";
      foot.className = "sp-foot " + (ok ? "ok" : "bad");
      fb.innerHTML = `<b>${ok ? ["Richtig!", "Super!", "Genau!", "Sehr gut!"][Math.floor(Math.random() * 4)] : "Nicht ganz."}</b>${!ok && s.type !== "question" && !info ? `<p>Richtig: <span lang="bg">${esc(s.answer)}</span></p>` : !ok && s.type === "question" ? `<p>Richtig: ${esc(s.answer)}</p>` : ""}${info}`;
      fb.querySelectorAll("[data-play]").forEach(b => b.onclick = () => V.say(b.dataset.play, { slow: slow() }));
      if (it && it.kind !== "letter" && (s.type === "deBg" || s.type === "deOrder" || s.type === "readDe" || !ok)) V.say(it.bg, { slow: slow() });
      main.textContent = "Weiter"; main.disabled = false; phase = "next";
    }

    main.onclick = () => {
      if (finished) { close(); return; }
      const s = queue[pos];
      if (phase === "ask") { evaluate(); main.focus(); return; }
      if (s?.type === "story" && s.nextLine()) return;
      pos++; show();
    };

    async function finish() {
      finished = true;
      V.stop();
      const d = today(), p = prog();
      const xp = meta.kind === "lesson" ? (meta.lesson.type === "story" ? 15 : 10 + (mistakes ? 0 : 5)) : 10;
      const items = { ...p.items };
      for (const [id, ok] of first) items[id] = grade(items[id], ok, d);
      // Tages-XP der letzten 400 Tage behalten (reicht für Serie und Rückblick, das Dokument wächst nicht endlos)
      const cut = plusDays(d, -400);
      const days = Object.fromEntries(Object.entries({ ...p.days, [d]: (p.days[d] || 0) + xp }).filter(([k]) => k >= cut));
      const done = { ...p.done };
      if (meta.lesson) done[meta.lesson.key] = (done[meta.lesson.key] || 0) + 1;
      const next = { xp: p.xp + xp, days, done, items };
      const results = [...first.values(), ...qFirst.values()], graded = results.length, right = results.filter(Boolean).length;
      try { await save({ [LANG]: next }); } catch (e) { ctx.toast("Speichern fehlgeschlagen. Ist die Verbindung da?", { error: true }); }
      const streak = streakOf(days, d), c2 = cfg(), goalHit = (p.days[d] || 0) < c2.goal && days[d] >= c2.goal;
      const nl = meta.kind === "lesson" ? nextLesson(C, { ...p, done }) : null;
      root.querySelector(".sp-prog i").style.width = "100%";
      foot.className = "sp-foot";
      fb.innerHTML = "";
      bodyEl.innerHTML = `<div class="sp-done"><div class="sp-done-ic">${icon("check", { size: 44, stroke: 3 })}</div>
        <h2>${meta.kind === "lesson" ? "Lektion geschafft!" : meta.kind === "listen" ? "Hörtraining geschafft!" : "Wiederholung geschafft!"}</h2>
        ${goalHit ? `<p class="sp-goal">Tagesziel erreicht!</p>` : ""}
        <div class="stats"><div><b class="num">+${xp}</b><span>XP</span></div><div><b class="num">${graded ? Math.round(right / graded * 100) : 100} %</b><span>Genauigkeit</span></div><div><b class="num">${streak}</b><span>${streak === 1 ? "Tag" : "Tage"} Serie</span></div></div>
        ${nl ? `<button type="button" class="btn sp-nextl" data-next>Nächste Lektion: ${esc(lessonTitle(nl))}</button>` : ""}</div>`;
      bodyEl.querySelector("[data-next]") && (bodyEl.querySelector("[data-next]").onclick = () => { close(); startLesson(nl); });
      main.textContent = "Fertig"; main.disabled = false;
      if (c2.sounds) V.tone(true);
    }

    show();
  }

  return () => { unsub(); stopVoices(); if (runner) { V.stop(); runner.remove(); document.body.classList.remove("sp-locked"); runner = null; } };
}

/* ---------- Kachel auf „Heute“ ---------- */
export const widgets = {
  "sprachen-heute"(el, ctx) {
    ensureCss();
    el.innerHTML = `<div class="empty">Lade …</div>`;
    return subscribe(() => {
      const p = prog(), c = cfg(), d = today(), xp = p.days[d] || 0, streak = streakOf(p.days, d), next = nextLesson(C, p);
      const pct = Math.min(100, Math.round(xp / c.goal * 100));
      el.innerHTML = `<div class="ringline"><div class="ring" style="--p:${pct};--rc:var(--accent)" aria-hidden="true"><span>${pct} %</span></div>
          <div><b>${xp} von ${c.goal} XP</b><span>${streak ? `${streak} ${streak === 1 ? "Tag" : "Tage"} Serie` : "Heute schon geübt?"}</span></div></div>
        <a class="btn block" href="#sprachen">${next ? `${p.xp ? "Weiterlernen" : "Loslegen"}: ${esc(unitOf(next.unit).title)}` : "Wiederholen"}</a>`;
    });
  }
};
