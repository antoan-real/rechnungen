# Daily Begleiter

Persönliche All-in-one-App als PWA: Gewohnheiten, Rechnungen und (nach und nach) Training, Uni, Rezepte,
Lebensreflektor, News und mehr. Läuft kostenlos auf GitHub Pages, Login und Daten über Firebase (Spark-Tarif).

**Adresse:** https://antoan-real.github.io/rechnungen/

Was in welcher Phase kommt, steht in [ROADMAP.md](ROADMAP.md).

## Aufbau

Reines HTML, CSS und JavaScript (ES-Module), kein Build-Schritt.

```
index.html               App-Hülle (Kopfleiste, Login, Bereich)
css/app.css              Design-System (iOS-Stil): Farb-Tokens Hell/Dunkel, Schrift, gruppierte Listen, Tab-Leiste/Seitenleiste
js/app.js                Anmeldung, Navigation mit „Mehr“-Menü, Router (#bereich)
js/firebase.js           Firebase-Konfiguration
js/core/                 Datenzugriff, Einstellungen, Erinnerungen, Datums- und UI-Helfer, Linien-Icons
js/modules/registry.js   Liste aller Bereiche und Startseiten-Kacheln
vendor/ghostpdl-1.1.0/   Ghostscript als WebAssembly für „PDF komprimieren“ (AGPL-3.0, unverändert, siehe README dort)
js/modules/*.js          ein Bereich pro Datei bzw. Ordner
js/modules/sprachen/     Sprachen: Bulgarisch-Kurs (kurs-bg.js), Lektionen/Übungen (lektionen.js), Aussprache (stimme.js)
js/modules/schach/       Schach: chess.com/Lichess-Partien, Stockfish 19 (vendor/stockfish), Auswertung, Üben, Statistik
sw.js                    Service Worker (Offline-Start)
firestore.rules          Sicherheitsregeln für Firestore
rechnungen-alt.html      frühere Einzelseite des Rechnungstools (Notlösung, gleiche Daten)
```

### Neuen Bereich hinzufügen
1. Datei `js/modules/<name>.js` mit `export function mount(el, ctx) { …; return aufräumen }` anlegen.
2. In `js/modules/registry.js` bei `MODULES` eintragen (ohne `soon`).
3. Optional Startseiten-Kachel: in der Datei `export const widgets = { "<id>": (el, ctx) => aufräumen }`
   und in `WIDGETS` eintragen.
4. Neue Dateien in `sw.js` bei `FILES` ergänzen und `VERSION` erhöhen.

## Daten (Firestore)

Alles liegt pro Nutzer unter `users/{uid}/…`:

| Pfad | Inhalt |
|---|---|
| `invoices/{id}` | Rechnungen (wie bisher, neu: `paid`, `paidAt`) |
| `customers/{id}` | Kunden |
| `settings/profile` | Absender & Bank für Rechnungen |
| `settings/app` | Navigation, Startseite, Design, Name |
| `habits/{id}` | Gewohnheiten inkl. Erinnerungseinstellungen |
| `habitLogs/{YYYY-MM-DD}` | erledigte Gewohnheiten pro Tag (`v: { habitId: Wert }`) |
| `reminderState/{YYYY-MM-DD}` | bereits verschickte Erinnerungen (damit nichts doppelt kommt) |
| `pushTokens/{id}` | Geräte, die Push-Erinnerungen bekommen |
| `workouts/{id}` | Trainings mit ihren Übungen |
| `sessions/{id}` | Trainingseinheiten (Gewicht, Sätze, Wiederholungen je Übung) |
| `uni/plan` | Studienplan: Module, Prüfungsformen, nächste Prüfungen |
| `journal/{YYYY-MM-DD}` | täglicher Check-in: 3× Dankbarkeit, Alltagsmoment, Stimmung |
| `cards/{id}` | Perspektiv-Karten mit Favorit und Notizen („wo ist mir das begegnet“) |
| `reflections/{week-2026-W44}` | Rauszoomen (wöchentlich); ältere Monatsrückblicke bleiben erhalten |
| `wheel/{YYYY-MM}` | Lebensrad: Bewertung der Lebensbereiche pro Monat |
| `settings/reflect` | Fragenkatalog, Lebensbereiche, Erinnerungen, Optionen, Geburtsdatum, Karte des Tages |
| `food/prefs` | eigene/geänderte Zutaten (Nährwerte, Preise, Alternativen), gelöschte Zutaten, ausgeblendete Startrezepte |
| `recipes/{id}` | eigene und geänderte Rezepte |
| `transcripts/{id}` | gespeicherte Video-Transkripte mit Titel, Link und Notiz |
| `settings/app.newsSources` | gewählte Nachrichtenquellen |
| `settings/sprachen` | Sprachen: Einstellungen (Tagesziel, Hörfokus, Umschrift, Erinnerung) und Lernstand je Sprache (`bg`: XP, Tage, abgeschlossene Lektionen, Karteikasten je Wort/Satz) |

