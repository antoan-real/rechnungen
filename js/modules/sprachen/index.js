// Sprachen: Bulgarisch lernen auf einem Lernpfad aus Abschnitten, Einheiten und kurzen Lektionen, mit Schwerpunkt
// Hören und Verstehen. Echte Sprachaufnahmen (ton.js), Einstufung beim Start, Einheiten/Abschnitte überspringen,
// Gespräche mit eingestreuten Fragen. Ansichten: Lernen · Üben · Wörter · Profil (mit Einstellungen). Englisch folgt.
// Daten: settings/sprachen (siehe ../sprachen-core.js), Inhalte: ./kurs-bg*.js
import { esc, confirmBox, openSheet, scrollRoot } from "../../core/ui.js";
import { icon } from "../../core/icons.js";
import { watchDoc, put, merge, increment } from "../../core/data.js";
import { today } from "../../core/dates.js";
import { cfgOf, progOf, grade, streakOf, plusDays, DEFAULT_CFG } from "../sprachen-core.js";
import { KURS_BG, SPEAKERS } from "./kurs-bg.js";
import * as L from "./lektionen.js";
import * as T from "./ton.js";
import { figure, narrator, flagBg, flagEn } from "./figuren.js";

const C = L.prepare(KURS_BG, SPEAKERS);
const LANG = "bg";
const genderOf = who => SPEAKERS[who] || "w";
// Stimme einer Gesprächszeile über ihren Text (für Antwortmöglichkeiten aus anderen Gesprächen)
const LINE_VOICE = new Map([...C.items.values()].filter(x => x.kind === "line").map(x => [x.bg, x.voice]));

function ensureCss() {
  if (!document.getElementById("sp-font")) {
    const f = document.createElement("link"); f.id = "sp-font"; f.rel = "stylesheet";
    f.href = "https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap";
    document.head.appendChild(f);
  }
  if (document.getElementById("sp-css")) return;
  const l = document.createElement("link"); l.id = "sp-css"; l.rel = "stylesheet";
  l.href = new URL("./sprachen.css", import.meta.url).href;
  document.head.appendChild(l);
}

/* ---------- gemeinsamer Datenstand ---------- */
let doc = null, stopWatch = null;
const subs = new Set();
function subscribe(fn) {
  subs.add(fn);
  if (!stopWatch) stopWatch = watchDoc("settings", "sprachen", d => { doc = d || {}; subs.forEach(f => f()); });
  else if (doc) fn();
  return () => { subs.delete(fn); if (!subs.size) { stopWatch(); stopWatch = null; doc = null; } };
}
const cfg = () => cfgOf(doc);
const prog = () => progOf(doc, LANG);
async function save(patch) {
  doc = { ...(doc || {}), ...patch, updated: Date.now() };
  subs.forEach(f => f());
  await put("settings", "sprachen", doc);
}
const saveCfg = p => save({ cfg: { ...cfg(), ...p } }).catch(() => {});
/** Lektion speichern: lokal sofort, in der Cloud nur die Änderungen (XP und Tages-XP als Zähler), damit ein Gerät mit
 *  älterem Stand keine Lerntage eines anderen Geräts überschreibt. */
async function saveLesson(day, xp, local, items, changed, extra) {
  doc = { ...(doc || {}), [LANG]: { ...prog(), ...local }, ...extra, updated: Date.now() };
  subs.forEach(f => f());
  const its = Object.fromEntries(changed.filter(id => items[id]).map(id => [id, items[id]]));
  await merge("settings", "sprachen", { [LANG]: { xp: increment(xp), days: { [day]: increment(xp) }, done: local.done, items: its }, ...extra, updated: Date.now() });
}

const wordsLearned = p => [...C.items.values()].filter(it => it.kind === "word" && p.items[it.id]?.n > 0).length;
const unitOf = id => L.unitById(C, id);
const lessonTitle = l => `${unitOf(l.unit).title}: ${l.title}`;
const unitDone = (u, p) => u.lessons.every(l => p.done[l.key]);
/** Lektionen bestimmter Einheiten als erledigt markieren (Überspringen, Einstufung) */
function markDone(unitIds, extra = {}) {
  const p = prog(), done = { ...p.done };
  for (const u of C.units) if (unitIds.includes(u.id)) for (const l of u.lessons) done[l.key] ||= 1;
  return save({ [LANG]: { ...p, done }, ...extra });
}
const LEVELS = [
  ["Ich fange ganz neu an", "Mit dem Alphabet beginnen", []],
  ["Ich kann Kyrillisch lesen", "Alphabet überspringen", ["abc"]],
  ["Ich kenne ein paar Wörter", "Begrüßen, Vorstellen und Zahlen überspringen", ["abc", "hallo", "ich", "zahlen"]],
  ["Ich kann einfache Gespräche führen", "Mit Abschnitt 2 „Alltag“ beginnen", C.sections[0].units.map(u => u.id)],
  ["Ich komme im Alltag gut zurecht", "Mit Abschnitt 3 „Gespräche“ beginnen", [...C.sections[0].units, ...C.sections[1].units].map(u => u.id)]
];
const PLACEMENT_GROUPS = [["abc"], ["hallo", "ich", "zahlen"], C.sections[0].units.slice(4).map(u => u.id), C.sections[1].units.map(u => u.id), C.sections[2].units.map(u => u.id)];

