# AGENTS.md – TE-Mini Games

This document guides AI agents and developers working on this repository.

## Project

TE-Mini Games is a Progressive Web App with short skill, memory, reaction and logic games.
See the full product specification for requirements.

## Core rules

1. Games are independent modules under `src/games/`. Adding a game must not require changing existing games (only registration).
2. No AI APIs in product logic (no OpenAI, Claude, Gemini, Grok, etc.).
3. Offline-first: core play, scores, XP, achievements and family mode must work without network.
4. High-precision timing for Perfect Second uses `performance.now()` – never CSS animations or low-res intervals as time source.
5. TypeScript strict. No unnecessary `any`.
6. Never commit secrets, `.env` with real keys, or API keys.
7. After meaningful changes: lint, typecheck, unit tests, build.
8. Prefer clean, testable, extensible solutions over quick hacks.

## Design specifications

Binding design specs live in `docs/design/`. Follow them when implementing the
corresponding feature; do not invent a competing design.

- **Kniffel:** Regeln und Wertung liegen in `src/games/kniffel/regeln.ts`.
  Die Online-Wertung in `supabase/migrations/017_kniffel.sql` (seit dem
  Zusatzkniffel ergänzt durch `025_zusatzkniffel.sql`) ist eine zweite
  Fassung derselben Regeln -- notwendig, weil beim Kniffel der Würfel das
  Spiel ist und ein Client, der selbst würfelt, sich alles schreiben könnte.
  Wer eine Regel ändert, ändert beide Seiten -- und
  `scripts/pruefe-kniffel-sql.mjs` rechnet sie gegeneinander nach (alle 252
  Würfe mal dreizehn Felder, dazu tausende Blöcke). Der Zusatzkniffel
  (jeder weitere Kniffel 100 Punkte) hängt an zwei Bedingungen, und beide
  bleiben stehen: fünf gleiche, und im Kniffel-Feld steht schon die 50 --
  geprüft am Block von VOR dem Eintragen, sonst bekäme der erste Kniffel
  den Bonus. Er steht als `zusatzkniffel` im Block und nicht daneben, weil
  die Bestenliste genau den Block archiviert; `kniffel_block_voll` zählt
  ihn nicht mit, sonst endet die Partie nie. Die Bestenliste (Migration
  `021_kniffel_bestenliste.sql`) rechnet nichts selbst: Sie archiviert beim
  Partieende, was `kniffel_gesamt` ergibt, und zählt Siege. Seit Migration
  `022_kniffel_gegen_rechner.sql` zählen auf Wunsch auch Partien gegen den
  Rechner mit. Die sind nicht nachprüfbar -- sie laufen auf dem Gerät, der
  Server bekommt nur eine Meldung. Deshalb steht in jeder Zeile, woher sie
  kommt (`gegen_computer`), die View führt die Online-Zahlen getrennt mit,
  und die Liste kann darauf umschalten. Wer daran etwas ändert, lässt diese
  Trennung stehen: Ohne sie ist die Rangliste eine Behauptung.
- **Mau-Mau / Letzte Karte:** `docs/design/maumau/` – zwei Kacheln, eine
  Engine. Regeln gehören ausschließlich nach `src/games/maumau/`, die
  Unterschiede der Spielarten stehen in `regeln.ts` als Daten, nicht als
  Sonderfälle im Ablauf. Die Spielart ist dabei nur die Voreinstellung:
  Jede Hausregel (Kontern von +2/+4, Schwarz auf Schwarz, Ziehen bis es
  passt, Null tauscht die Hände) lässt sich einzeln umlegen, und eine
  laufende Partie trägt ihre Regeln im Zustand mit. Die zweite Kachel heißt „Letzte Karte" und hat
  eigene Karten, Farben und Texte: Regeln eines Kartenspiels sind nicht
  geschützt, ein Markenname schon. Wer daran etwas ändert, übernimmt von
  keinem Handelsprodukt Namen oder Gestaltung.