## Firebase einrichten (einmalig)

1. **Authentication → Anmeldemethode:** „E-Mail/Passwort“ aktiviert.
2. **Authentication → Einstellungen → Autorisierte Domains:** `antoan-real.github.io` eingetragen.
3. **Firestore Database → Regeln:** Inhalt von [`firestore.rules`](firestore.rules) einfügen und **Veröffentlichen**.

### Firestore-Regeln
Erscheint „Keine Berechtigung“ bzw. `permission-denied`, stimmen die Regeln nicht:
- Sie müssen unter **Firestore Database → Regeln** stehen (nicht bei Realtime Database oder Storage).
- Nach dem Einfügen **Veröffentlichen** klicken, dann 1–2 Minuten warten und die App neu laden.
- Im Feld darf nur der Text aus `firestore.rules` stehen (kein altes `allow read, write: if false;`).
- Die Datenbank muss `(default)` heißen.

## Erinnerungen

Erinnerungen für Gewohnheiten werden im Bereich Gewohnheiten pro Gewohnheit eingestellt (Uhrzeit, täglich oder
bestimmte Wochentage, ein/aus). Der Lebensreflektor hat eigene Erinnerungen (Dankbarkeit täglich, Wochen- und
Monatsrückblick) unter „Fragen & Erinnerungen“; sie kommen nur, wenn der Eintrag noch fehlt.

- **App geöffnet:** Die App zeigt die Erinnerung selbst an.
- **App geschlossen:** Der Workflow `.github/workflows/reminders.yml` läuft alle 15 Minuten (kostenlos),
  prüft mit `scripts/send-reminders.js` fällige Erinnerungen und schickt sie per Firebase Cloud Messaging.
  GitHub startet geplante Läufe oft ein paar Minuten später; verpasste Erinnerungen kommen bis 2 Stunden danach noch.

### Einrichtung Push (einmalig)
1. Firebase → Projekteinstellungen → **Cloud Messaging** → Web-Push-Zertifikate → **Schlüsselpaar generieren**.
   Den öffentlichen Schlüssel in `js/firebase.js` bei `VAPID_KEY` eintragen.
2. Firebase → Projekteinstellungen → **Dienstkonten** → **Neuen privaten Schlüssel generieren** (JSON-Datei).
   **Diese Datei ist geheim** – nicht ins Repo legen und nicht weitergeben.
3. GitHub → Repo → Settings → Secrets and variables → Actions → **New repository secret**:
   Name `FIREBASE_SERVICE_ACCOUNT`, Inhalt = kompletter Inhalt der JSON-Datei.
4. In der App: Einstellungen → „Push auch bei geschlossener App“ auf jedem Gerät einschalten.
5. Test: GitHub → Actions → „Erinnerungen senden“ → **Run workflow**.

Hinweis: GitHub pausiert geplante Workflows in öffentlichen Repos nach 60 Tagen ohne Commit. Dann unter Actions
den Workflow wieder aktivieren.

## Sprachen

Bulgarisch lernen auf einem Lernpfad (Abschnitte → Einheiten → kurze Lektionen) mit Schwerpunkt Hören und Verstehen.
Inhalte: `js/modules/sprachen/kurs-bg-1.js` (Erste Schritte, A1), `kurs-bg-2.js` (Alltag), `kurs-bg-3.js` (Gespräche, A2);
je Einheit Wörter, Sätze, zwei Gespräche mit Verständnisfragen und Tipps. Lektionen und Übungen baut `lektionen.js`.
Beim ersten Öffnen wählt man sein Niveau oder macht einen Einstufungstest; Einheiten und Abschnitte lassen sich
mit oder ohne Kurztest überspringen.

