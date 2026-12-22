// Verschickt fällige Erinnerungen (Gewohnheiten, Lebensreflektor, Schach-Puzzle, Sprachen) als Push-Nachricht (Firebase Cloud Messaging).
// Läuft über GitHub Actions alle 15 Minuten (.github/workflows/reminders.yml).
// Braucht das Secret FIREBASE_SERVICE_ACCOUNT (JSON des Firebase-Dienstkontos).
import admin from "firebase-admin";
import { dueReminders } from "../js/modules/habits-core.js";
import { dueReflect, periodKey, reflectionId, remindersOf, todaysCard } from "../js/modules/reflect-core.js";
import { dueChess } from "../js/modules/schach-core.js";
import { dueLang } from "../js/modules/sprachen-core.js";

// GitHub startet den Lauf oft nur alle paar Stunden. Deshalb wird alles Verpasste vom selben Tag nachgeholt
// (lieber etwas später als gar nicht); jede Erinnerung geht pro Tag trotzdem nur einmal raus.
const CATCH_UP_MINUTES = 24 * 60;
const TEST = process.env.TEST_PUSH === "1";

// Zusammenfassung als Hinweis am GitHub-Lauf (sichtbar in der Übersicht des Laufs)
const notice = (level, msg) => console.log(process.env.GITHUB_ACTIONS ? `::${level} title=Erinnerungen::${msg}` : msg);

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  notice("error", "Secret FIREBASE_SERVICE_ACCOUNT fehlt (GitHub → Settings → Secrets and variables → Actions).");
  process.exit(1);
}
let account;
try { account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT); }
catch { notice("error", "Secret FIREBASE_SERVICE_ACCOUNT ist kein gültiges JSON. Bitte den kompletten Inhalt der Datei einfügen."); process.exit(1); }
if (account.project_id !== "rechnungsbuch") notice("warning", `Dienstkonto gehört zu Projekt "${account.project_id}", erwartet "rechnungsbuch".`);
admin.initializeApp({ credential: admin.credential.cert(account) });
const db = admin.firestore();

function localNow(tz) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date()).map(p => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hhmm: `${parts.hour}:${parts.minute}` };
}

let tokenDocs;
try { tokenDocs = await db.collectionGroup("pushTokens").get(); }
catch (e) { notice("error", `Zugriff auf Firestore fehlgeschlagen: ${e.message}`); process.exit(1); }
const byUser = new Map();
for (const d of tokenDocs.docs) {
  const uid = d.ref.parent.parent.id;
  if (!byUser.has(uid)) byUser.set(uid, []);
  byUser.get(uid).push(d);
}
console.log(`${byUser.size} Nutzer mit Push-Geräten`);
const short = uid => uid.slice(0, 4) + "…";
const device = ua => /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "anderes Gerät";
for (const [uid, tokens] of byUser) for (const t of tokens)
  console.log(`Nutzer ${short(uid)}: ${device(t.get("ua") || "")}, angemeldet ${String(t.get("updatedAt") || "?").slice(0, 16)}`);

// Testmodus (Actions → „Erinnerungen senden“ → Run workflow → Test): schickt jedem Gerät sofort eine Probe-Nachricht
if (TEST) {
  for (const [uid, tokens] of byUser) {
    const res = await admin.messaging().sendEachForMulticast({
      tokens: tokens.map(t => t.get("token")),
      data: { title: "Test vom Daily Begleiter", body: "Wenn du das liest, kommen Erinnerungen bei dir an.", tag: `test-${Date.now()}`, url: "./#sprachen" },
      webpush: { headers: { Urgency: "high", TTL: "3600" } }
    });
    res.responses.forEach((r, i) => console.log(`Test an ${short(uid)} (${device(tokens[i].get("ua") || "")}): ${r.success ? "von Google angenommen" : "FEHLER " + r.error?.code + " " + r.error?.message}`));
  }
  notice("notice", "Test-Nachrichten verschickt");
  process.exit(0);
}

