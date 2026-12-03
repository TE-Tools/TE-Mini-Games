# Werbung einschalten

**Stand:** 03.12.2026

Die Android-App zeigt Werbung auf zwei Arten:

1. **Ein Banner unten** (seit 03.12.2026), für alle, auf jeder Seite außer
   Datenschutz, Impressum und Konto löschen. Nur dieser eine Banner --
   keine Vollbild-, Interstitial- oder App-Open-Anzeigen. Code:
   [`src/services/werbebanner.ts`](../src/services/werbebanner.ts). Mehr
   unten unter **„Der Banner“**.
2. **Freiwillige Belohnungsvideos** (seit 07.11.2026): Ein Spiel bietet an
   („Video ansehen: +15 Sekunden“), der Spieler entscheidet. Die Regeln
   dazu stehen oben in [`src/services/werbung.ts`](../src/services/werbung.ts)
   – vor allem: **Werbung kauft Hilfe oder Aussehen, nie Punkte.** Eine
   Runde mit Hilfe schreibt keinen Rekord und gibt höchstens einen Stern.

**Zwei Wege, ein Baustein** (seit 07.11.2026):

| Wo          | Wer liefert die Videos | Eingeschaltet über                                                                |
| ----------- | ---------------------- | --------------------------------------------------------------------------------- |
| Android-App | **Google AdMob**       | Banner: Schalter in `werbebanner.ts`; Videos: `VITE_ADMOB_BELOHNUNG` (Cloudflare) |
| Browser/PWA | Google AdSense         | `VITE_ADSENSE_CLIENT` (Cloudflare) -- braucht eine eigene Domain                  |

Entschieden ist AdMob: Dafür braucht es keine eigene Domain. Die Play-App
ist deshalb eine Capacitor-App statt einer Trusted Web Activity
([`capacitor.config.ts`](../capacitor.config.ts)) -- sie lädt weiter die
Seite aus dem Netz, Änderungen sind sofort in der App. Im Browser bleibt
Werbung aus, solange niemand AdSense einschaltet.

Die App-ID steht fest im Paket (`android/app/build.gradle`). Der Banner
läuft in der App immer -- bis zur Freigabe nur mit Googles Testbanner. Die
Videos kommen erst, wenn `VITE_ADMOB_BELOHNUNG` gesetzt ist.

---

## Der Banner

- **Adaptiv, unten**, so breit wie der Bildschirm. Die Seite rückt um die
  Bannerhöhe nach oben (das Plugin meldet die Höhe, sie steht dann als
  `--werbebanner-hoehe` im CSS). Wer neue Seiten baut und etwas unten am
  Fenster festmacht, zieht diese Höhe ab -- `tests/werbebanner-platz.test.ts`
  fällt sonst rot.
- **Erst die Einwilligung:** Googles UMP-Fenster kommt beim ersten Start;
  geladen wird der Banner nur, wenn Google danach Werbung erlaubt
  (`canRequestAds`). Widerruf: Startseite ganz unten
  **„Datenschutz-Einstellungen für Werbung“** oder in der Datenschutzerklärung.
- **Nur Inhalte für alle Altersgruppen** (`maxAdContentRating` „G“), für
  Banner und Videos.
- **Kein eigenes Neuladen.** Wie oft der Banner wechselt, steht im
  Anzeigenblock in AdMob (Standard: von Google optimiert).
- **Ausgeliefert mit der Seite:** Die App lädt die Seite aus dem Netz. Der
  Banner ist also in jeder installierten App, sobald die Seite neu gebaut ist
  -- ohne Store-Update. Ein Store-Update braucht es nur für die App-ID und die
  festen SDK-Versionen.

### Testanzeigen und die Umstellung auf echte Werbung

**Seit 03.12.2026: echte Werbung** (Thomas: „echte Werbung direkt, kein
Test“). Geladen wird der Anzeigenblock `ca-app-pub-9622372327277679/9409852978`.
Der Schalter steht in
[`src/services/werbebanner.ts`](../src/services/werbebanner.ts):

```ts
export const ECHTE_WERBUNG_FREIGEGEBEN = true
```

Zurück auf Googles Test-Banner (`ca-app-pub-3940256099942544/9214589741`,
Aufschrift „Test Ad“): `true` durch `false` ersetzen. Steht in Cloudflare
`VITE_WERBUNG_TEST` = `on`, kommt ebenfalls nur der Testbanner.

