# KingStats – iPhone-App (Ernährung & Training)

Kleine Web-App fürs iPhone (Homescreen-Symbol, ohne App Store). Sie trägt Mahlzeiten ins Repo
`garmin-dashboard` ein (`data/ernaehrung/`) und zeigt dazu die Garmin-Werte aus `data/store.json`.
Das Dashboard auf dem Laptop holt dieselben Daten beim Öffnen per `git pull`.

Die Master-Kopie liegt im privaten Repo unter `ernaehrung-app/`, veröffentlicht wird sie über ein
**separates öffentliches Repo** mit GitHub Pages (enthält nur diesen Code, keine Daten).
`kern.js` ist eine Kopie von `src/js/54-ernaehrung-kern.js` – `build.py` hält sie aktuell.

## Einrichtung (einmalig, ca. 5 Minuten)

### 1. Öffentliches Repo für die App
1. github.com → **New repository** → Name `ernaehrung-app`, **Public**, ohne README → *Create*.
2. Claude Bescheid geben – er lädt die App-Dateien hoch.
3. Im neuen Repo: **Settings → Pages** → *Source*: „Deploy from a branch“, *Branch*: `main`, Ordner `/ (root)` → *Save*.
   Nach 1–2 Minuten ist die App unter `https://a28j09j02.github.io/ernaehrung-app/` erreichbar.

### 2. Token für das iPhone
1. github.com → Profilbild → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Name: `Ernährung iPhone`, Ablauf: z. B. 1 Jahr.
3. *Repository access*: **Only select repositories** → `garmin-dashboard`.
4. *Permissions → Repository permissions*: **Contents: Read and write**, **Actions: Read and write** (für den Sync-Knopf).
5. *Generate token* und den Wert (`github_pat_…`) kopieren.

### 3. Auf dem iPhone
1. Die App-Adresse in **Safari** öffnen.
2. Teilen-Symbol → **Zum Home-Bildschirm**.
3. App vom Homescreen öffnen, Token einfügen → *Verbinden*.

### 4. Lebensmitteldatenbank laden
Im Repo `garmin-dashboard`: **Actions → „BLS importieren“ → Run workflow**. Danach in der App
*Profil → Datenbank aktualisieren*. (Markenprodukte und Barcodes kommen live von Open Food Facts.)

## Veröffentlichen (automatisch)
Jede Änderung an `ernaehrung-app/` im Branch `main` des privaten Repos wird vom Workflow
`.github/workflows/app-veroeffentlichen.yml` ins öffentliche Repo kopiert (Secret `APP_PUBLISH_TOKEN`).
Dabei wird die Version gestempelt (`APPV` in `index.html`, `version.txt`); die App prüft das beim Öffnen
und lädt sich bei einer neuen Version selbst neu. Nie von Hand ins öffentliche Repo schreiben.