- **Kartenspiele online (Mau-Mau, Letzte Karte, Texas Hold'em):**
  `docs/design/kartenspiele-online/` – wer mischt und wer prüft. Weil die Hände
  verdeckt sind, mischt der Server und prüft jeden Zug (Migration
  `023_kartenspiele_online.sql`, `024_texas_online.sql`) – wie beim Kniffel und
  aus demselben Grund, nicht wie das Zugbuch bei Schützenopoly: Ein gemeinsamer
  Startwert müsste jedem Client alle Hände verraten. `*_get_state` gibt jedem nur
  die eigene Hand, von den anderen die Anzahl; wer daran etwas ändert, lässt das
  so. Damit stehen die Regeln zweimal da, in `src/games/` und in SQL – wer eine
  ändert, ändert beide, und `scripts/pruefe-sql-regeln.mjs` rechnet beide
  Fassungen gegeneinander nach (Lage für Lage, gegen ein echtes Postgres).
  Die reinen Regelfunktionen in SQL fassen deshalb keine Tabelle an.
- **Texas Hold'em:** `docs/design/texas-holdem/` – Turnierform, Setzrunden,
  Nebenpots, KI und Wertung. Regeln gehören ausschließlich nach
  `src/games/texas-holdem/`, Balancingwerte ausschließlich in dessen
  `config.ts`; die Oberfläche entscheidet nichts, sie zeigt an, was
  `moeglichkeiten()` hergibt. Gespielt wird mit Spielgeld: Es gibt nichts
  zu kaufen und nichts zu gewinnen, und dieser Satz steht auch im Spiel.
  Wer daran etwas ändert, lässt ihn stehen.
- **Schützenopoly:** `docs/design/schuetzenopoly/` – Architektur, Datenmodell,
  Brettreihenfolge und Balancing des Brettspiels. Regeln gehören ausschließlich
  nach `src/games/schuetzenopoly/`, Balancingwerte ausschließlich in dessen
  `config.ts`. Die 22 Grundstücke stehen für reale Veranstaltungen; jede Aussage
  darüber ist in `docs/design/schuetzenopoly/grundstuecke.md` belegt. Wer die
  Liste ändert, führt den Beleg mit – erfundene Angaben über echte Feste sind
  hier ein Fehler, kein Detail. Online (Migration `019_schuetzenopoly.sql`)
  führt der Server nur ein Zugbuch: Startwert, Sitzordnung, Aktionen. Es steht
  dort **keine** Regel, und es kommt auch keine hinein – die Mitspieler spielen
  das Buch durch dieselbe Engine nach.
- **Schach:** `docs/design/schach/` – Regeln gehören ausschließlich nach
  `src/games/schach/`, Stellwerte (Stufen, Figurenwerte, Punkte) ausschließlich
  in dessen `config.ts`; die Seiten zeigen an, was `zielFelder()` hergibt. Wer an
  der Zugerzeugung etwas ändert, lässt Perft laufen (`tests/schach-regeln.test.ts`).
  Wer am Computer etwas ändert, misst mit `scripts/schach-turnier.mjs`.
  Online (Migration `031_schach_online.sql`) führt der Server wie bei
  Schützenopoly nur ein Zugbuch: wer sitzt, wer Weiß hat, wer am Zug ist. Es
  steht dort **keine** Schachregel, und es kommt auch keine hinein – jeder
  Mitspieler spielt das Buch durch dieselbe Engine nach.
- **Käsekästchen:** `docs/design/kaesekaestchen/` – Regeln gehören ausschließlich
  nach `src/games/kaesekaestchen/`, Stellwerte (Größen, Stufen, Punkte)
  ausschließlich in dessen `config.ts`; der Computer ist rein und bekommt seinen
  Zufall von außen. Online (Migration `032_kaesekaestchen_online.sql`) führt der
  Server wie bei Schach nur ein Zugbuch. Weil nach einem geschlossenen Kästchen
  derselbe noch einmal zieht, meldet der Ziehende den nächsten Sitz mit; der
  Server prüft nur Reihenfolge, freie Linie und gültigen Sitz, die Mitspieler
  rechnen nach und werten eine falsche Angabe als Aufgabe. Es steht dort
  **keine** Spielregel, und es kommt auch keine hinein. Die Nummern der Linien
  (`raster.ts`) stehen im Zugbuch -- wer sie umordnet, bricht laufende Partien.
- **Dame:** `docs/design/dame/` – Regeln gehören ausschließlich nach
  `src/games/dame/`, Stellwerte (Stufen, Bewertung, Punkte, Remis-Grenzen)
  ausschließlich in dessen `config.ts`. Die Hausregeln (Schlagzwang, fliegende
  Dame, Rückwärtsschlagen, Mehrheitsschlag) stehen dort als Daten, nicht als
  Sonderfälle im Ablauf, und eine laufende Partie trägt ihre Regeln mit. Wer an
  der Zugerzeugung etwas ändert, lässt `tests/dame-regeln.test.ts` laufen (Perft
  gegen die englischen Zahlen). Online (Migration `033_dame_online.sql`) führt
  der Server wie beim Schach nur ein Zugbuch samt den Hausregeln des Tisches; es
  steht dort **keine** Damregel, und es kommt auch keine hinein.
- **Mühle:** `docs/design/muehle/` – Regeln gehören ausschließlich nach
  `src/games/muehle/`, Stellwerte (Steinzahlen, Stufen, Bewertung, Punkte,
  Remis-Grenzen) ausschließlich in dessen `config.ts`. Die Hausregeln (Springen,
  Schlagen aus Mühlen, Doppelschlag) stehen dort als Daten, nicht als
  Sonderfälle im Ablauf, und eine laufende Partie trägt ihre Regeln mit. Ein Zug
  ist ein ganzer Halbzug samt Schlag (`a1-a4xd7`), die Punktnamen a1…g7 stehen
  im Zugbuch -- wer sie umbenennt, bricht laufende Partien. Online (Migration
  `034_muehle_online.sql`) führt der Server wie bei Dame nur ein Zugbuch samt den
  Hausregeln des Tisches; es steht dort **keine** Mühleregel, und es kommt auch
  keine hinein. Zu zweit an einem Gerät wird nichts gebucht, nur mit
  `meldePartyRunde` gemeldet.
- **Schiffe versenken:** `docs/design/schiffe-versenken/` – Regeln gehören
  ausschließlich nach `src/games/schiffe-versenken/`, Stellwerte (Flotte, Stufen,
  Punkte) ausschließlich in dessen `config.ts`; die Hausregeln stehen dort als
  Daten, und eine Partie trägt ihre Regeln mit. Anders als bei Schach und Dame
  führt der Server online **kein** Zugbuch: Weil die Flotten verdeckt sind, hält
  er sie, prüft jede Aufstellung und wertet jeden Schuss aus (Migration
  `035_schiffe_versenken_online.sql`) – wie bei den Kartenspielen und aus
  demselben Grund. `sv_get_state` gibt jedem nur seine Sicht (`sv_sicht`): die
  eigene Flotte, die Schüsse, von der fremden Flotte nur die versenkten Schiffe
  – die ganze erst nach dem Ende. Wer daran etwas ändert, lässt das so. Damit
  stehen die Regeln zweimal da (`flotte.ts`/`partie.ts` und SQL); die
  SQL-Regelfunktionen sind rein und fassen keine Tabelle an, und
  `scripts/pruefe-schiffe-sql.mjs` rechnet beide Fassungen gegeneinander nach.
  Die Rakete (`src/pages/play/schiffe/effekte.ts`) zeigt ein Ergebnis erst beim
  Einschlag und tritt bei reduzierter Bewegung und im Sparmodus zurück. Englisch
  heißt das Spiel „Sea Battle", nie nach einem Handelsprodukt.
- **Rückwärts:** `docs/design/rueckwaerts/` – das einzige Spiel mit Mikrofon.
  Regeln (wer wann was hören darf, Stutzen, Löschen) gehören nach
  `src/games/rueckwaerts/engine.ts`, Stellwerte nach `config.ts`, und nur
  `ton.ts` fasst Mikrofon und Lautsprecher an. Eine Aufnahme ist eine Stimme:
  Sie verlässt den Arbeitsspeicher nie (kein MediaRecorder, kein Blob, kein
  IndexedDB, kein Netz), das Mikrofon wird mit dem Stopp freigegeben, und jeder
  Weg aus einer Runde überschreibt alle Kopien mit Nullen. Genau das sagen die
  Datenschutzerklärung und der Hinweis im Spiel zu – wer daran etwas ändert,
  ändert zuerst diese beiden, und in der Play Console die Angabe zu Audio.
- **Werbung (Android-App):** `docs/werbung.md` – ein adaptiver Banner unten
  (`src/services/werbebanner.ts`) und freiwillige Belohnungsvideos
  (`src/services/werbungAdmob.ts`), beide über AdMob, beide erst nach der
  Einwilligung (UMP). Keine Interstitials, keine App-Open-Anzeigen.
  Echte Banner-Werbung schaltet allein `ECHTE_WERBUNG_FREIGEGEBEN` in
  `werbebanner.ts` ein – das tut nur, wer von Thomas ausdrücklich „echte
  Werbung“ gehört hat. Der Banner liegt über der Seite; was unten am
  Fenster hängt oder es füllt (`position: fixed`, `100dvh`), zieht
  `var(--werbebanner-hoehe)` ab, sonst fällt `tests/werbebanner-platz.test.ts`.
- **Zweisprachig (Deutsch/Englisch):** `docs/design/zweisprachig/` – Deutsch ist
  die Ausgangssprache, Englisch die Übersetzung. Texte stehen in
  `src/i18n/texte/de.ts`; TypeScript verlangt dieselbe Stelle in `en.ts`, ein
  vergessener Text ist ein roter Build. Nicht übersetzt werden die Wortlisten
  der Ratespiele (ein englischer Spieler braucht englische Wörter, keine
  übersetzten deutschen) und die 22 Grundstücke von Schützenopoly, die für
  echte Feste stehen. Wer daran weiterarbeitet, liest zuerst die vier Fallen
  in der README – jede ist hier schon zugeschnappt, und drei davon fallen
  weder beim Bauen noch beim eigenen Durchklicken auf.

- **Level map 1–500 („Zeitreise“):** `docs/design/level-map-500/` – five biomes of
  100 levels each (jungle → volcanic → rock desert → ice age → glacier peak),
  one winding vertical path, level 500 as the final ice palace.
  Machine-readable zone data: `docs/design/level-map-500/zones.json`.
  Implemented: zones live in `src/progression/zones.ts`, difficulty curves ramp
  per zone, the level map is themed per zone. Keep `zones.json` and
  `src/progression/zones.ts` in sync when zones change.
- **Emberwake:** `docs/design/emberwake/` – Kernmechanik „Lichtschuld", Level-
  Schema, KI, Speichern. Im Modul `src/games/emberwake/` gilt zusätzlich: Nur
  `render/` importiert Three.js (die Simulation läuft headless in Vitest), in
  der Simulation nie `Math.random()` (nur `core/Rng.ts`), Inhalte sind Daten in
  `data/`, die Oberfläche bleibt unter `.ew-root` und rührt keine App-Tokens an.
- **Sudoku:** `docs/design/sudoku/` – Stufen, Technikgewichte, Erzeugung. Die 150
  Rätsel in `src/games/sudoku/daten.ts` werden nie von Hand geändert, sondern mit
  `scripts/build-sudoku-levels.mjs` neu erzeugt; wer eine Technik oder ein Gewicht in
  `techniken.ts` ändert, erzeugt die Daten neu, sonst fällt `tests/sudoku.test.ts`.
  Die Stufen sind eigene Strecken -- Schwer darf nie hinter Leicht verschlossen werden.
- **Bindung (Tagesaufgaben, Feiern, Serie):** `docs/design/bindung/` – drei Aufgaben pro Tag aus dem Datum, XP-Zahlen in `src/progression/tagesaufgaben.ts`, Feiern zentral aus `processAfterResult`; keine falsche Eile, nichts Verdientes verfällt, Werbehilfe zählt für keine Aufgabe.