**Echte Anzeigen brauchen die echte App-ID im Paket.** Das Android-Paket
muss mit `ca-app-pub-9622372327277679~3838584219` gebaut sein (seit
03.12.2026 Standard in `android/app/build.gradle`). Ein älteres Paket trägt
Googles Test-App-ID; dort passt der Anzeigenblock nicht zur App, und der
Banner bleibt aus.

**Mit echten Anzeigen testen, ohne das Konto zu gefährden:** In AdMob unter
**Einstellungen → Testgeräte → Testgerät hinzufügen** das eigene Handy
eintragen (Werbe-ID: Android-Einstellungen → Google → Alle Dienste →
Werbung). Dann zeigt auch der echte Anzeigenblock auf diesem Handy nur
Testanzeigen. **Nie auf echte eigene Anzeigen tippen** -- AdMob sperrt
Konten dafür.

---

## Was nur du machen kannst (AdMob)

### 1. App in AdMob anlegen

<https://admob.google.com> → **Apps** → **App hinzufügen** → Android →
„Ist die App in einem Store veröffentlicht?“ → solange nicht: **Nein**,
Name `TE-Mini Games`. Danach steht dort die **App-ID**
(`ca-app-pub-9622372327277679~…`, mit Tilde).

### 2. Anzeigenblock „Prämie“ (Belohnung)

In der App → **Anzeigenblöcke** → **Anzeigenblock hinzufügen** →
**Prämie** (Rewarded). Name z. B. `Belohnung`. Prämie: Menge `1`, Artikel
`Hilfe` (die App wertet das selbst, die Zahl ist egal). Danach steht dort
die **Anzeigenblock-ID** (`ca-app-pub-9622372327277679/…`, mit
Schrägstrich).

### 3. Einwilligungsfenster (EU)

AdMob → **Datenschutz und Mitteilungen** → **DSGVO** → Mitteilung
erstellen, für die App veröffentlichen. Die App zeigt es vor dem ersten
Video von selbst; der Widerruf liegt in der App unter **Datenschutz →
Einstellungen für Werbung öffnen**.

### 4. Die IDs eintragen

- **App-ID** (`ca-app-pub-9622372327277679~3838584219`): steht seit
  03.12.2026 fest in `android/app/build.gradle`. Die GitHub-Variable
  `ADMOB_APP_ID` braucht es nicht mehr -- ist sie gesetzt, gewinnt sie;
  dann muss dort dieselbe ID stehen oder die Variable weg.
- **Banner:** siehe oben, „Der Banner“.
- **Anzeigenblock-ID** → Cloudflare → **Workers & Pages → te-mini-games →
  Einstellungen → Variablen und Geheimnisse** → `VITE_ADMOB_BELOHNUNG`,
  dann neu bauen lassen. Die App lädt die Seite, also gilt das ohne
  Store-Update.

Beide IDs sind nicht geheim.

**Erst testen:** zusätzlich in Cloudflare `VITE_WERBUNG_TEST` = `on` --
dann kommen Googles Testvideos, auch schon ohne eigene IDs. Vor dem
echten Start wieder entfernen. **Nie auf echte eigene Videos tippen** --
AdMob sperrt Konten für Klicks auf die eigene Werbung.

### 5. app-ads.txt

Die Datei liegt unter `https://te-alltagshelfer.org/app-ads.txt` (geprüft
03.12.2026, Inhalt stimmt) und zusätzlich unter
`https://te-mini-games.pages.dev/app-ads.txt`. AdMob sucht sie auf der
**Entwickler-Website aus dem Play-Eintrag**, an der Wurzel der
Hauptdomain. Deshalb in der Play Console als Website
**`https://te-alltagshelfer.org`** eintragen (Store-Präsenz →
Store-Einstellungen → Kontaktdaten). Bei `te-mini-games.pages.dev` wäre die
Hauptdomain `pages.dev`, dort kann niemand von uns etwas ablegen. Ob es
klappt, zeigt AdMob unter **Apps → app-ads.txt** (kann ein paar Tage
dauern). Werbung kommt auch ohne Bestätigung, nur mit weniger Nachfrage.

### 6. Google-Anmeldung in der App

Google lässt seine Anmeldung in der App-Ansicht nicht zu; die App öffnet
sie deshalb im Browser und springt danach zurück. Dafür einmal in
Supabase → **Authentication → URL Configuration → Redirect URLs**
eintragen:

```
de.tetools.minigames://auth
```

Ohne den Eintrag scheitert nur die Anmeldung mit Google in der App;
E-Mail und Passwort gehen immer.

### 7. Play Console

In [`store/play-console-todo.md`](store/play-console-todo.md): **Anzeigen:
Ja**, die Datensicherheit (fertig in `store/data-safety.csv`, seit dem
Banner mit „geteilt“ und „Pflicht“) und die **Erklärung zur Werbe-ID**.

### 8. Steuer

Werbeeinnahmen sind Umsatz von TE-Digital und zählen zur
Kleinunternehmer-Grenze. Wie die Zahlungen von Google Ireland zu verbuchen
sind, klärst du am besten einmal mit einem Steuerberater.

---

## Falls doch AdSense im Browser

Bleibt vorbereitet: AdSense-Konto mit eigener Domain, „H5 Games Ads“
beantragen, Einwilligungsfenster in AdSense, dann `VITE_ADSENSE_CLIENT`
(`ca-pub-9622372327277679`) in Cloudflare. `ads.txt` liegt schon da.

---

## Wo die Spiele Videos anbieten

Der Name in der letzten Spalte ist die Platzierung, unter der die Stelle in
den AdSense-Berichten erscheint.

### Hilfen -- höchstens einmal je Versuch

Gewertet wird eine Runde mit Hilfe immer gleich, zentral in
`saveGameResult` (`src/games/hilfe.ts`): 0 Punkte, 0 XP, höchstens ein
Stern, kein Rekord. Das nächste Level wird trotzdem frei.

| Spiel                | Wann                                                                         | Was es gibt                                          | Platzierung               |
| -------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------- |
| Squishy Dumplings    | „Zeit um!“                                                                   | +15 Sekunden, gleiches Brett                         | `squishy-zeit`            |
| Bienen-Flow          | „Die Kolonie steht“                                                          | einen Platz freiräumen                               | `bienen-platz`            |
| Sudoku               | Gitter voll, aber falsch (wenn Fehler nicht angezeigt werden)                | falsche Ziffern entfernen                            | `sudoku-hilfe`            |
| Trapbound            | ab 10 Toden im selben Versuch                                                | Level überspringen (ohne Sterne, Bestzeit, Kristall) | `trapbound-ueberspringen` |
| Emberwake            | Todesbildschirm, einmal je Lauf                                              | wiederbeleben im Lager                               | `emberwake-wiederbeleben` |
| Die perfekte Sekunde | Fehlschuss, der schon gemachte Treffer kosten würde (Torlevel, ab Level 241) | noch ein Versuch, Treffer bleiben                    | `sekunde-versuch`         |
| Reihenfolge          | nach einem falschen Tipp                                                     | Folge noch einmal ansehen, ab dem Fehler weiter      | `reihenfolge-chance`      |
| Kopfrechnen          | Runde nicht geschafft                                                        | falsche Aufgaben durch neue ersetzen, Uhr läuft neu  | `kopfrechnen-chance`      |
| Was fehlt?           | vor der Antwort                                                              | alle Dinge noch einmal sehen                         | `wasfehlt-chance`         |

### Sonderitems -- dauerhaft, nur Aussehen

| Wo                           | Was                                             | Platzierung             |
| ---------------------------- | ----------------------------------------------- | ----------------------- |
| Squishy Dumplings, Sammlung  | Sternschnuppen-Bao                              | `squishy-sonderknoedel` |
| Trapbound, Sammlung          | Figur „Glut“ mit Leuchtspur                     | `trapbound-farbe`       |
| Profil                       | sechs Gesichter (🐲 🦉 🐙 🤖 👽 🦖)             | `gesicht-freischalten`  |
| Kniffel                      | Würfel Gold, Holz, Nacht, Kirsche               | `kniffel-wuerfel`       |
| Mau-Mau, Letzte Karte, Texas | Rückseiten Wald, Bordeaux, Kupfer, Sternennacht | `karten-ruecken`        |

Freigeschaltetes liegt auf dem Gerät und bleibt auch ohne Netz. Online sieht
nur man selbst sein Design.

### Ohne Video-Angebote

Partyspiele und alle Online-Partien. Die Liste offener Räume, die Rangliste
und die Rechtsseiten auch. (Der Banner ist überall außer auf den
Rechtsseiten.)