let sentTotal = 0;
for (const [uid, tokens] of byUser) {
  try {
    const base = db.collection("users").doc(uid);
    const settings = (await base.collection("settings").doc("app").get()).data() || {};
    let tz = settings.timezone || "Europe/Berlin";
    try { new Intl.DateTimeFormat("en", { timeZone: tz }); } catch { tz = "Europe/Berlin"; }
    const { date, hhmm } = localNow(tz);

    const habits = (await base.collection("habits").get()).docs.map(d => ({ id: d.id, ...d.data() }));
    const log = (await base.collection("habitLogs").doc(date).get()).data() || {};
    const stateRef = base.collection("reminderState").doc(date);
    const sent = (await stateRef.get()).data()?.sent || {};
    const reflectCfg = (await base.collection("settings").doc("reflect").get()).data() || {};
    const reflectState = {
      journal: (await base.collection("journal").doc(date).get()).data() || {},
      hasWeek: (await base.collection("reflections").doc(reflectionId("week", periodKey("week", date))).get()).exists,
      hasWheel: (await base.collection("wheel").doc(periodKey("month", date)).get()).exists
    };
    // Karten nur lesen, wenn die Erinnerung „Gedanke des Tages“ an ist
    if (remindersOf(reflectCfg).card.enabled && !sent["reflect-card"]) {
      const { card, stored } = todaysCard((await base.collection("cards").get()).docs.map(d => ({ id: d.id, ...d.data() })), reflectCfg, date);
      reflectState.card = card;
      if (card && !stored) await base.collection("settings").doc("reflect").set({ today: { date, cardId: card.id } }, { merge: true });
    }

    const messages = [];
    const due = dueReminders(habits, log, date, hhmm, sent, CATCH_UP_MINUTES);
    if (due.length) messages.push({
      keys: due.map(h => h.id), url: "./#gewohnheiten", tag: `habits-${date}-${due.map(h => h.id).join("-")}`,
      title: due.length === 1 ? "Erinnerung" : `${due.length} Gewohnheiten offen`,
      body: due.map(h => h.name).join(", ")
    });
    for (const r of dueReflect(reflectCfg, reflectState, date, hhmm, sent, CATCH_UP_MINUTES))
      messages.push({ keys: [r.key], url: "./#reflektor", tag: `${r.key}-${date}`, title: r.title, body: r.body });
    const chessCfg = (await base.collection("settings").doc("schach").get()).data();
    if (chessCfg?.puzzleReminder?.enabled) {
      const chessState = (await base.collection("settings").doc("schachState").get()).data() || {};
      for (const r of dueChess(chessCfg, chessState, date, hhmm, sent, CATCH_UP_MINUTES))
        messages.push({ keys: [r.key], url: "./#schach", tag: `${r.key}-${date}`, title: r.title, body: r.body });
    }
    const langDoc = (await base.collection("settings").doc("sprachen").get()).data();
    for (const r of dueLang(langDoc, date, hhmm, sent, CATCH_UP_MINUTES))
      messages.push({ keys: r.keys || [r.key], url: "./#sprachen", tag: r.tag || `${r.key}-${date}`, title: r.title, body: r.body });
    if (!messages.length) continue;

    const delivered = [];
    for (const m of messages) {
      const res = await admin.messaging().sendEachForMulticast({
        tokens: tokens.map(t => t.get("token")),
        data: { title: m.title, body: m.body, tag: m.tag, url: m.url },
        webpush: { headers: { Urgency: "high", TTL: "7200" } }
      });
      // abgemeldete Geräte entfernen
      await Promise.all(res.responses.map((r, i) => {
        const code = r.error?.code || "";
        if (code.includes("registration-token-not-registered") || code.includes("invalid-registration-token") || code.includes("invalid-argument")) {
          console.log(`Token entfernt (${code})`);
          return tokens[i].ref.delete();
        }
        if (r.error) console.warn("Fehler beim Senden:", code, r.error.message);
      }));
      if (res.successCount > 0) { delivered.push(...m.keys); sentTotal++; }
      console.log(`Nutzer ${short(uid)} um ${hhmm}: „${m.title}“ → ${res.successCount} von ${tokens.length} Gerät(en) angenommen`);
    }
    if (delivered.length) await stateRef.set({ date, sent: Object.fromEntries(delivered.map(k => [k, true])) }, { merge: true });
  } catch (e) {
    console.error(`Nutzer ${uid}:`, e.message);
  }
}
notice("notice", `Verbindung zu Firebase ok · ${byUser.size} Nutzer mit Push-Geräten (${tokenDocs.size} Geräte) · ${sentTotal} Nachricht(en) verschickt`);