## Funktionen (Auszug)
- **Marathon-Prognose (16.12.2026)**: Kachel im Reiter Training (`prognose.js`), Rechenkern `mpkern.js` = Kopie von `src/js/58-marathon-kern.js` (gleiche Methode im Laptop-Dashboard, Test `node tools/prognose_test.js`). Basis: beste harte Leistung 180 Tage draußen (inkl. lange Läufe ≥ 16 km), Hochrechnung T × (42,195/d)^e mit Ausdauer-Exponent + halbe Marathon-Korrektur; Form = max(Pausen nach Daniels × Gewicht, VO2max-Rückgang der Uhr); heute + Erholung (Schlaf/HRV/Ruhepuls); Renntag voll/halb/nach echter Trainingsquote (inkl. Laufband, gegen angepassten Plan), Chancen über Streuung 4 % + 0,2 %/Restwoche, enger mit Konstanz, breiter bei zu schnellem Umfang-Anstieg. VO2max kommt aus den Läufen (`vo2`, fetch_garmin holt einmalig 400 Tage nach).
- **Tempo & Absturzschutz (07.12.2026)**: Rechenkern merkt sich Datumsrechnung und Grundumsatz-Basis (vorher für jeden Tag der Streak neu berechnet – Ansichtswechsel ~40–60 % schneller); der Zwischenstand (`ern_cache`, ~1 MB) wird gebündelt im Leerlauf bzw. beim Verlassen der App geschrieben statt bei jedem Tipp, bei vollem Speicher ohne alte Monate; Fehler in einer Ansicht zeigen eine Karte mit „Neu laden“ statt einer kaputten Seite, Fehler werden unter Profil → Verbindung → „Fehlerprotokoll“ gesammelt (`ern_errlog`).
- **Ladezeit (16.12.2026)**: Neue App-Versionen werden im Hintergrund vorab in den App-Speicher geladen (`preUpd`, Anfragen mit `?pre=…` umgehen den Service Worker) und erst dann neu gestartet – der Neustart dauert so auch bei schlechtem Netz unter 0,5 s statt bis zu 10 s (Sicherheitsnetz: nach 15 Min. wie früher direkt neu laden). Geänderte Dateien werden beim Laden roh statt als Base64 geholt (Prüfsumme aus der Ordnerliste, ≈ halbe Datenmenge). Reiterwechsel rechnen Ausgleich und Streak nicht neu, solange sich keine Daten geändert haben (`REV`), Datums-/Zahlenformatierer werden wiederverwendet, die Prüfung „nichts geändert“ beim Start schreibt nicht mehr den ganzen Zwischenstand neu (`ern_cache_ts`), die vollständigen Garmin-/Plandaten für Training werden im Leerlauf nach dem Start vorbereitet.
- **Statusleiste & Scrollbalken (19.11.2026)**: Im Stil „Apple Health“ ist die iPhone-Statusleiste durchsichtig (`black-translucent`, gesetzt in `design.js`) – das Farblicht reicht bis hinter Uhrzeit/Akku, die Kopfzeile zieht sich beim Scrollen darunter. Andere Stile behalten die normale Leiste. Scrollbalken sind ausgeblendet. Damit iOS die neue Leiste übernimmt, muss die App evtl. einmal vom Homescreen entfernt und neu hinzugefügt werden.
- **Schlafphasen (19.11.2026)**: Schlafdauer-Detail zeigt gestapelte Balken je Nacht (Wach · REM · Kern · Tief, umschaltbar auf „Dauer“), für die gewählte Nacht (Antippen im Diagramm) – den Minutenverlauf `hyp` liefert die Garmin-Personal-API nicht (geprüft 19.11.2026; Code dafür in `sync_hypnogram`, abgeschaltet) – je Phase Dauer, Anteil und Einordnung (Garmin-Richtwerte Tief 16–33 %, REM 21–31 %, Leicht 30–64 % der Schlafzeit), dazu den Schnitt im Zeitraum. Neue Kennzahl „Tiefschlaf“ unter Gesundheit → Erholung.
- **Yazio übernehmen**: einmaliger Workflow `.github/workflows/yazio-import.yml` (Secrets `YAZIO_EMAIL`/`YAZIO_PASSWORD`) → `tools/yazio_import.py` legt alle in YAZIO gegessenen Lebensmittel und Rezepte als Quelle „Yazio“ in `lebensmittel.json` an (Reiter „Yazio“ unter Meine Lebensmittel, auch in der Suche). Keine Doppelten, mehrfach ausführbar.
- **Design „Apple Health“ (19.11.2026; seit 23.11.2026 ist Standard „Matt“ mit Akzent Tanne, Merker `mt` in `ern_theme`)**: nach einer Bildschirmaufnahme der iOS-Health-App nachgebaut – rot-violettes Farblicht oben (mit eigener Akzentfarbe in dieser Farbe), großer linker Titel, der beim Scrollen zur kleinen mittigen Glas-Kopfzeile wird, runder Profilkreis rechts, graue Karten ohne Rand, Kategorie-Titel in Health-Farben (Schlaf #646dff, Herz #ff2d55, Aktivität #ff4f12, Körper #d22ff0), große Werte in runden Apple-Ziffern, Detailseiten schwarz mit Zeitraum-Schalter oben und Abschnitt „Über …“, Seiten gleiten von rechts mit rundem Zurück-Knopf, ruhige graue Hinweise, schwebende Glas-Leiste mit heller Pille. Dunkel (`apple`) und hell (`applehell`), wählbar unter Mehr → Design (Glas, Matt, Classic, Hell bleiben). Der ganze Stil steht als ein gegliederter Block am Ende des `<style>` in `index.html` (Abschnitte 1–12); `design.js` setzt dafür `data-ah` und `data-acc` am `<html>`. Einmalige Umstellung auf Apple Health je Gerät (Merker `ap` in `ern_theme`).
- **Design (11/2026)**: Apple-Stil mit Liquid Glass (schwebende Glas-Leiste unten, Glas-Kopfzeile, Hinweise als Glas-Kapsel oben, Fenster als iOS-Sheet), Schwarz/Weiß mit dem bisherigen Akzentblau.
- **Navigation**: untere Leiste überall gleich (Heute · Training · Gesundheit · Mehr; Todos nur, wenn unter Mehr → App → Todos eingeschaltet); „Mehr“ öffnet das Seitenmenü (u. a. Ideen, Statistik). Einkaufsliste und eingebettetes Komplett-Dashboard sind entfallen – Zutaten werden zu Todos in „Einkaufen“, statt des Dashboards gibt es „Statistik“.
- **Todos per Sprache (23.11.2026)**: Mikrofon-Knopf neben „+“ im Todo-Reiter (`tvOpen` in `todos.js`). Diktieren (iPhone-Tastatur-Mikrofon oder eigene Aufnahme, wo der Browser es erlaubt) oder tippen; `tvParse` filtert Füllwörter und Einleitungen („trag ein …“), erkennt Datum (morgen, übermorgen, Wochentag, 24.11., in 3 Tagen) und Uhrzeit (um 21:30, 9 Uhr 30), zerlegt in mehrere Todos und schätzt die Kategorie. Vorschau mit Titel/Datum/Uhrzeit änderbar, erst „Anlegen“ speichert. Regelbasiert, ohne KI.
- **Todos wischen (27.11.2026)**: Zeile nach links = löschen (wie bisher), nach rechts = auf den nächsten Tag verlegen (blauer „Morgen“-Knopf, weit ziehen oder schnell wischen führt es sofort aus, mit „Rückgängig“). Einmalige Todos bekommen als Datum den Folgetag. Bei Reihen (wöchentlich, monatlich …) fällt nur dieser Termin weg (`skip` in `todos.json`, `tools/todos.py` kennt es auch) und es entsteht eine einmalige Kopie für morgen; täglich/werktags: nur der heutige Termin wird übersprungen. Erledigte lassen sich nicht verlegen.
- **Tagesfarbe (27.11.2026)**: Kalender, Tagesansicht und Verlauf färben einen Tag nur nach den Kalorien – bis 50 kcal über dem (ggf. durch Ausgleich gesenkten) Ziel grün, auch deutlich darunter; bis 150 kcal drüber orange, sonst rot. Protein spielt für die Farbe keine Rolle mehr. (`info()` in `index.html`; `EK.ampel` bleibt für die Cheat-Day-Erkennung unverändert.)
- **Einheiten & Drehrad (27.11.2026)**: Beim Eintragen stehen zuerst die zum Produkt passenden Einheiten (1 Keks, 1 Chip, 1 Banane, 1 Messlöffel …; Liste `SMART` in `index.html`, wird auch über die Marke erkannt, z. B. Pringles), direkt danach Gramm, dann Packung, Löffel und „Mehr …“. Die Menge lässt sich über ein Drehrad wählen (Gramm in 5er-Schritten, Stück in halben, kleine Dinge wie Chips einzeln); Tippen ins Feld, − / + und Tastatur funktionieren weiter, das Rad folgt.
- **Todos an/aus (28.12.2026)**: Schalter Mehr → App → Todos (`profil.todos===true`, ab Werk aus). Aus = kein Reiter unten, kein Zähler, keine Todo-/Fristen-Meldungen und keine Todo-Zeile im Morgen-Briefing (`tools/mitteilungen.py`). Die Liste und alle Einträge bleiben, Aufruf über Mehr → Alltag → Todos.
- **Todos** (`todos.js`): Formular bewusst einfach (Titel, vier Wiederholungen, Heute/Morgen, Uhrzeit; Rest unter „Mehr Optionen“). Todos mit Uhrzeit (z. B. Wäsche 17:30) melden sich ab dieser Uhrzeit, solange sie offen sind (`tools/mitteilungen.py` → `m_fristen`, Wecker 15:32/16:32 UTC). Kategorien, Wiederholungen (einmalig, täglich, werktags, Wochenende, Wochentage, alle x Tage, monatlich, jährlich), „bis erledigt“ (z. B. Abo kündigen: kommt jeden Monat wieder, bis abgehakt), Vorab-Erinnerung, Uhrzeit, Kalender, Auto-Haken (Kalorien tracken = sobald etwas eingetragen ist, Gewicht = sobald ein Gewicht für heute da ist). Erledigte werden durchgestrichen und wandern nach unten.
- **Training / Gesundheit / Statistik** (`gesund.js`): Training nur noch Training (heute, nächste Einheit, Woche Soll/Ist, Bereitschaft); Gesundheit mit Aktivitätsringen, Schlaf, HRV, Ruhepuls, Body Battery, Stress, Atmung, Körper; Statistik mit Laufen, Bestwerten, Training, Ernährung, Erholung im Vergleich zum Zeitraum davor.
- **Mitteilungen** (`mitteilungen.js`): Web-Push wie bei Kings Movies, Arten einzeln wählbar, Testknopf. Alte Anmeldungen (früherer Schlüssel) werden beim Start still erneuert.
- **Suche** (`suche.js`): Alltagswörter/Synonyme, Mehrzahl und Tippfehler im BLS, Markenprodukte offline (`data/off_de.json`) und automatische Live-Suche in Open Food Facts beim Tippen (gebremst, zwischengespeichert).
- **Sicherheit & Datenverkehr**: Content-Security-Policy (Verbindungen nur zu GitHub/Open Food Facts/CDN), Prüfsummen (SRI) für Fremd-Skripte, kein Referrer; GitHub-Abfragen mit ETag (unveränderte Dateien kommen als 304 ohne Inhalt). Im Tagebuch steht das Datum mit Pfeilen in der Kopfzeile, Tippen aufs Datum = heute.
- **Mahlzeiten wie bei Yazio**: im Tagebuch je Mahlzeit eine Zeile mit Ring (gegessen / Anteil am Tagesziel: Frühstück 30 %, Mittag 40 %, Abend 25 %, Snacks 5 % – `MSHARE`) und „+“. Antippen öffnet die Mahlzeit einzeln (Nährwerte, Einträge, Kopieren, Ideen).
- **Kopieren & Einfügen**: in der Mahlzeit „Kopieren“ → zu einem anderen Tag wechseln → 📋 an der gewünschten Mahlzeit (oder „Einfügen“ in der Mahlzeit). Die Kopie bleibt, bis eine neue kopiert oder sie mit ✕ verworfen wird. Leere Mahlzeit: „Wie gestern übernehmen“. Mit Rückgängig.
- **Einkaufsliste** (Seitenmenü): Freitext („500 g Hähnchen“, „3 Eier“), nach Ladenbereichen sortiert, antippen = abhaken, wischen = löschen.
  In jedem Gericht und bei jeder Idee: „🛒 Zutaten auf die Einkaufsliste“ (mit Portionszahl).
- **Bewertung** von Lebensmitteln und Gerichten (Top/Okay/Sparsam) – Regel in `kern.js` → `EK.bewertung`.
- **Worauf hast du Bock?**: Vorschläge, die noch ins Tagesziel passen, nach Lust (Süß, Herzhaft, Protein, Snack, Warm) –
  aus deinen Gerichten, Favoriten und der eingebauten Ideensammlung (`IDEEN` in `index.html`, Nährwerte Richtwerte je Portion).
  Sortiert danach, was die Proteinlücke am besten schließt. Ideen lassen sich als eigenes Gericht speichern.
  **Mag ich nicht** (dort und unter Profil): Wörter in `profil.json` → `magNicht` filtern Vorschläge nach Name und Zutaten (Mehrzahl und Umlaute egal, Synonyme in `DISL_SYN`, Ausnahmen in `DISL_EXC`, z. B. Erbsen ≠ Kichererbsen); einzelne Ideen ausblenden → `ideeAus`.

- **Wischen zum Schließen**: Jedes Fenster (Mahlzeit, Suche, Menge, Formulare …) geht mit Wischen nach rechts oder – ganz oben – Ziehen nach unten zu; das entspricht dem Knopf oben links (Zurück/Schließen). Formulare mit ungespeicherten Eingaben und ein angefangenes Gericht bleiben offen. Seitenmenü: nach links wischen schließt, vom linken Rand nach rechts wischen öffnet. Im Dashboard schließt Wischen das vergrößerte Diagramm (`src/js/96-wischen.js`).
- **Ausgleich & Cheat Days** (`EK.ausgleich`, `EK.ausSet`): Überschüsse werden auf die Folgetage verteilt. Abschaltbar unter Profil → „Überschuss ausgleichen“ (`profil.json` → `ausgleich:false`) oder je Tag im Tagebuch („Nicht ausgleichen“ / „Doch verteilen“, `ausTage`). Mehrere Cheat Days hintereinander zählen als Block: Ein Cheat Day bekommt selbst kein gesenktes Ziel, verteilt wird erst danach. Heute/künftige Tage lassen sich als Cheat Day markieren (`cheat`, 🍕 im Kalender).
- **Kein Zoom**: `touch-action: pan-x pan-y`, zweiter Finger wird abgebrochen, und falls die Seite doch vergrößert ist, springt sie sofort auf 100 % zurück – auch im Dashboard-Rahmen.
- **Ausgleich in kleinen Schritten (29.11.2026)**: Ein Überschuss wird auf bis zu 31 Tage verteilt (bis 08.12.2026: 21 Tage; 31 × 250 kcal ≈ 7.700 kcal Platz) (Richtwert Überschuss ÷ 14 Tage, mindestens 3 Tage, höchstens 250 kcal bzw. 20 % des Ziels pro Tag über alle offenen Überschüsse zusammen). Was nach 31 Tagen nicht mehr untergebracht ist, verfällt – der Tag bleibt dann rot und gilt nie als „ausgeglichen“ (Fix 08.12.2026). Zurückgezahltes (Einsparungen + eingehaltene Ausgleichstage) wird zuerst dem ältesten Cheat Day der letzten 31 Tage gutgeschrieben (ältere, längst verfallene Tage kommen erst danach) (`c.credit`, `c.open` in `EK.ausgleich`): Er wird nach und nach wieder grün (offen ≤ 50 kcal grün, ≤ 150 orange, sonst rot). Die Tageskarte zählt die Folgetage nicht mehr einzeln auf.
- **Vollständig eingetragen**: Ein Tag zählt erst ab 50 % seines Kalorienziels (`EK.voll` in `kern.js`). Darunter gilt er als „zu wenig eingetragen“: gestrichelt im Kalender, keine Ampel, zählt nicht für Streak, „Tage im Ziel“, Ausgleich und Durchschnitte – auch nicht für Streak-Erinnerung und ntfy-Meldungen (`tools/ern_voll.py`). Die Einträge bleiben sichtbar; im Tagebuch erscheint ein Hinweis.
- **Suche**: Wortsuche überall gleich (Reihenfolge egal, mit/ohne Leerzeichen – `matchWords`). Leere Suche: Favoriten, „Zuletzt gegessen“ (ohne Favoriten, erst 8 + „Mehr“) mit Knopf **↺ wie zuletzt** – trägt die letzte Menge/Einheit mit einem Tipp ein.
- **Meine Lebensmittel**: Suchfeld und Zähler je Reiter (Von dir · Favoriten · Gescannt).
- **Ziehen zum Aktualisieren** (Tagebuch, Mein Tag): oben nach unten ziehen → Repo-Stand prüfen, Warteschlange hochladen, bei Garmin-Werten älter als 30 Min. Cloud-Sync starten.
- **Offline-Start** (`sw.js`): Die App-Dateien werden zwischengespeichert, die App startet auch ohne Netz mit dem letzten Stand. Netz zuerst (max. 3 s), sonst Zwischenspeicher; GitHub-Anfragen und `version.txt` nie aus dem Speicher.
- **Streak-Erinnerung**: Teil der Mitteilungen (Profil → Mitteilungen → „Streak in Gefahr“, Uhrzeit wählbar).
- **Gym-Checkliste**: An Gym-Tagen zeigt „Training“ (und der Trainingsplan) die Übungen aus der Plan-Beschreibung als Checkliste – antippen = abhaken, nochmal = zurück. Sortiert nach Geräte-Reihenfolge im Studio (`GYM_ORDER` in `training.js`; „zu Beginn, frisch“ kommt zuerst: Beinpresse → Rückenstrecker → weitere Beine → Bizeps → Trizeps → Schultern → Butterfly/Brust → Reverse Butterfly/Rudern/Latzug → Finisher → Rad). Gespeichert in `data/ernaehrung/gym.json`.
- **Gym-Gewichte (23.12.2026)**: `gewichte.js`. Rechts an jeder Übung mit Gewicht steht das Kilo vom letzten Mal, bei „80 % der Gewichte“ schon umgerechnet. Tipp darauf öffnet − / + und das Zahlenfeld; Abhaken übernimmt den Wert von selbst, eintragen ist nie nötig. Gespeichert in `data/ernaehrung/gewichte.json`, Format im Kopf von `gewichte.js`. Nennt der Plantext Kilo („Brustpresse 2×10 mit 50 kg“), gelten die. Test: `node tools/gewichte_test.js`.
- **Trainingsplan-Haken**: Lauf zählt nur mit einer Laufaktivität, Gym nur mit Krafttraining (wie im Dashboard). Samstag ist flexibel: Dort zählt jede Sporteinheit ab 20 Min, z. B. Padel oder Bouldern. Kurze Radfahrten (Schulweg) zählen nie.

## Daten
- `data/ernaehrung/profil.json` – Profil und Ziele
- `data/ernaehrung/lebensmittel.json` – eigene Lebensmittel, Favoriten, gescannte Produkte
- `data/ernaehrung/ziele.json` – Kalorienziel je Tag (von der App gerechnet), damit die Erinnerungen wissen, ab wann ein Tag zählt
- `data/ernaehrung/todos.json` – Todos · `gewicht.json` – in der App eingetragenes Gewicht · `push.json` – Geräte für Mitteilungen
- `data/ernaehrung/JJJJ-MM.json` – Tagebuch, ein Eintrag enthält die Nährwerte der gegessenen Menge
- `data/bls.json` – Bundeslebensmittelschlüssel (aus dem Workflow)

Offline: Änderungen landen in einer Warteschlange auf dem iPhone und werden beim nächsten Öffnen hochgeladen.

## Quellen
- Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0 — Deutsche Nährstoffdatenbank. Karlsruhe.
  DOI: 10.25826/Data20251217-134202-0 – Lizenz CC BY 4.0
- Open Food Facts (openfoodfacts.org) – Lizenz ODbL

## Stand 22.12.2026
- **Looks:** „Klar“ (Standard), „Klar hell“ und „Sport“ in `design.js` (`NEU`), gemeinsames CSS unter `:root[data-neu]`. Die älteren Looks bleiben unter Mehr → Design & Farben wählbar.
- **Haptik:** `gefuehl.js` legt in jeden Knopf einen unsichtbaren iOS-Schalter. Seit iOS 26.5 tickt nur noch ein echter Tipp darauf, nicht mehr ein Klick per Skript.
- **Neu in `plus.js`:** Wasser (`data/ernaehrung/wasser.json`, ab Werk aus, Schalter unter Mehr → Wasser-Tracker), „Wie gestern“, Vorschläge je Mahlzeit, Meilensteine.
- **Untere Leiste:** nie während des Gummibands messen (`visualViewport.offsetTop` ≠ 0), sonst sitzt sie danach dauerhaft zu tief. **Wischen im Tagebuch:** Seite und Nachbartag folgen dem Finger 1:1 (`dDrag`/`dEnd`). Keine blockierenden Touch-Listener auf der ganzen Seite, das bremst das Rollen.
- **Kopfzeile:** Laden, Speichern und Garmin-Sync zeigen nur einen Kreis (`.top.syn`), Text gibt es nur bei Netzproblemen.

## Stand 23.12.2026
- **`nav.js`:** Seitenwechsel im Fenster schieben sich wie in iOS, beim Zurückwischen liegt ein Standbild der vorherigen Seite darunter (`NV`). Unterseiten (Kalender, Profil …) haben Zurück-Pfeil und Zurückwischen (`VS`). Neue Fensterseiten brauchen nur `.top` mit `h1` und einem Knopf `data-close`, `data-mclose` oder `data-back`.
- **Fenster:** Abdunkelung ist eine eigene Fläche (`#shb`), untere Knöpfe (`.mgo`) stehen als `sticky` direkt im Fenster hinter `main`, nie `fixed`. `--kb` = Tastaturhöhe.
- **Offener Ausgleich (`potCard`):** ersetzt den Balken „Hinter dem Plan“. „Eingeplant“ = heute und die nächsten 31 Tage, „im Topf“ = alles danach.
- **„Wie gestern“** steht nur noch im Fenster „Hinzufügen“.
- **Runterziehen im Fenster:** Gibt es eine vorherige Seite, liegt ihr Standbild (`nvUnder(true)`, Abdunkelung `#nvd`) schon darunter. Danach darf keine zweite Animation laufen, darum `style.animation="none"` bis `closeSheet()`.
- **`erfolge.js`:** Meilensteine mit fünf Stufen je Thema (`ERF`), Fenster `openErf()`/`openErf1()`. Bestzeiten rechnet `bestOf()` aus dem vollen Garmin-Bestand (`C.store.best`), weil die App selbst nur 110 Tage behält.
- **`openPot()`:** Fenster hinter „Offener Ausgleich“ (nächste Tage, Herkunft). Ohne Topf ist die Karte klein, ohne Ausgleich nur eine Zeile.

## Stand 23.12.2026: Training
- **`training.js`** sortiert die langen Texte aus Plan und Anpassungen: Nur echte Übungen sind abhakbar, Zusammengehöriges (Klimmzüge + Negative, Rumpf, Superset) ist ein Eintrag, Hinweise stehen aufklappbar an der Übung oder unter „Hinweise“. Gestrichenes wird nie zur Aufgabe. Test: `node tools/training_test.js`.
- **Anpassungen**: Kasten mit Ampel, vorher geplanter Einheit und Nachtwerten gegen den eigenen 28-Tage-Schnitt; Gründe unter „Warum?“.
- **Prognose**: Läufe an flexiblen Tagen zählen in die Trainingsquote; der Renntag rechnet höchstens mit dem Umfang, der sich vom heutigen Stand aufbauen lässt.
- **Prognose, Aufklapper**: „Was alles einfließt“ zerlegt die Renntag-Zeit in Schritte (`day.teile`, Summe = Prognose), „Was dich schneller macht“ ändert je eine Größe (`day.hebel`), „Verlauf“ rechnet 9 Wochen erst beim Aufklappen nach (`mpVerlauf`).
- **Laufwetter** (`wetter.js`): eine schmale Zeile ohne eigenen Kasten an Lauftagen von heute bis in 3 Tagen (Jonas: „nicht too much“) mit der besten Startzeit; Stundenverlauf, Hinweise und Ort erst nach dem Aufklappen. Grenzwerte wie im Trainingsassistenten des Laptop-Dashboards. Werktags höchstens 3 Stunden vor der geplanten Zeit, Gruppenläufe nur zur festen Zeit, bei fast gleichem Wetter bleibt die geplante Zeit. Vorhersage von Open-Meteo, Ort in `profil.json` → `laufOrt`. Test: `node tools/wetter_test.js`.

- **Verschieben** (`planen.js`, Rechnung `umplan.js` = Kopie von `src/js/29-umplan-kern.js`): „Verschieben“ unter offenen Einheiten (anderer Tag, fällt aus, krank), dazu eine Zeile mit Grund und „Rückgängig“ bei allem, was von allein verschoben wurde. Regeln in der Haupt-README. Überall sonst `umPlan()`/`planDay()` nutzen, nie `C.plan`/`C.anp` direkt (Ausnahme: Prognose, sie rechnet mit dem ursprünglichen Plan). Test: `node tools/umplan_test.js`.
- **Eingeklappt (28.12.2026)**: Übungsliste und „Letzte Aktivitäten“ (bis auf die neueste) starten zugeklappt, der Stand („3 von 14 erledigt“) steht in der Zeile. Aufgeklapptes bleibt offen, bis die App neu startet (`trListKlapp`).

## Stand 23.12.2026: Einsichten
- **`einsichten.js`**, zwei Karten im Reiter Gesundheit, Rechnung in `EIN` (Test: `node tools/einsichten_test.js`).
- **Erholung auf einen Blick** (`einWoche`): Schlafscore, HRV und Ruhepuls der letzten 7 Tage in der Karte „Gut erholt …“, Farben aus `gzRate`, Zeile antippen öffnet die Detailseite.
- **Echter Verbrauch**: Ø gegessen − Gewichtstrend × 7.700 kcal/kg über 28 Tage (mind. 23 volle Tage, 14 Gewichte), mit 90-%-Spanne; Vergleich mit Uhr + Zusatz-Verbrauch. Liegt die Uhr in der Spanne, gilt Garmin. Sonst schreibt `einKorrSave` höchstens wöchentlich `profil.korr` (`[{ab,k}]`, Schritte bis 100, Deckel ±250 kcal, gilt ab dem Folgetag); `EK.target` zählt es zur Basis. Abschaltbar im Fenster (`verbrauchAuto:false`).
- **Was deinen Schlaf stört**: Nächte der letzten 90 Tage mit und ohne Alkohol, viel Essen am Abend, Sport bis nach 20:30, spätem Einschlafen (mind. 5 je Gruppe). Alkohol wird am Namen im Tagebuch erkannt (`istAlk`); Uhrzeiten von Mahlzeiten gibt es nicht, `ts` ist nur der Zeitpunkt des Eintragens.

## Stand 23.12.2026: Prüfung der Daten
- **110 Tage Garmin-Werte (`STTAGE`)**, vorher 60: Der Ausgleich rechnet 100 Tage zurück. Mit nur 60 Tagen fehlten älteren Tagen die Aktivkalorien, der offene Ausgleich wäre ab Januar von allein gewachsen. App und `tools/widget_daten.js` gleich halten, Test: `node tools/daten_test.js`.
- **Laden:** Was während des Ladens hochgeladen wurde (`HOCH`), überschreibt der ältere geladene Stand nicht mehr. Antwortet GitHub auf eine Ordnerliste mit einem Fehler, bleibt der letzte Stand stehen, statt ein leeres Tagebuch zu zeigen.
- **Profil:** Es werden nur geänderte Felder geschrieben (`op.nur`), damit parallele Änderungen erhalten bleiben.
- **Garmin-Sync:** Bei kurzen Störungen (HTTP 5xx) zwei weitere Versuche. Fehlen die Tageswerte ganz, bleibt der alte „Garmin-Stand“ stehen.

## Stand 23.12.2026: Figur
- **`figur.js`**: acht Figuren (`KF_ART`; `frei` = erst ab einer Meilenstein-Stufe), Zubehör zum Freischalten (`KF_ZUB`, hängt an Stufen aus `erfolge.js`), Auswahl und Schalter unter Mehr → App → Figur (je Gerät: `ern_figur`, `ern_figur_art`, `ern_figur_zub`). Alle Figuren haben dieselben beweglichen Teile, eine neue braucht nur einen Eintrag in `KF_ART`.
- **Auftritte:** Sie steht nirgends dauerhaft. `kfBote()` = von oben mit Sprechblase, `kfGast(ort)` = guckt kurz herein oder läuft durch, `kfFeier()` = im Meilenstein-Fenster.
- **Regeln:** ein Mini-Update am Tag (`kfUpdate`), dazu nur echte Erfolge (Meilenstein, mehr Gewicht im Gym, geschaffter Lauf). Kein Schimpfen wegen Essen, kein Tagesgruß; Gespartes lobt sie nur, wenn mindestens 75 % des Ziels gegessen wurden. An den Lauf erinnert sie nur, wenn er nach der Anpassung (Ampel) noch gilt. Hereingucken ohne Worte höchstens alle 4 Minuten und 5-mal am Tag. Nachts schläft sie nur, tagsüber döst sie höchstens 2-mal ein. Weihnachtsmütze (Dezember bis 26.) und Partyhut (Silvester, Neujahr) kommen von selbst, solange kein Zubehör gewählt ist (`kfTracht`); Lauscher behält immer seine Krone.