/** Zeit bis Mitternacht als h:mm:ss */
function countdown() {
  const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((m - n) / 1000)), h = Math.floor(s / 3600), mi = Math.floor(s / 60) % 60, se = s % 60;
  return `${h}:${String(mi).padStart(2, "0")}:${String(se).padStart(2, "0")}`;
}
const AVATARS = ["Тони", "Ани", "Мила", "Боби", "Мария", "Елена", "Иван", "Георги", "Мама", "Татко", "Баба", "Дядо"];
/** Längste Serie aus den Tagen mit XP */
function longestStreak(days) {
  let best = 0, run = 0, prev = null;
  for (const d of Object.keys(days || {}).filter(k => days[k] > 0).sort()) { run = prev && plusDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}
/** Niveau nach Fortschritt im Kurs */
function levelOf(p) {
  const idx = (L.nextLesson(C, p)?.index ?? C.lessons.length);
  const sec = C.sections.findLast(sec => sec.units[0].lessons[0].index <= idx) || C.sections[0];
  return idx >= C.lessons.length ? "A2 geschafft" : `${sec.level} · Abschnitt ${sec.index + 1}`;
}
const bubble = (inner, cls = "") => `<div class="sp-bubble ${cls}">${inner}</div>`;
const playBtn = (text, voice, big = false) => `<button type="button" class="sp-play ${big ? "big" : ""}" data-play="${esc(text)}" data-voice="${voice || ""}" aria-label="Anhören">${icon("volume", { size: big ? 30 : 20 })}</button>`;
const slowBtn = (text, voice) => `<button type="button" class="sp-slow" data-slow="${esc(text)}" data-voice="${voice || ""}" aria-label="Langsam anhören">${icon("turtle", { size: 26, stroke: 2 })}</button>`;

/* ---------- Ansicht ---------- */
export function mount(el, ctx) {
  ensureCss();
  let tab = sessionStorage.getItem("sp-tab") || "lernen", search = "", runner = null, scrolled = false;
  const unsub = subscribe(() => { if (!runner) draw(); });
  el.innerHTML = `<div class="empty">Lade …</div>`;

  function draw() {
    const p = prog(), c = cfg(), d = today();
    const y = scrollRoot().scrollTop;
    if (!c.placed) { drawOnboarding(); return; }
    const xpToday = p.days[d] || 0, streak = streakOf(p.days, d), pct = Math.min(100, Math.round(xpToday / c.goal * 100));
    if (tab === "einst") tab = "profil";
    const av = c.avatar || "Тони";
    el.innerHTML = `<div class="sp">
      <div class="sp-topbar">
        <button type="button" class="sp-tb lang" data-lang aria-label="Sprache: Bulgarisch. Wechseln">${flagBg(30)}${icon("chevron-down", { size: 14 })}</button>
        <button type="button" class="sp-tb fire ${streak ? "on" : ""}" data-streak aria-label="Serie: ${streak} Tage">${icon("flame", { size: 24, fill: !!streak })}<b>${streak}</b></button>
        <button type="button" class="sp-tb xp" data-tab="profil" aria-label="${p.xp} XP">${icon("zap", { size: 24, fill: true })}<b>${p.xp}</b></button>
        <button type="button" class="sp-tb goal" data-streak aria-label="Tagesziel ${xpToday} von ${c.goal} XP"><i class="sp-mini-ring" style="--p:${pct}"></i><b>${xpToday}/${c.goal}</b></button>
        <button type="button" class="sp-tb me" data-tab="profil" aria-label="Mein Profil">${figure(av, genderOf(av), 38)}</button>
      ${!xpToday && streak ? `<div class="sp-warn" role="status">${icon("flame", { size: 30, fill: true })}<div><b>Deine ${streak}-Tage-Serie endet in <span class="sp-cd" data-cd>${countdown()}</span></b><small>Eine Lektion reicht, um sie zu verlängern.</small></div><button type="button" class="sp-btn small" data-go>Los</button></div>` : ""}
      </div>
      <div class="sp-tabs" role="tablist">${[["lernen", "Lernen", "star"], ["ueben", "Üben", "dumbbell"], ["woerter", "Wörter", "book"], ["profil", "Profil", "user"]]
        .map(([id, t, ic]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${tab === id}">${icon(ic, { size: 18 })}<span>${t}</span></button>`).join("")}</div>
      <div id="sp-body"></div></div>`;
    el.querySelector("[data-lang]").onclick = chooseLang;
    el.querySelectorAll("[data-streak]").forEach(b => b.onclick = showStreak);
    el.querySelector("[data-go]") && (el.querySelector("[data-go]").onclick = () => { T.unlock(); const n = L.nextLesson(C, prog()); n ? startLesson(n) : run(L.buildReview(C, prog(), cfg(), today()), { kind: "review", title: "Wiederholen" }); });
    el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; sessionStorage.setItem("sp-tab", tab); scrolled = true; draw(); window.scrollTo(0, 0); });
    const body = el.querySelector("#sp-body");
    if (tab === "lernen") drawPath(body, p, c);
    else if (tab === "ueben") drawPractice(body, p, c, d);
    else if (tab === "woerter") drawWords(body, p, c);
    else drawProfile(body, p, c, d);
    if (tab === "lernen" && !scrolled) { scrolled = true; requestAnimationFrame(() => el.querySelector(".sp-node.cur")?.scrollIntoView({ block: "center" })); }
    else scrollRoot().scrollTo(0, y);
    wirePlay(el);
  }

  function chooseLang() {
    const p = prog(), done = Object.keys(p.done).length;
    openSheet((s, close) => {
      s.classList.add("sp", "sp-sheet");
      s.innerHTML = `<div class="sheet-head"><h3>Meine Sprachen</h3><button type="button" class="btn icon ghost" data-x aria-label="Schließen">${icon("x")}</button></div>
        <div class="sp-langs">
          <button type="button" class="sp-card sp-langc on" data-close>${flagBg(44)}<span class="sp-level-t"><b>Bulgarisch</b><small>${levelOf(p)} · ${p.xp} XP · ${done}/${C.lessons.length} Lektionen</small></span>${icon("check", { size: 22, stroke: 3 })}</button>
          <div class="sp-card sp-langc soon">${flagEn(44)}<span class="sp-level-t"><b>Englisch</b><small>Kurs in Arbeit, kommt bald</small></span><span class="sp-pill">bald</span></div>
        </div>
        <p class="note">Jede Sprache hat ihren eigenen Lernpfad, eigene XP und eigenen Lernstand. Deine Serie zählt für alle Sprachen zusammen.</p>`;
      s.querySelector("[data-x]").onclick = close; s.querySelector("[data-close]").onclick = close;
    }, { label: "Meine Sprachen" });
  }

  function showStreak() {
    const p = prog(), c = cfg(), d = today(), streak = streakOf(p.days, d), best = longestStreak(p.days), xp = p.days[d] || 0;
    // Kalender: die letzten 5 Wochen, Montag zuerst
    const dt = new Date(); const back = (dt.getDay() + 6) % 7 + 28;
    const cells = Array.from({ length: back + 1 }, (_, i) => plusDays(d, i - back));
    openSheet((s, close) => {
      s.classList.add("sp", "sp-sheet");
      s.innerHTML = `<div class="sheet-head"><h3>Serie</h3><button type="button" class="btn icon ghost" data-x aria-label="Schließen">${icon("x")}</button></div>
        <div class="sp-streak-hero"><span class="sp-streak-big">${icon("flame", { size: 56, fill: true })}<b>${streak}</b></span>
          <div><b>${streak === 1 ? "1 Tag" : `${streak} Tage`} in Folge</b><small>${p.days[d] ? "Heute schon geschafft!" : streak ? "Mach heute eine Lektion, damit die Serie hält." : "Starte heute deine Serie."}</small></div></div>
        <div class="sp-goalcard"><span>Tagesziel</span><div class="sp-bar"><i style="width:${Math.min(100, Math.round(xp / c.goal * 100))}%;background:var(--ok-c)"></i></div><b>${xp} / ${c.goal} XP</b></div>
        <div class="sp-cal" role="img" aria-label="Lerntage der letzten Wochen">${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map(x => `<span class="h">${x}</span>`).join("")}
          ${cells.map(x => `<span class="${p.days[x] ? "on" : ""} ${x === d ? "today" : ""}">${+x.slice(8)}</span>`).join("")}</div>
        <div class="sp-stats2"><div><b>${best}</b><span>Längste Serie</span></div><div><b>${Object.keys(p.days).length}</b><span>Lerntage</span></div></div>`;
      s.querySelector("[data-x]").onclick = close;
    }, { label: "Serie" });
  }

  /* ----- Einstufung beim ersten Start ----- */
  function drawOnboarding() {
    el.innerHTML = `<div class="sp sp-onb">
      <div class="sp-onb-hero">${figure("Мила", "w", 112)}${bubble(`<b lang="bg">Здравей!</b><span>Wie gut kannst du schon Bulgarisch?</span>`, "left")}</div>
      <div class="sp-levels">${LEVELS.map(([t, sub], i) => `<button type="button" class="sp-card sp-level" data-level="${i}">
        <span class="sp-bars" aria-hidden="true">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= i + 1 ? "on" : ""}"></i>`).join("")}</span>
        <span class="sp-level-t"><b>${t}</b><small>${sub}</small></span></button>`).join("")}</div>
      <button type="button" class="sp-btn ghost block" data-placement>${icon("target", { size: 20 })} Lieber einen Einstufungstest machen</button>
      <p class="note sp-center">Du kannst später jederzeit Einheiten oder ganze Abschnitte überspringen.</p></div>`;
    el.querySelectorAll("[data-level]").forEach(b => b.onclick = () => {
      const [, , skip] = LEVELS[+b.dataset.level];
      markDone(skip, { cfg: { ...cfg(), placed: true } }).catch(() => {});
      ctx.toast(skip.length ? `${skip.length} ${skip.length === 1 ? "Einheit" : "Einheiten"} übersprungen. Viel Spaß!` : "Los geht’s mit dem Alphabet!");
    });
    el.querySelector("[data-placement]").onclick = () => { T.unlock(); run(PLACEMENT_GROUPS.flatMap(g => L.buildTest(C, g, cfg(), 4)), { kind: "placement", title: "Einstufungstest" }); };
  }

  /* ----- Lernpfad ----- */
  function drawPath(body, p, c) {
    const next = L.nextLesson(C, p), nextIdx = next ? next.index : C.lessons.length;
    body.innerHTML = C.sections.map(sec => {
      const lessons = sec.units.flatMap(u => u.lessons), done = lessons.filter(l => p.done[l.key]).length;
      const reached = sec.units[0].lessons[0].index <= nextIdx, finished = done === lessons.length;
      return `<section class="sp-section">
        <div class="sp-sec-card ${reached ? "" : "ahead"}">
          <div class="sp-sec-top"><span class="sp-kick">Abschnitt ${sec.index + 1} · ${esc(sec.level)}</span>${finished ? `<span class="sp-pill ok">${icon("check", { size: 14, stroke: 3 })} geschafft</span>` : ""}</div>
          <h2>${esc(sec.title)}</h2><p>${esc(sec.sub)}</p>
          <div class="sp-bar"><i style="width:${Math.round(done / lessons.length * 100)}%"></i></div><small>${done} von ${lessons.length} Lektionen</small>
          ${!reached ? `<button type="button" class="sp-btn small" data-jump="${sec.id}">${icon("fast-forward", { size: 16 })} Hierher springen</button>` : ""}
        </div>
        ${sec.units.map(u => unitHtml(u, p, nextIdx)).join("")}
      </section>`;
    }).join("") + `<div class="sp-end">${figure("Баба", "w", 90)}<p>Weitere Abschnitte kommen nach und nach dazu.</p></div>`;
    body.querySelectorAll("[data-start]").forEach(b => b.onclick = () => {
      const l = C.lessons.find(x => x.key === b.dataset.start);
      T.unlock();
      if (l.index > nextIdx) confirmBox("Diese Lektion ist noch gesperrt. Trotzdem starten?", "Starten", () => startLesson(l));
      else startLesson(l);
    });
    body.querySelectorAll("[data-tips]").forEach(b => b.onclick = () => showTips(unitOf(b.dataset.tips)));
    body.querySelectorAll("[data-skip]").forEach(b => b.onclick = () => skipUnit(unitOf(b.dataset.skip)));
    body.querySelectorAll("[data-jump]").forEach(b => b.onclick = () => jumpSection(C.sections.find(s => s.id === b.dataset.jump)));
  }

  function unitHtml(u, p, nextIdx) {
    const done = unitDone(u, p);
    const cast = (u.dialogs || [])[0]?.lines?.[0]?.[0] || (u.no % 2 ? "Мила" : "Боби");
    const pattern = [0, 48, 72, 48, 0, -48, -72, -48];
    return `<div class="sp-unit" style="--u:${u.color}">
      <div class="sp-banner">
        <div class="sp-banner-t"><span class="sp-kick">Einheit ${u.no}</span><h3>${esc(u.title)}</h3><small>${esc(u.sub)}</small></div>
        <div class="sp-banner-b">
          <button type="button" class="sp-bbtn" data-tips="${u.id}">${icon("book", { size: 18 })}<span>Tipps</span></button>
          ${done ? "" : `<button type="button" class="sp-bbtn" data-skip="${u.id}" aria-label="Einheit überspringen" title="Einheit überspringen">${icon("fast-forward", { size: 18 })}</button>`}
        </div>
      </div>
      <div class="sp-path">
        <div class="sp-mascot ${u.no % 2 ? "r" : "l"}">${figure(cast, genderOf(cast), 96)}</div>
        ${u.lessons.map((l, i) => {
          const st = p.done[l.key] ? "done" : l.index === nextIdx ? "cur" : l.index > nextIdx ? "lock" : "open";
          const ic = st === "lock" ? icon("lock", { size: 24 }) : st === "done" ? icon("check", { size: 30, stroke: 3.2 })
            : l.type === "dialog" ? icon("message-circle", { size: 28 }) : l.type === "sentences" ? icon("headphones", { size: 28 }) : l.type === "mix" ? icon("trophy", { size: 28 })
            : l.type === "letters" ? `<span class="sp-abc">${esc(l.title.split(" ")[0])}</span>` : icon("star", { size: 28, fill: true });
          return `<div class="sp-node-wrap" style="--x:${pattern[i % 8]}px">
            ${st === "cur" ? `<span class="sp-start">${p.done[l.key] ? "Nochmal" : l.index ? "Weiter" : "Start"}</span>` : ""}
            <button type="button" class="sp-node ${st} ${l.type}" data-start="${l.key}" aria-label="${esc(l.title)}${st === "done" ? ", geschafft" : st === "lock" ? ", gesperrt" : ""}">${ic}</button>
            <span class="sp-node-l">${esc(l.title)}</span></div>`;
        }).join("")}
      </div></div>`;
  }

  function showTips(u) {
    const words = (u.words || []).slice(0, 14), sents = (u.sentences || []).slice(0, 5);
    openSheet((s, close) => {
      s.classList.add("sp-sheet", "sp");
      s.innerHTML = `<div class="sheet-head"><h3>${esc(u.title)}</h3><button type="button" class="btn icon ghost" data-x aria-label="Schließen">${icon("x")}</button></div>
        ${(u.tips || []).map(([h, t]) => `<div class="card sp-tip"><b>${esc(h)}</b><p>${esc(t)}</p></div>`).join("")}
        ${sents.length ? `<h2 class="sec-h">Wichtige Sätze</h2><div class="list">${sents.map(([bg, de]) => `<div class="cell">${playBtn(bg)}<span class="c-main"><span lang="bg">${esc(bg)}</span><small>${esc(de)}</small></span></div>`).join("")}</div>` : ""}
        ${words.length ? `<h2 class="sec-h">Wörter</h2><div class="list">${words.map(([bg, de]) => `<div class="cell">${playBtn(bg)}<span class="c-main"><span lang="bg">${esc(bg)}</span><small>${cfg().translit ? esc(L.translit(bg)) + " · " : ""}${esc(de)}</small></span></div>`).join("")}</div>` : ""}
        ${u.groups ? `<div class="sp-abc-grid">${u.groups.flat().map(([Lt, tr, , w, de]) => `<button type="button" class="sp-card" data-play="${esc(w)}" title="${esc(w)} = ${esc(de)}"><b lang="bg">${Lt} ${Lt.toLowerCase()}</b><small>${tr}</small></button>`).join("")}</div>` : ""}`;
      s.querySelector("[data-x]").onclick = close;
      wirePlay(s);
    }, { label: `Tipps: ${u.title}` });
  }

  function skipUnit(u) {
    openSheet((s, close) => {
      s.classList.add("sp", "sp-sheet");
      s.innerHTML = `<div class="sheet-head"><h3>Einheit ${u.no} überspringen?</h3><button type="button" class="btn icon ghost" data-x aria-label="Schließen">${icon("x")}</button></div>
        <p class="note">Mit einem kurzen Test (10 Fragen) prüfst du, ob du „${esc(u.title)}“ schon kannst. Oder du überspringst direkt.</p>
        <button type="button" class="sp-btn block" data-test>${icon("target", { size: 20 })} Kurzen Test machen</button>
        <button type="button" class="sp-btn ghost block" data-direct>Ohne Test überspringen</button>`;
      s.querySelector("[data-x]").onclick = close;
      s.querySelector("[data-test]").onclick = () => { close(); T.unlock(); run(L.buildTest(C, [u.id], cfg(), 10), { kind: "test", title: `Test: ${u.title}`, units: [u.id] }); };
      s.querySelector("[data-direct]").onclick = () => { close(); markDone([u.id]).catch(() => {}); ctx.toast(`„${u.title}“ übersprungen.`); };
    }, { label: "Einheit überspringen" });
  }
  function jumpSection(sec) {
    const before = C.sections.slice(0, sec.index).flatMap(s => s.units).map(u => u.id);
    openSheet((s, close) => {
      s.classList.add("sp", "sp-sheet");
      s.innerHTML = `<div class="sheet-head"><h3>Zu Abschnitt ${sec.index + 1} springen?</h3><button type="button" class="btn icon ghost" data-x aria-label="Schließen">${icon("x")}</button></div>
        <p class="note">Alle Einheiten davor werden als geschafft markiert. Der Test hat 15 Fragen aus allen übersprungenen Einheiten.</p>
        <button type="button" class="sp-btn block" data-test>${icon("target", { size: 20 })} Test machen</button>
        <button type="button" class="sp-btn ghost block" data-direct>Ohne Test springen</button>`;
      s.querySelector("[data-x]").onclick = close;
      s.querySelector("[data-test]").onclick = () => { close(); T.unlock(); run(L.buildTest(C, before, cfg(), 15), { kind: "test", title: `Sprung zu „${sec.title}“`, units: before }); };
      s.querySelector("[data-direct]").onclick = () => { close(); markDone(before).catch(() => {}); ctx.toast(`Willkommen in Abschnitt ${sec.index + 1}!`); scrolled = false; };
    }, { label: "Abschnitt springen" });
  }

  /* ----- Üben ----- */
  function drawPractice(body, p, c, d) {
    const due = L.dueCount(C, p, d), canListen = L.listenableCount(C, p) >= 4;
    const dialogs = C.lessons.filter(l => l.type === "dialog" && p.done[l.key]);
    const weak = [...C.items.values()].filter(it => p.items[it.id]?.w > 0);
    const card = (attr, ic, color, t, sub, on = true, badge = "") => `<button type="button" class="sp-card sp-prac" ${attr} ${on ? "" : "disabled"} style="--u:${color}">
      <span class="sp-prac-ic">${icon(ic, { size: 26 })}</span><span class="sp-level-t"><b>${t}${badge}</b><small>${sub}</small></span>${icon("chevron-right", { size: 20 })}</button>`;
    body.innerHTML = `<div class="sp-prac-hero">${figure("Боби", "m", 92)}${bubble(`<span>${p.xp ? "Üben macht den Meister. Was darf’s sein?" : "Hier übst du, was du schon gelernt hast. Fang mit einer Lektion an!"}</span>`, "left")}</div>
      <div class="sp-pracs">
        ${card("data-review", "refresh", "#2563EB", "Wiederholen", due ? `${due} Wörter und Sätze sind fällig` : "Festigt, was du gelernt hast", !!p.xp, due ? ` <span class="sp-badge">${due}</span>` : "")}
        ${card("data-listen", "headphones", "#7C3AED", "Hörtraining", "Nur hören und verstehen, ohne Lesen", canListen)}
        ${card("data-talk", "message-circle", "#DB2777", "Gespräch anhören", dialogs.length ? `${dialogs.length} Gespräche freigeschaltet` : "Schalte Gespräche im Lernpfad frei", !!dialogs.length)}
        ${card("data-weak", "target", "#EA580C", "Fehler üben", weak.length ? `${weak.length} Einträge, die mal falsch waren` : "Noch keine Fehler – stark!", weak.length >= 3)}
        ${card("data-place", "trophy", "#16A34A", "Einstufungstest", "Prüfe dein Niveau und überspringe, was du kannst")}
      </div>`;
    body.querySelector("[data-review]").onclick = () => { T.unlock(); run(L.buildReview(C, prog(), cfg(), today()), { kind: "review", title: "Wiederholen" }); };
    body.querySelector("[data-listen]").onclick = () => { T.unlock(); run(L.buildListening(C, prog(), cfg()), { kind: "listen", title: "Hörtraining" }); };
    body.querySelector("[data-talk]").onclick = () => { T.unlock(); const l = dialogs[Math.floor(Math.random() * dialogs.length)]; run(L.buildLesson(C, l, cfg()), { kind: "practice", title: lessonTitle(l) }); };
    body.querySelector("[data-weak]").onclick = () => { T.unlock(); run(L.shuffle(weak).sort((a, b) => p.items[b.id].w - p.items[a.id].w).slice(0, 12).map(it => L.questionFor(C, it, cfg())), { kind: "review", title: "Fehler üben" }); };
    body.querySelector("[data-place]").onclick = () => { T.unlock(); run(PLACEMENT_GROUPS.flatMap(g => L.buildTest(C, g, cfg(), 4)), { kind: "placement", title: "Einstufungstest" }); };
  }

  /* ----- Wörter ----- */
  function drawWords(body, p, c) {
    const q = search.trim().toLowerCase();
    const strength = it => { const s = p.items[it.id]; if (!s?.n) return `<span class="sp-new">neu</span>`; return `<span class="sp-dots" role="img" aria-label="Lernstand ${s.b} von 6">${[1, 2, 3, 4, 5, 6].map(k => `<i class="${s.b >= k ? "on" : ""}"></i>`).join("")}</span>`; };
    const all = [...C.items.values()].filter(it => it.kind !== "line");
    const learned = all.filter(it => p.items[it.id]?.n > 0).length;
    body.innerHTML = `<input class="input sp-search" type="search" placeholder="Suchen: Bulgarisch, Umschrift oder Deutsch" value="${esc(search)}" aria-label="Wörter suchen">
      <p class="sec-f" style="padding-top:8px">${learned} von ${all.length} Wörtern, Sätzen und Buchstaben gelernt. Tippe zum Anhören.</p>
      ${C.units.map(u => {
        const its = all.filter(it => it.unit === u.id).filter(it => !q || [it.bg, it.de, it.L, it.tr, it.word, it.wordDe, it.bg && L.translit(it.bg)].some(x => x && x.toLowerCase().includes(q)));
        if (!its.length) return "";
        return `<section class="grp"><h2 class="sec-h"><span>${u.no}. ${esc(u.title)}</span></h2><div class="list">${its.map(it => {
          const bg = it.kind === "letter" ? `${it.L} ${it.l}` : it.bg, sayTxt = it.kind === "letter" ? it.word : it.bg;
          const sub = it.kind === "letter" ? `${esc(it.tr)} · ${esc(it.word)} = ${esc(it.wordDe)}` : `${c.translit ? esc(L.translit(it.bg)) + " · " : ""}${esc(it.de)}`;
          return `<button type="button" class="cell" data-play="${esc(sayTxt)}" data-voice="${it.voice}"><span class="sp-say" style="--u:${u.color}">${icon("volume", { size: 18 })}</span><span class="c-main"><span lang="bg">${esc(bg)}</span><small>${sub}</small></span><span class="c-val">${strength(it)}</span></button>`;
        }).join("")}</div></section>`;
      }).join("") || `<div class="card empty">Nichts gefunden.</div>`}`;
    const inp = body.querySelector(".sp-search");
    inp.oninput = () => { search = inp.value; const pos = inp.selectionStart; draw(); const n = el.querySelector(".sp-search"); n.focus(); n.setSelectionRange(pos, pos); };
  }

  /* ----- Profil ----- */
  function drawProfile(body, p, c, d) {
    const name = ctx.settings?.()?.name || (ctx.user?.email || "").split("@")[0] || "Du";
    const av = c.avatar || "Тони", first = Object.keys(p.days).sort()[0];
    const week = Array.from({ length: 7 }, (_, i) => plusDays(d, i - 6)), max = Math.max(c.goal, ...week.map(x => p.days[x] || 0));
    const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
    body.innerHTML = `<div class="sp-prof">
        <div class="sp-prof-av">${figure(av, genderOf(av), 112)}<button type="button" class="sp-btn ghost small" data-avatar>${icon("pencil", { size: 16 })} Figur</button></div>
        <div class="sp-prof-t"><h2>${esc(name)}</h2><small>${first ? `Lernt seit ${new Date(first).toLocaleDateString("de-DE", { month: "long", year: "numeric" })}` : "Noch keine Lektion"}</small>
          <div class="sp-prof-flags">${flagBg(28)} <span>Bulgarisch · ${levelOf(p)}</span></div></div>
      </div>
      <h2 class="sec-h">Statistik</h2>
      <div class="sp-stats2 six">
        <div>${icon("flame", { size: 22, fill: true })}<b>${streakOf(p.days, d)}</b><span>Tage Serie</span></div>
        <div>${icon("zap", { size: 22, fill: true })}<b>${p.xp}</b><span>XP gesamt</span></div>
        <div>${icon("trophy", { size: 22 })}<b>${longestStreak(p.days)}</b><span>Längste Serie</span></div>
        <div>${icon("star", { size: 22, fill: true })}<b>${Object.keys(p.done).length}</b><span>Lektionen</span></div>
        <div>${icon("book", { size: 22 })}<b>${wordsLearned(p)}</b><span>Wörter</span></div>
        <div>${icon("calendar", { size: 22 })}<b>${Object.keys(p.days).length}</b><span>Lerntage</span></div>
      </div>
      <h2 class="sec-h">Diese Woche</h2>
      <div class="card sp-week">${week.map(x => `<div class="sp-wk ${x === d ? "today" : ""}"><span class="sp-wk-v">${p.days[x] || ""}</span><i style="height:${Math.round((p.days[x] || 0) / max * 100)}%"></i><span>${WD[new Date(x).getDay()]}</span></div>`).join("")}</div>
      <h2 class="sec-h">Sprachen</h2>
      <div class="sp-langs"><button type="button" class="sp-card sp-langc on" data-lang2>${flagBg(40)}<span class="sp-level-t"><b>Bulgarisch</b><small>${levelOf(p)} · ${p.xp} XP</small></span>${icon("chevron-right", { size: 20 })}</button>
        <div class="sp-card sp-langc soon">${flagEn(40)}<span class="sp-level-t"><b>Englisch</b><small>kommt bald</small></span></div></div>
      <div id="sp-settings"></div>`;
    body.querySelector("[data-avatar]").onclick = chooseAvatar;
    body.querySelector("[data-lang2]").onclick = chooseLang;
    drawSettings(body.querySelector("#sp-settings"), p, c);
  }
  function chooseAvatar() {
    const cur = cfg().avatar || "Тони";
    openSheet((s, close) => {
      s.classList.add("sp", "sp-sheet");
      s.innerHTML = `<div class="sheet-head"><h3>Deine Figur</h3><button type="button" class="btn icon ghost" data-x aria-label="Schließen">${icon("x")}</button></div>
        <div class="sp-avs">${AVATARS.map(n => `<button type="button" class="sp-card sp-av ${n === cur ? "on" : ""}" data-av="${n}" aria-label="${n}">${figure(n, genderOf(n), 72)}<small lang="bg">${n}</small></button>`).join("")}</div>`;
      s.querySelector("[data-x]").onclick = close;
      s.querySelectorAll("[data-av]").forEach(b => b.onclick = () => { saveCfg({ avatar: b.dataset.av }); close(); });
    }, { label: "Figur wählen" });
  }

  /* ----- Einstellungen ----- */
  function drawSettings(body, p, c) {
    const sw = (key, on) => `<label class="switch"><input type="checkbox" data-sw="${key}" ${on ? "checked" : ""}><span></span></label>`;
    const st = T.status();
    body.innerHTML = `<section class="grp"><h2 class="sec-h">Lernen</h2><div class="list">
        <div class="cell"><span class="c-main"><span>Tagesziel</span><small>Eine Lektion bringt 10–15 XP</small></span></div>
        <div class="cell" style="padding-bottom:12px"><div class="seg full" role="group" aria-label="Tagesziel">${[[10, "Locker"], [20, "Normal"], [30, "Ernsthaft"], [50, "Intensiv"]].map(([g, t]) => `<button type="button" data-goal="${g}" aria-pressed="${c.goal === g}" title="${t}">${g} XP</button>`).join("")}</div></div>
        <div class="cell"><span class="c-main"><span>Hörfokus</span><small>Mehr Hörübungen, Gesprächstext erst auf Wunsch</small></span>${sw("focus", c.focus)}</div>
        <div class="cell"><span class="c-main"><span>Umschrift anzeigen</span><small>Lateinische Buchstaben unter dem Kyrillischen</small></span>${sw("translit", c.translit)}</div>
        <div class="cell"><span class="c-main"><span>Immer langsam abspielen</span><small>Sonst gibt es den Schildkröten-Knopf</small></span>${sw("slow", c.slow)}</div>
        <div class="cell"><span class="c-main"><span>Töne bei richtig/falsch</span></span>${sw("sounds", c.sounds)}</div>
      </div></section>
      <section class="grp"><h2 class="sec-h">Erinnerung</h2><div class="list">
        <div class="cell"><span class="c-main"><span>Erinnerungen über den Tag</span><small>Zu diesen Zeiten, solange du heute noch nicht gelernt hast; abends mit Restzeit bis Mitternacht. Schalten sich nach 3 Lektionen von selbst ein.</small></span>${sw("warn", c.warn.enabled)}</div>
        <div class="cell sp-warn-times" ${c.warn.enabled ? "" : "hidden"}>${c.warn.times.map((t, i) => `<input class="input" type="time" data-wt="${i}" value="${esc(t)}" aria-label="Warnung ${i + 1}">`).join("")}</div>
        <div class="cell"><span class="c-main"><span>Tägliche Erinnerung</span><small>Einmal am Tag, solange das Tagesziel noch offen ist</small></span>${sw("reminder", c.reminder.enabled)}</div>
        <label class="cell"><span class="c-main"><span>Uhrzeit</span></span><input class="input" type="time" id="sp-time" value="${esc(c.reminder.time)}" style="width:auto"></label>
      </div></section>
      <section class="grp"><h2 class="sec-h">Ton</h2><div class="list">
        <div class="cell"><span class="c-main"><span>Sprachaufnahmen</span><small>${st.ok ? "Aufnahmen laufen" : st.fallback ? "Aufnahmen gerade nicht erreichbar, Notlösung: Gerätestimme" : "Echte Stimmen (Frau und Mann), werden bei Bedarf geladen"}</small></span>
          <button type="button" class="btn small" data-play="Здравей, Мария!">${icon("volume", { size: 16 })} Testen</button></div>
      </div><p class="sec-f">Kommt kein Ton, prüfe die Lautstärke und am iPhone den Lautlos-Schalter.</p></section>
      <section class="grp"><h2 class="sec-h">Fortschritt</h2><div class="list">
        <div class="cell"><span class="c-main"><span>Gesamt</span></span><span class="c-val num">${p.xp} XP · ${Object.keys(p.done).length}/${C.lessons.length} Lektionen</span></div>
        <button type="button" class="cell" id="sp-level">Niveau neu wählen</button>
        <button type="button" class="cell danger" id="sp-reset">Bulgarisch-Fortschritt zurücksetzen</button>
      </div></section>`;
    body.querySelectorAll("[data-goal]").forEach(b => b.onclick = () => saveCfg({ goal: +b.dataset.goal }));
    body.querySelectorAll("[data-sw]").forEach(i => i.onchange = () => {
      if (i.dataset.sw === "reminder") saveCfg({ reminder: { ...cfg().reminder, enabled: i.checked } });
      else if (i.dataset.sw === "warn") saveCfg({ warn: { ...cfg().warn, choice: i.checked } });
      else saveCfg({ [i.dataset.sw]: i.checked });
    });
    body.querySelectorAll("[data-wt]").forEach(inp => inp.onchange = () => { const times = [...cfg().warn.times]; times[+inp.dataset.wt] = inp.value || times[+inp.dataset.wt]; saveCfg({ warn: { ...cfg().warn, times } }); });
    body.querySelector("#sp-time").onchange = e => saveCfg({ reminder: { ...cfg().reminder, time: e.target.value || DEFAULT_CFG.reminder.time } });
    body.querySelector("#sp-level").onclick = () => confirmBox("Niveau neu wählen? Dein bisheriger Fortschritt bleibt erhalten, übersprungene Einheiten kommen dazu.", "Weiter", () => { el.innerHTML = ""; drawOnboarding(); });
    body.querySelector("#sp-reset").onclick = () => confirmBox("Den gesamten Bulgarisch-Fortschritt (XP, Serie, Lernstand) löschen?", "Zurücksetzen", () => save({ [LANG]: { xp: 0, days: {}, done: {}, items: {} }, cfg: { ...cfg(), placed: false } }).catch(() => {}), { danger: true });
  }

  function wirePlay(root) {
    root.querySelectorAll("[data-play], [data-slow]").forEach(b => b.onpointerdown = () => T.preload([{ text: b.dataset.play || b.dataset.slow, voice: b.dataset.voice || undefined }]));
    root.querySelectorAll("[data-play]").forEach(b => b.onclick = e => { e.stopPropagation(); T.say(b.dataset.play, { voice: b.dataset.voice || undefined, slow: cfg().slow }); });
    root.querySelectorAll("[data-slow]").forEach(b => b.onclick = e => { e.stopPropagation(); T.say(b.dataset.slow, { voice: b.dataset.voice || undefined, slow: true }); });
  }

  /* ---------- Lektion spielen ---------- */
  function startLesson(l) { run(L.buildLesson(C, l, cfg()), { kind: "lesson", lesson: l, title: lessonTitle(l), color: unitOf(l.unit).color }); }

  function run(steps, meta) {
    meta.startDay = today();  // eine Lektion zählt für den Tag, an dem sie begonnen wurde (auch wenn sie nach Mitternacht endet)
    steps = steps.filter(Boolean);
    if (!steps.length) { ctx.toast("Gerade gibt es dazu nichts zu üben."); return; }
    const isTest = meta.kind === "test" || meta.kind === "placement";
    const root = document.createElement("div");
    root.className = "sp-run sp"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", meta.title);
    root.style.setProperty("--u", meta.color || "#16A34A");
    document.getElementById("overlay-root").appendChild(root);
    document.body.classList.add("sp-locked");
    runner = root;
    const queue = steps.map(s => ({ ...s })), first = new Map(), qFirst = new Map(), results = [];
    let pos = 0, mistakes = 0, phase = "ask", sel = null, picked = [], finished = false, combo = 0;
    const slow = () => cfg().slow;
    const ITEM = id => C.items.get(id);

    // Aufnahmen der Lektion vorab laden
    T.preload(queue.flatMap(s => [s.say && { text: s.say, voice: s.voice }, s.item && ITEM(s.item)?.bg && { text: ITEM(s.item).bg, voice: ITEM(s.item).voice }, ...(s.lines || []).map(x => ({ text: x.bg, voice: x.voice }))]).filter(Boolean));

    root.innerHTML = `<div class="sp-top"><button type="button" class="sp-x" data-close aria-label="Beenden">${icon("x", { size: 26, stroke: 2.6 })}</button>
        <div class="sp-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="sp-combo" hidden></span></div>
      <div class="sp-body" aria-live="polite"></div>
      <div class="sp-foot"><div class="sp-foot-in"><div class="sp-fb"></div><button type="button" class="sp-btn big" data-main></button></div></div>`;
    const bodyEl = root.querySelector(".sp-body"), foot = root.querySelector(".sp-foot"), fb = root.querySelector(".sp-fb"), main = root.querySelector("[data-main]");
    const close = () => { T.stop(); root.remove(); document.body.classList.remove("sp-locked"); document.removeEventListener("keydown", onKey); runner = null; draw(); };
    root.querySelector("[data-close]").onclick = () => finished ? close() : confirmBox(isTest ? "Test abbrechen?" : "Lektion beenden? Der Fortschritt dieser Lektion geht verloren.", "Beenden", close);
    const onKey = e => {
      if (document.querySelector(".overlay")) return;
      if (e.key === "Escape") { root.querySelector("[data-close]").click(); return; }
      if (/^[1-5]$/.test(e.key) && phase === "ask") { bodyEl.querySelector(`[data-opt="${+e.key - 1}"]`)?.click(); return; }
      if (e.key === "Enter" && !main.disabled && !(e.target.tagName === "BUTTON" && e.target !== main)) { e.preventDefault(); main.click(); }
    };
    document.addEventListener("keydown", onKey);
    const say = (text, voice, s = slow()) => T.say(text, { voice, slow: s });
    const wire = () => wirePlay(bodyEl);
    const setMain = (txt, enabled, cls = "") => { main.textContent = txt; main.disabled = !enabled; main.className = "sp-btn big " + cls; };
    const setProg = () => { const v = Math.round(pos / queue.length * 100); root.querySelector(".sp-prog i").style.width = v + "%"; root.querySelector(".sp-prog").setAttribute("aria-valuenow", v); };
    const bgLine = (bg, cls = "") => `<span class="sp-bg ${cls}" lang="bg">${esc(bg)}</span>${cfg().translit ? `<span class="sp-tr">${esc(L.translit(bg))}</span>` : ""}`;
    const speaker = (name, voice, size = 84) => figure(name || narrator(voice), name ? genderOf(name) : voice, size);

    function show() {
      setProg();
      if (pos >= queue.length) { finish(); return; }
      const s = queue[pos];
      phase = "ask"; sel = null; picked = []; foot.className = "sp-foot"; fb.innerHTML = "";
      setMain("Prüfen", false);
      bodyEl.scrollTop = 0;
      if (s.type === "intro") return showIntro(s);
      if (s.type === "match") return showMatch(s);
      if (s.type === "story") return showStory(s);
      if (s.type === "chat") return showChat(s);
      if (s.type === "listenOrder" || s.type === "deOrder") return showOrder(s);
      return showChoice(s);
    }

    function showIntro(s) {
      const it = ITEM(s.item);
      if (it.kind === "letter") {
        bodyEl.innerHTML = `<p class="sp-kicker">Neuer Buchstabe</p>
          <div class="sp-letter-card"><div class="sp-letter" lang="bg">${esc(it.L)}<small>${esc(it.l)}</small></div><div class="sp-sound">${esc(it.tr)}</div><p>${esc(it.hint)}</p></div>
          <div class="sp-speak">${speaker(null, it.voice)}${bubble(`${playBtn(it.word, it.voice)}<div>${bgLine(it.word)}<span class="sp-de">${esc(it.wordDe)}</span></div>`, "left")}</div>`;
        say(it.word, it.voice);
      } else {
        bodyEl.innerHTML = `<p class="sp-kicker">Neues Wort</p>
          <div class="sp-speak big">${speaker(null, it.voice, 120)}${bubble(`<div class="sp-intro-w">${bgLine(it.bg, "xl")}</div><div class="sp-audio-row">${playBtn(it.bg, it.voice)}${slowBtn(it.bg, it.voice)}</div>`, "left")}</div>
          <div class="sp-meaning">${esc(it.de)}</div>`;
        say(it.bg, it.voice);
      }
      wire();
      setMain("Weiter", true); phase = "next";
    }

    const TITLES = { listenDe: "Was hörst du?", listenBg: "Welches Wort hörst du?", readDe: "Was bedeutet das?", deBg: "Wie sagt man das auf Bulgarisch?",
      listenMeaning: "Was bedeutet der Satz?", letterPick: "Welcher Buchstabe ist das?", letterSound: "Wie spricht man diesen Buchstaben?", firstLetter: "Mit welchem Buchstaben beginnt das Wort?", question: "Frage zum Gespräch" };
    function optsHtml(s, bgOpts) {
      const short = s.opts.every(o => o.length <= 3);
      return `<div class="sp-opts ${short ? "short" : ""}">${s.opts.map((o, i) => `<button type="button" class="sp-opt" data-opt="${i}" aria-pressed="false" ${bgOpts ? 'lang="bg"' : ""}><span class="sp-k">${i + 1}</span><span class="sp-ot">${esc(o)}${bgOpts && s.type === "deBg" && cfg().translit ? `<small>${esc(L.translit(o))}</small>` : ""}</span></button>`).join("")}</div>`;
    }
    function wireOpts(s, onPick) {
      bodyEl.querySelectorAll("[data-opt]").forEach(b => b.onclick = () => {
        if (phase !== "ask") return;
        bodyEl.querySelectorAll("[data-opt]").forEach(x => x.setAttribute("aria-pressed", x === b));
        sel = s.opts[+b.dataset.opt]; main.disabled = false;
        onPick?.(sel);
      });
    }
    function showChoice(s) {
      const bgOpts = ["listenBg", "deBg", "letterPick", "firstLetter"].includes(s.type);
      const listen = s.say && ["listenDe", "listenBg", "listenMeaning", "firstLetter"].includes(s.type);
      let prompt = "";
      if (listen) prompt = `<div class="sp-speak">${speaker(s.who, s.voice)}${bubble(`<div class="sp-audio-row">${playBtn(s.say, s.voice, true)}${slowBtn(s.say, s.voice)}</div>`, "left")}</div>`;
      else if (s.type === "readDe") prompt = `<div class="sp-speak">${speaker(null, s.voice)}${bubble(`${playBtn(s.say, s.voice)}<div>${bgLine(s.prompt, "lg")}</div>`, "left")}</div>`;
      else if (s.type === "letterSound") prompt = `<div class="sp-letter-card small"><div class="sp-letter" lang="bg">${esc(s.prompt)}</div></div>`;
      else if (s.type === "letterPick") prompt = `<div class="sp-letter-card small"><div class="sp-sound">${esc(s.prompt)}</div><p>${esc(s.hint || "")}</p></div>`;
      else if (s.prompt) prompt = `<div class="sp-prompt">${esc(s.prompt)}</div>`;
      bodyEl.innerHTML = `<h2 class="sp-q">${TITLES[s.type] || "Wähle"}</h2>${prompt}
        ${s.type === "question" && meta.story ? `<button type="button" class="sp-btn ghost small sp-again" data-replay>${icon("headphones", { size: 16 })} Gespräch noch einmal hören</button>` : ""}
        ${optsHtml(s, bgOpts)}`;
      wire();
      bodyEl.querySelector("[data-replay]") && (bodyEl.querySelector("[data-replay]").onclick = async () => { for (const x of meta.story.lines) { if (!runner) return; await say(x.bg, x.voice); } });
      wireOpts(s, o => { if (s.speakOpts) say(o); });
      if (listen) setTimeout(() => say(s.say, s.voice), 60);
    }

    function showChat(s) {
      bodyEl.innerHTML = `<h2 class="sp-q">Ergänze das Gespräch</h2>
        <div class="sp-chat">
          <div class="sp-line">${speaker(s.prev.who, s.prev.voice, 64)}${bubble(`${playBtn(s.prev.bg, s.prev.voice)}<div><span class="sp-who">${esc(s.prev.who)}</span>${bgLine(s.prev.bg)}</div>`, "left")}</div>
          <div class="sp-line r">${bubble(`<span class="sp-who">${esc(s.who)}</span><span class="sp-dotsay">…</span>`, "right")}${speaker(s.who, s.voice, 64)}</div>
        </div>${optsHtml(s, true)}`;
      wire();
      wireOpts(s, o => say(o, LINE_VOICE.get(o)));
      setTimeout(() => say(s.prev.bg, s.prev.voice), 60);
    }

    function showOrder(s) {
      const tiles = L.shuffle(s.tiles.map((t, i) => ({ t, i })));
      const drawTiles = () => {
        bodyEl.querySelector(".sp-answer").innerHTML = picked.map(i => `<button type="button" class="sp-tile" data-back="${i}" lang="bg">${esc(tiles.find(x => x.i === i).t)}</button>`).join("");
        bodyEl.querySelector(".sp-bank").innerHTML = tiles.map(x => `<button type="button" class="sp-tile ${picked.includes(x.i) ? "used" : ""}" data-take="${x.i}" lang="bg" ${picked.includes(x.i) ? 'disabled aria-hidden="true"' : ""}>${esc(x.t)}</button>`).join("");
        bodyEl.querySelectorAll("[data-take]").forEach(b => b.onclick = () => { if (phase !== "ask") return; picked.push(+b.dataset.take); say(tiles.find(x => x.i === +b.dataset.take).t); drawTiles(); });
        bodyEl.querySelectorAll("[data-back]").forEach(b => b.onclick = () => { if (phase !== "ask") return; picked = picked.filter(i => i !== +b.dataset.back); drawTiles(); });
        main.disabled = !picked.length;
      };
      const prompt = s.say ? `<div class="sp-speak">${speaker(null, s.voice)}${bubble(`<div class="sp-audio-row">${playBtn(s.say, s.voice, true)}${slowBtn(s.say, s.voice)}</div>`, "left")}</div>`
        : `<div class="sp-speak">${speaker(null, s.voice)}${bubble(`<span class="sp-de lg">${esc(s.prompt)}</span>`, "left")}</div>`;
      bodyEl.innerHTML = `<h2 class="sp-q">${s.type === "listenOrder" ? "Schreib auf, was du hörst" : "Übersetze den Satz"}</h2>${prompt}
        <div class="sp-answer" aria-label="Deine Antwort"></div><div class="sp-bank" aria-label="Wortbausteine"></div>`;
      wire(); drawTiles();
      sel = () => picked.map(i => tiles.find(x => x.i === i).t).join(" ");
      if (s.say) setTimeout(() => say(s.say, s.voice), 60);
    }

    function showMatch(s) {
      const left = L.shuffle(s.pairs), right = L.shuffle(s.pairs);
      let a = null, b = null, doneN = 0, errs = 0;
      bodyEl.innerHTML = `<h2 class="sp-q">Finde die Paare</h2><div class="sp-match">
        <div>${left.map(x => `<button type="button" class="sp-opt" data-l="${esc(x.id)}" lang="bg"><span class="sp-ot">${esc(x.bg)}</span></button>`).join("")}</div>
        <div>${right.map(x => `<button type="button" class="sp-opt" data-r="${esc(x.id)}"><span class="sp-ot">${esc(x.de)}</span></button>`).join("")}</div></div>`;
      const q = (k, id) => [...bodyEl.querySelectorAll(`[data-${k}]`)].find(x => x.dataset[k] === id);
      const check = () => {
        if (!a || !b) return;
        const la = q("l", a), rb = q("r", b);
        if (a === b) { doneN++; [la, rb].forEach(x => { x.classList.add("ok"); x.disabled = true; x.setAttribute("aria-pressed", "false"); }); if (cfg().sounds) T.tone(true); }
        else { errs++; [la, rb].forEach(x => { x.classList.add("bad"); setTimeout(() => { x.classList.remove("bad"); x.setAttribute("aria-pressed", "false"); }, 500); }); if (cfg().sounds) T.tone(false); }
        a = b = null;
        if (doneN === s.pairs.length) { if (errs) mistakes++; setMain("Weiter", true, "ok"); phase = "next"; foot.className = "sp-foot ok"; fb.innerHTML = feedbackHead(true, errs ? "Geschafft!" : "Alle Paare richtig!"); }
      };
      bodyEl.querySelectorAll("[data-l]").forEach(x => x.onclick = () => { bodyEl.querySelectorAll("[data-l]").forEach(y => !y.disabled && y.setAttribute("aria-pressed", y === x)); a = x.dataset.l; if (!s.letters) { const p2 = s.pairs.find(p3 => p3.id === a); say(p2.bg, p2.voice); } check(); });
      bodyEl.querySelectorAll("[data-r]").forEach(x => x.onclick = () => { bodyEl.querySelectorAll("[data-r]").forEach(y => !y.disabled && y.setAttribute("aria-pressed", y === x)); b = x.dataset.r; check(); });
    }

    /* Gespräch: Zeile für Zeile, zwischendurch „Was sagt … als Nächstes?“ */
    function showStory(s) {
      meta.story = s;
      s.shown = 0; s.asking = false;
      const order = [...new Set(s.lines.map(x => x.who))];
      const focus = cfg().focus;
      const lineHtml = (x, i) => {
        const right = order.indexOf(x.who) % 2 === 1;
        const txt = `<span class="sp-who">${esc(x.who)}</span><span class="sp-hide ${focus && !x.revealed ? "" : "shown"}" lang="bg">${esc(x.bg)}${cfg().translit ? `<small>${esc(L.translit(x.bg))}</small>` : ""}</span>
          <span class="sp-tl" ${x.trans ? "" : "hidden"}>${esc(x.de)}</span>
          <span class="sp-lbtns">${focus && !x.revealed ? `<button type="button" class="linkbtn" data-reveal="${i}">Text</button>` : ""}<button type="button" class="linkbtn" data-trans="${i}">Übersetzung</button></span>`;
        const b = bubble(`${playBtn(x.bg, x.voice)}<div class="sp-ltxt">${txt}</div>`, right ? "right" : "left");
        return `<div class="sp-line ${right ? "r" : ""}">${right ? b + speaker(x.who, x.voice, 60) : speaker(x.who, x.voice, 60) + b}</div>`;
      };
      s.render = () => {
        const nextLine = s.lines[s.shown];
        bodyEl.innerHTML = `<p class="sp-kicker">Gespräch</p><h2 class="sp-q">${esc(s.title)}</h2>
          <p class="note">${focus ? "Hör erst nur zu. Text und Übersetzung kannst du einblenden." : "Hör zu und lies mit."}</p>
          <div class="sp-chat story">${s.lines.slice(0, s.shown).map(lineHtml).join("")}
            ${s.asking ? `<div class="sp-line ${order.indexOf(nextLine.who) % 2 ? "r" : ""}">${bubble(`<span class="sp-who">${esc(nextLine.who)}</span><span class="sp-dotsay">…</span>`, order.indexOf(nextLine.who) % 2 ? "right" : "left")}</div>` : ""}</div>
          ${s.asking ? `<h3 class="sp-ask">Was sagt ${esc(nextLine.who)} als Nächstes?</h3>${optsHtml(nextLine.chat, true)}` : ""}`;
        wire();
        bodyEl.querySelectorAll("[data-reveal]").forEach(b => b.onclick = () => { s.lines[+b.dataset.reveal].revealed = true; s.render(); });
        bodyEl.querySelectorAll("[data-trans]").forEach(b => b.onclick = () => { const x = s.lines[+b.dataset.trans]; x.trans = !x.trans; s.render(); });
        if (s.asking) wireOpts(nextLine.chat, o => say(o, LINE_VOICE.get(o)));
        (bodyEl.querySelector(".sp-ask") || bodyEl.querySelector(".sp-line:last-of-type"))?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      };
      s.advance = () => {
        const nl = s.lines[s.shown];
        if (!nl) return false;
        if (nl.chat && !nl.asked) { nl.asked = true; s.asking = true; phase = "ask"; sel = null; foot.className = "sp-foot"; fb.innerHTML = ""; setMain("Prüfen", false); s.render(); return true; }
        s.asking = false; s.shown++; s.render(); say(nl.bg, nl.voice);
        foot.className = "sp-foot"; fb.innerHTML = "";
        phase = "next"; setMain(s.shown < s.lines.length ? "Weiter" : "Zu den Fragen", true);
        return true;
      };
      s.advance();
    }

    const PRAISE = ["Richtig!", "Super!", "Genau!", "Sehr gut!", "Perfekt!", "Klasse!"];
    const feedbackHead = (ok, txt) => `<div class="sp-fb-head"><span class="sp-fb-ic">${icon(ok ? "check" : "x", { size: 26, stroke: 3.4 })}</span><b>${txt}</b></div>`;
    function evaluate() {
      let s = queue[pos];
      if (s.type === "story") s = s.lines[s.shown].chat;
      const answer = typeof sel === "function" ? sel() : sel;
      const ok = s.answers ? s.answers.includes(L.norm(answer)) : answer === s.answer;
      if (s.item && !first.has(s.item)) first.set(s.item, ok);
      if (s.type === "question" && !qFirst.has(s.qid)) qFirst.set(s.qid, ok);
      const unit = s.item ? ITEM(s.item)?.unit : null;
      results.push({ ok, unit });
      if (!ok) { mistakes++; combo = 0; if (!isTest && queue[pos].type !== "story") queue.push({ ...s, tiles: s.tiles ? L.shuffle(s.tiles) : s.tiles }); }
      else combo++;
      const comboEl = root.querySelector(".sp-combo");
      comboEl.hidden = combo < 3; comboEl.innerHTML = `${icon("flame", { size: 18, fill: true })} ${combo} in Folge`;
      if (cfg().sounds) T.tone(ok);
      bodyEl.querySelectorAll("[data-opt]").forEach(b => { const o = s.opts[+b.dataset.opt]; if (o === s.answer) b.classList.add("ok"); else if (b.getAttribute("aria-pressed") === "true") b.classList.add("bad"); b.disabled = true; });
      bodyEl.querySelectorAll(".sp-answer, .sp-bank").forEach(x => x.classList.add(ok ? "ok" : "bad"));
      const it = s.item ? ITEM(s.item) : null;
      const sol = it && it.kind !== "letter" ? `<div class="sp-sol">${playBtn(it.bg, it.voice)}<div>${bgLine(it.bg)}<span class="sp-de">${esc(it.de)}</span></div></div>`
        : it ? `<div class="sp-sol"><div><span class="sp-bg">${esc(it.L)} = ${esc(it.tr)}</span><span class="sp-de">${esc(it.word)} – ${esc(it.wordDe)}</span></div></div>`
        : !ok ? `<p class="sp-sol-t">Richtig: ${esc(s.answer)}</p>` : "";
      foot.className = "sp-foot " + (ok ? "ok" : "bad");
      fb.innerHTML = feedbackHead(ok, ok ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : "Richtige Lösung:") + sol;
      wirePlay(fb);
      if (it && it.kind !== "letter" && s.type !== "chat" && (s.type === "deBg" || s.type === "deOrder" || s.type === "readDe" || !ok)) say(it.bg, it.voice);
      setMain("Weiter", true, ok ? "ok" : "bad"); phase = "next";
    }

    main.onclick = () => {
      if (finished) { meta.onDone ? meta.onDone() : close(); return; }
      const s = queue[pos];
      if (phase === "ask") { evaluate(); main.focus(); return; }
      if (s?.type === "story" && s.advance()) return;
      pos++; show();
    };

    async function finish() {
      finished = true;
      T.stop();
      const d = today(), p = prog(), c = cfg();
      const graded = results.length, right = results.filter(r => r.ok).length, acc = graded ? Math.round(right / graded * 100) : 100;
      let title = "Lektion geschafft!", sub = "", passed = true, xp = 10, extra = {};
      const done = { ...p.done };
      if (meta.kind === "lesson") { xp = meta.lesson.type === "dialog" ? 15 : 10 + (mistakes ? 0 : 5); done[meta.lesson.key] = (done[meta.lesson.key] || 0) + 1; }
      if (meta.kind === "review") title = "Wiederholung geschafft!";
      if (meta.kind === "listen") title = "Hörtraining geschafft!";
      if (meta.kind === "practice") title = "Gespräch geschafft!";
      if (meta.kind === "test") {
        passed = acc >= 80;
        title = passed ? "Test bestanden!" : "Knapp daneben";
        sub = passed ? `${meta.units.length > 1 ? `${meta.units.length} Einheiten` : "Die Einheit"} ist jetzt übersprungen.` : `${right} von ${graded} richtig. Ab 80 % zählt der Test. Du kannst es nochmal versuchen oder normal weiterlernen.`;
        if (passed) for (const u of C.units) if (meta.units.includes(u.id)) for (const l of u.lessons) done[l.key] ||= 1;
        xp = passed ? 10 : 0;
      }
      if (meta.kind === "placement") {
        const skip = [];
        for (const g of PLACEMENT_GROUPS) {
          const r = results.filter(x => g.includes(x.unit));
          if (!r.length || r.filter(x => x.ok).length / r.length < .75) break;
          skip.push(...g);
        }
        for (const u of C.units) if (skip.includes(u.id)) for (const l of u.lessons) done[l.key] ||= 1;
        const startUnit = C.units.find(u => !skip.includes(u.id));
        title = "Einstufung fertig!";
        sub = skip.length ? `Du startest bei Einheit ${startUnit?.no || "–"}: „${startUnit?.title || ""}“. ${skip.length} Einheiten sind übersprungen.` : "Du startest ganz vorne. So lernst du das Alphabet und die Grundlagen sauber.";
        xp = 10; extra.cfg = { ...c, placed: true };
      }
      const items = { ...p.items };
      for (const [id, ok] of first) items[id] = grade(items[id], ok, d);
      const cut = plusDays(d, -400);
      const days = Object.fromEntries(Object.entries({ ...p.days, [d]: (p.days[d] || 0) + xp }).filter(([k]) => k >= cut));
      try { await saveLesson(d, xp, { xp: p.xp + xp, days, done, items }, items, [...first.keys()], extra); } catch (e) { ctx.toast("Speichern fehlgeschlagen. Ist die Verbindung da?", { error: true }); }
      const streak = streakOf(days, d), goalHit = (p.days[d] || 0) < c.goal && days[d] >= c.goal;
      const nl = meta.kind === "lesson" ? L.nextLesson(C, { ...p, done }) : null;
      root.querySelector(".sp-prog i").style.width = "100%";
      root.querySelector(".sp-combo").hidden = true;
      foot.className = "sp-foot"; fb.innerHTML = "";
      const conf = passed ? `<div class="sp-confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="--i:${i};--h:${(i * 47) % 360}"></i>`).join("")}</div>` : "";
      bodyEl.innerHTML = `${conf}<div class="sp-done">
        ${figure(passed ? (meta.kind === "placement" ? "Мила" : "Тони") : "Боби", passed && meta.kind !== "placement" ? "m" : "w", 140)}
        <h2>${title}</h2>${sub ? `<p class="sp-done-sub">${esc(sub)}</p>` : ""}
        ${goalHit ? `<p class="sp-goal">${icon("target", { size: 18 })} Tagesziel erreicht!</p>` : ""}
        <div class="sp-results">
          <div class="sp-res xp"><span>XP</span><b>${icon("zap", { size: 20, fill: true })} +${xp}</b></div>
          <div class="sp-res acc"><span>Genauigkeit</span><b>${icon("target", { size: 20 })} ${acc} %</b></div>
          <div class="sp-res fire"><span>Serie</span><b>${icon("flame", { size: 20, fill: true })} ${streak}</b></div>
        </div>
        ${nl ? `<button type="button" class="sp-btn ghost block" data-next>Nächste Lektion: ${esc(lessonTitle(nl))}</button>` : ""}
        ${meta.kind === "test" && !passed ? `<button type="button" class="sp-btn ghost block" data-retry>Nochmal versuchen</button>` : ""}</div>`;
      bodyEl.querySelector("[data-next]") && (bodyEl.querySelector("[data-next]").onclick = () => { close(); startLesson(nl); });
      bodyEl.querySelector("[data-retry]") && (bodyEl.querySelector("[data-retry]").onclick = () => { close(); run(L.buildTest(C, meta.units, cfg(), meta.units.length > 1 ? 15 : 10), meta); });
      setMain("Weiter", true, "ok");
      if (meta.kind === "placement") scrolled = false;
      if (c.sounds && passed) T.tone(true);
    }

    show();
  }

  const tick = setInterval(() => el.querySelectorAll("[data-cd]").forEach(x => { x.textContent = countdown(); }), 1000);
  return () => { clearInterval(tick); unsub(); if (runner) { T.stop(); runner.remove(); document.body.classList.remove("sp-locked"); runner = null; } };
}

/* ---------- Kachel auf „Heute“ ---------- */
export const widgets = {
  "sprachen-heute"(el) {
    ensureCss();
    el.innerHTML = `<div class="empty">Lade …</div>`;
    const tick = setInterval(() => el.querySelectorAll("[data-cd]").forEach(x => { x.textContent = countdown(); }), 1000);
    const stop = subscribe(() => {
      const p = prog(), c = cfg(), d = today(), xp = p.days[d] || 0, streak = streakOf(p.days, d), next = L.nextLesson(C, p);
      const pct = Math.min(100, Math.round(xp / c.goal * 100));
      el.innerHTML = `<div class="ringline"><div class="ring" style="--p:${pct};--rc:#16A34A" aria-hidden="true"><span>${pct} %</span></div>
          <div><b>${xp} von ${c.goal} XP</b><span>${!xp && streak ? `Serie (${streak} Tage) endet in <b class="sp-cd-w" data-cd>${countdown()}</b>` : streak ? `${streak} ${streak === 1 ? "Tag" : "Tage"} Serie` : "Heute schon geübt?"}</span></div></div>
        <a class="btn block" href="#sprachen">${next ? `${p.xp ? "Weiterlernen" : "Loslegen"}: ${esc(unitOf(next.unit).title)}` : "Wiederholen"}</a>`;
    });
    return () => { clearInterval(tick); stop(); };
  }
};