**Sprachaufnahmen:** Der Workflow `.github/workflows/sprachen-audio.yml` vertont alle Wörter, Sätze und Gesprächszeilen
mit zwei neuronalen bulgarischen Stimmen (Frau/Mann, über edge-tts; Ersatz gTTS) und legt die MP3s in den Branch
`audio-data`. Er läuft automatisch, wenn sich Kursdateien ändern, und erzeugt nur fehlende Aufnahmen. Die App lädt sie
über jsDelivr (`ton.js`), langsam = 0,7-fache Geschwindigkeit; ohne Aufnahme fällt sie auf die Gerätestimme zurück.
Dateinamen berechnet `audio-keys.js` (gleich in App und Workflow).

**Serien-Warnung:** Solange heute noch keine Lektion gemacht ist und eine Serie läuft, warnt die App abends (Standard 20:00, 22:00, 23:30)
mit der Restzeit bis Mitternacht – in der App als Countdown oben, bei geschlossener App per Push (auch auf dem Sperrbildschirm;
die neue Warnung ersetzt die vorige). Dazu optional eine tägliche Tagesziel-Erinnerung.

## Erinnerungen zuverlässig auslösen (cron-job.org)

GitHub startet geplante Läufe nur unregelmäßig (teils nur alle paar Stunden). Deshalb stößt der kostenlose Dienst
cron-job.org den Workflow „Erinnerungen senden“ alle 15 Minuten an:

- URL: `https://api.github.com/repos/antoan-real/rechnungen/actions/workflows/reminders.yml/dispatches`
- Methode: `POST`, Body: `{"ref":"main"}`
- Header: `Authorization: Bearer <Token>`, `Accept: application/vnd.github+json`, `Content-Type: application/json`
- Token: Fine-grained Personal Access Token, nur dieses Repository, Berechtigung „Actions: Read and write“

Doppelte Läufe sind unproblematisch: Jede Erinnerung wird pro Tag nur einmal verschickt.

## Farbdesigns

In den Einstellungen unter „Farben“ stehen zehn Farbdesigns, jeweils mit heller und dunkler Variante (Standard: Ozean,
Nummer 10 „Klassisch“ ist das ursprüngliche Schwarz-Weiß). Es ändern sich nur Farben, kein Aufbau. Definiert in
`js/core/palettes.js`, gespeichert in `settings/app.palette`.

## Tagebuch

Eigener Bereich. Freie Einträge ohne Titel, nur mit Datum und Uhrzeit, neueste oben; über dem neuesten Eintrag öffnet
ein Tipp auf „Neuer Eintrag …“ das Schreibfeld. Über das Mikrofon kann man reinsprechen: Die Spracherkennung des
Browsers schreibt live mit (Chrome, Edge, Safari; kostenlos, kein eigener Server). Wo sie fehlt, hilft das Mikrofon der
Tastatur. Ab etwa 45 Wörtern entsteht beim Speichern eine Kurzfassung ohne KI: Die Sätze mit den häufigsten wichtigen
Wörtern werden aus dem Text ausgewählt, dazu bis zu fünf Stichworte. Daten: `users/{uid}/diary/{id}`.

## News

Browser dürfen die RSS-Feeds der Zeitungen nicht direkt abrufen (CORS). Deshalb holt der Workflow
`.github/workflows/news.yml` die Feeds alle 30 Minuten mit `scripts/fetch-news.js` ab und legt `news.json` in den
Branch `news-data` (immer nur ein Commit, das Repo wächst nicht). Die App liest die Datei von
`raw.githubusercontent.com`. Gespeichert werden nur Überschrift, Anreißer aus dem Feed, Link und Zeit.
Quellen und Feed-Adressen stehen in `js/modules/news-core.js`, die Themen-Gruppierung passiert in der App.

## Lokal testen

```bash
python3 -m http.server 8000
```
Dann http://localhost:8000 öffnen (`localhost` muss in Firebase als autorisierte Domain stehen, ist es standardmäßig).

## Neue Version veröffentlichen
Bei Änderungen an App-Dateien in `sw.js` die `VERSION` erhöhen. Nach dem Push zeigt die App „Neue Version verfügbar“.
