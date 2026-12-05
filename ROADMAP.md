# Daily Begleiter – Roadmap

Persönliche All-in-one-App (PWA) auf GitHub Pages mit Firebase (Spark-Tarif, ohne laufende Kosten).
Jeder Bereich ist ein eigenes Modul unter `js/modules/`, Daten liegen pro Nutzer unter `users/{uid}/…`.

## Phase 1 – Grundgerüst ✅
- Login, Registrierung, Passwort zurücksetzen (Firebase Authentication)
- Navigation: Tabs oben, „Mehr“-Menü rechts, Reihenfolge und Leiste in den Einstellungen festlegbar
- Einstellungen: Navigation, Dashboard-Kacheln, Design (Hell/Dunkel/Automatisch), Name, Benachrichtigungen, Konto
- Dashboard mit ein-/ausblendbaren und sortierbaren Kacheln
- PWA: installierbar, Offline-Start, Firestore-Offline-Cache
- Rechnungstool als Bereich (gleiche Daten wie vorher, zusätzlich Status „bezahlt/offen“)
- Gewohnheiten: anlegen, bearbeiten, löschen, abhaken, Zielmenge, Streaks, Statistik, Erinnerungen

## Phase 2 ✅
- Push-Erinnerungen bei geschlossener App: GitHub Actions alle 15 Minuten + Firebase Cloud Messaging (kostenlos)
- Training (Krafttraining): Trainings, Übungen, Einheiten mit Gewicht/Sätzen/Wiederholungen, Fortschrittsgrafiken,
  Gesamtfortschritt (Volumen pro Woche, Ø Steigerung des Höchstgewichts)
- Uni-Modulübersicht: Raster nach Quartalsblöcken, Prüfungsformen mit Farben, Noten, „Meine nächsten Prüfungen“

## Phase 3 ✅
- Rezepte: Zutaten-Datenbank (57 Zutaten, Nährwerte pro 100 g, geschätzte Preise pro kg, Alternativen),
  12 eiweißreiche Startrezepte, Filter und Sortierung (Eiweiß pro €, pro 100 g …), Schnellerfassung per Textzeilen
- Lebensreflektor: Dankbarkeit täglich, Rauszoomen, Rückblick, Erinnerungen (App + Push)
  → überarbeitet (siehe unten)

## Überarbeitung Lebensreflektor ✅ (zum Test)
- Perspektiv-Karten (30 Startkarten wortgleich), Gedanke des Tages (Favoriten häufiger, Push), Notizen je Karte
- Täglicher Check-in: Dankbarkeit, Alltagsmoment (Zeitstrahl), Stimmung 1–5 (abschaltbar)
- Meckern umdrehen mit Umdeutungsfrage und passender Karte, Übersicht häufiger Ärgernisse
- Menschen und ihre Geschichten, Rauszoomen (wöchentlich), Lebensrad (monatlich, Radar + Verlauf),
  Leben in Wochen, Rückblick mit Jahresrückblick und Suche

## Phase 4 ✅
- News: 11 deutsche Medien per RSS (Abruf über GitHub Actions alle 30 Minuten, kostenlos), Quellen wählbar,
  Gruppierung ähnlicher Meldungen zu Themen, nur Überschrift/Anreißer/Link
- Video zu Text: Plattform-Erkennung, passende kostenlose Transkript-Seiten (Link wird kopiert, bei YouTube
  vorausgefüllt), Speichern mit Titel/Link/Notiz, Verlauf mit Volltextsuche

