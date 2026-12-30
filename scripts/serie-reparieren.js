// Serie reparieren (manuell: Actions → „Sprachen-Serie reparieren“): trägt bei EINEM Konto verpasste Lerntage nach.
// Konto über den Konto-Code aus Einstellungen → Konto (die ersten 6 Zeichen der Kennung). Es werden nur Kennungen
// verglichen, keine E-Mails gelesen oder ausgegeben (das Protokoll ist öffentlich).
//   TAGE leer  → automatisch: die Lücke (max. 3 Tage) direkt vor der aktuellen Serie wird gefüllt
//   TAGE "2026-12-27,2026-12-28" → genau diese Tage
import admin from "firebase-admin";
import { streakOf } from "../js/modules/sprachen-core.js";

const CODE = (process.env.KONTO || "").trim().toLowerCase(), LIST = (process.env.TAGE || "").trim();
if (!/^[a-z0-9]{6}$/i.test(CODE)) { console.log("::error::Konto-Code muss 6 Zeichen haben."); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore();
const berlin = (ms = Date.now()) => new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
const shift = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

const uids = []; let page;
do { const r = await admin.auth().listUsers(1000, page); uids.push(...r.users.map(u => u.uid)); page = r.pageToken; } while (page);
const hits = uids.filter(u => u.toLowerCase().startsWith(CODE));
if (hits.length !== 1) { console.log(`::error::${hits.length ? "Code nicht eindeutig" : "Kein Konto mit diesem Code"}.`); process.exit(1); }
const ref = db.doc(`users/${hits[0]}/settings/sprachen`);
const snap = await ref.get(), days = snap.exists ? (snap.data().bg?.days || {}) : {};
const today = berlin();
let fill = [];
if (LIST) fill = LIST.split(/[,\s]+/).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x) && x <= today);
else {
  let d = days[today] ? today : shift(today, -1);        // Anfang der aktuellen Serie suchen
  while (days[d] > 0) d = shift(d, -1);
  const gap = []; while (!days[d] && gap.length < 4) { gap.push(d); d = shift(d, -1); }
  if (gap.length <= 3 && days[d] > 0) fill = gap;         // nur, wenn davor wirklich eine Serie war
}
fill = fill.filter(x => !(days[x] > 0));
const before = streakOf(days, today);
if (!fill.length) { console.log(`::notice title=Serie::Konto ${CODE.toUpperCase()}: nichts nachzutragen (Serie ${before} Tage).`); process.exit(0); }
await ref.set({ bg: { days: Object.fromEntries(fill.map(x => [x, 10])) }, repaired: Object.fromEntries(fill.map(x => [x, admin.firestore.FieldValue.serverTimestamp()])) }, { merge: true });
const after = streakOf({ ...days, ...Object.fromEntries(fill.map(x => [x, 10])) }, today);
console.log(`::notice title=Serie::Konto ${CODE.toUpperCase()}: ${fill.length} Tag(e) nachgetragen (${fill.join(", ")}). Serie vorher ${before}, jetzt ${after} Tage.`);