## Design-System ✅ (iOS-Stil)
- Schlicht und ruhig, angelehnt an iOS: Farb-Tokens für Hell (#F2F2F7 / #FFFFFF, Blau #0066CC) und Dunkel
  (#000000 / #1C1C1E, Blau #0A84FF), Systemschrift (sonst Inter), großer Seitentitel 34 px
- Gruppierte Listen mit 12 px Radius und 0,5-px-Trennlinien, Symbol-Quadrate in iOS-Systemfarben,
  grüne Checkboxen, Ring für Gewohnheiten, Segment-Umschalter, Balken grau mit aktuellem Wert in Blau
- Handy: Tab-Leiste unten (4 frei wählbare Bereiche + „Mehr“); Desktop: Seitenleiste mit allen Bereichen
- Hell/Dunkel/Automatisch pro Nutzer, Umschalter oben rechts und in den Einstellungen
- Einstellungen: Anzeigegröße (wie Strg + Mausrad) und Schriftgröße, pro Gerät

## PDF komprimieren ✅
- Mehrere PDFs zusammenfügen (pdf-lib) und komprimieren (Ghostscript als WebAssembly, AGPL-3.0) – komplett im Browser,
  nichts wird hochgeladen oder gespeichert; Stufen Nicht / Leicht (150 dpi) / Stark (110 dpi) / Maximal (72 dpi)

## Schach ✅
- Partien von chess.com und Lichess (Benutzernamen werden gespeichert), Filter, Suche, ältere Partien nachladen, PGN einfügen
- Stockfish 19 Lite im Browser (mehrere Engines parallel), neue Partien werden im Hintergrund ausgewertet
- 10 Bewertungsstufen (Brillant … Patzer, Buchzug aus dem Lichess-Eröffnungsbuch), Genauigkeit, Spielstärke-Schätzung, Phasen
- Erklärungen mit Motiven (Gabel, Fesselung, Spieß, Abzug, gefangene/ungedeckte Figur), beste Fortsetzung abspielen,
  selbst ziehen (Varianten), Top-3-Engine-Varianten, Sprung zum nächsten wichtigen Zug
- Einblicke: Taktiken gefunden/verpasst, Schachprinzipien, Bedenkzeit pro Zug
- Üben: eigene Fehler als Puzzles, Puzzle des Tages mit Erinnerung (App und Push), Kachel auf „Heute“
- Serie: Puzzle des Tages lösen; ein verpasster Tag „auf Eis“, Eisblöcke (alle 7 Tage einer, max. 2) retten weitere Tage,
  nach einem Bruch 48 Std. Zeit für 10 Puzzles, um die Serie zurückzuholen
- Statistik: Genauigkeit im Verlauf, Phasen, Fehlerarten, Eröffnungen mit Weiß/Schwarz

## Sprachen ✅
- Bereich „Sprachen“ (ersetzt den Platzhalter „Englisch“), Bulgarisch als erste Sprache, Englisch folgt
- Lernpfad: Alphabet (6 Lektionen) und 9 Einheiten (Begrüßen, Vorstellen, Zahlen, Familie, Essen, Verstehen, Unterwegs,
  Zeit, Befinden) mit Wort-Lektionen, Satz-Lektion und Hörgeschichte mit Verständnisfragen
- Übungen mit Hörfokus: Hören → Bedeutung, Hören → Wort, Diktat mit Wortbausteinen, Satzbedeutung, Paare, Übersetzen
- Jede Aufnahme normal und langsam, Umschrift abschaltbar, falsche Antworten kommen am Ende der Lektion noch einmal
- Karteikasten-Wiederholung (fällige Wörter/Sätze), Hörtraining nur mit Audio, Wörterliste mit Suche
- XP, Tagesziel, Serie, Kachel auf „Heute“, Erinnerung (App und Push), wenn das Tagesziel offen ist

## Sprachen 2 ✅
- Echte Sprachaufnahmen (neuronale Frauen- und Männerstimme) statt Gerätestimme, automatisch per GitHub Actions erzeugt
- Einstufung beim Start (5 Niveaus oder Einstufungstest), Einheiten und Abschnitte überspringen (mit/ohne Kurztest)
- Kurs auf 3 Abschnitte, 29 Einheiten, über 220 Lektionen erweitert; je Einheit Tipps, zwei Gespräche
- Gespräche Zeile für Zeile mit „Was sagt … als Nächstes?“, Übung „Ergänze das Gespräch“, „Alles zusammen“ je Einheit
- Üben-Bereich: Wiederholen, Hörtraining, Gespräch anhören, Fehler üben, Einstufungstest
- Neues, verspieltes Design: farbige Einheiten, 3D-Knöpfe, eigene Figuren als Sprecher, Serie/XP-Kopfzeile, Konfetti

## Phase 5
- Englisch im Bereich Sprachen
- Trading

## Entscheidungen
- Push-Erinnerungen: Variante B (GitHub Actions + FCM, kostenlos, ca. ±15 Minuten) statt Cloud Functions/Blaze.
