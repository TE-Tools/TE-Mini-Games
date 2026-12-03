import { Link } from 'react-router-dom'
import { useSprache, type Sprache } from '@/i18n/sprache'
import { einwilligungAendern, werbeAnbieter } from '@/services/werbung'
import { inDerApp } from '@/services/werbungAdmob'
import styles from './RechtShell.module.css'

/**
 * Datenschutzerklärung für TE-Mini Games.
 *
 * BEWUSST NICHT die des Familienplaners übernommen (06.09.2026): Jene
 * beschreibt Firebase, WebUntis, Push-Nachrichten und EmailJS -- nichts davon
 * kommt hier vor, dafür Supabase und eine öffentliche Rangliste, die dort
 * fehlt. Eine Erklärung, die die falschen Dienstleister nennt, ist schlechter
 * als gar keine: Sie sieht vollständig aus und stimmt trotzdem nicht.
 *
 * Struktur, Rechtsgrundlagen und die Abschnitte zu Rechten und Aufsicht sind
 * aus te-alltagshelfer.org/datenschutz übernommen -- die gelten unverändert.
 *
 * Zweisprachig (06.11.2026): Der Text steht zweimal da, nicht Satz für Satz
 * im Wörterbuch -- er besteht aus Absätzen mit Hervorhebungen und Links
 * mitten im Satz, und eine Erklärung, die man in Schnipsel zerlegt, liest
 * niemand mehr gegen. Wer hier etwas ändert, ändert beide Fassungen; die
 * `Record<Sprache, …>` unten lässt keine aus.
 */
export function DatenschutzPage() {
  const { sprache, t } = useSprache()
  const Text = TEXT[sprache]
  return (
    <main className={styles.page}>
      <Link to="/" className={styles.back}>
        ← {t.allgemein.zurueck}
      </Link>
      <h1 className={styles.title}>{t.recht.datenschutzerklaerung}</h1>
      <p className={styles.stand}>{t.recht.stand}</p>

      <div className={styles.text}>
        <Text />
      </div>

      <p className={styles.fuss}>
        <Link to="/impressum">{t.recht.impressum}</Link>
      </p>
    </main>
  )
}

const TEXT: Record<Sprache, () => React.JSX.Element> = { de: TextDe, en: TextEn }

const MAIL = <a href="mailto:te-alltagshelfer@outlook.de">te-alltagshelfer@outlook.de</a>

function Anbieter({ inhaber, land }: { inhaber: string; land: string }) {
  return (
    <div className={styles.kasten}>
      <p>
        <strong>TE-Digital</strong>
        <br />
        {inhaber}: Thomas Elsen
        <br />
        Holbeinstraße 6
        <br />
        41470 Neuss, {land}
        <br />
        E-Mail: {MAIL}
      </p>
    </div>
  )
}

function Extern({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

function TextDe() {
  // Im Browser kann es freiwillige Videos über AdSense geben; AdMob gilt immer (Android-App).
  const adsense = werbeAnbieter() === 'adsense'
  return (
    <>
      <h2>1. Verantwortlicher</h2>
      <Anbieter inhaber="Inhaber" land="Deutschland" />

      <h2>2. Kurz gesagt</h2>
      {/* Gilt immer, auch im Browser: Google Play verlinkt genau diese Seite
          als Datenschutzerklärung der App. */}
      <p>
        TE-Mini Games ist eine Sammlung kleiner Spiele. Wir selbst setzen{' '}
        <strong>kein Tracking und keine Analyse-Dienste</strong> ein, verkaufen keine Daten und
        werten sie nicht für andere Zwecke aus.
      </p>
      <p>
        <strong>In der Android-App gibt es Werbung von Google AdMob:</strong> unten einen
        Werbebanner und in manchen Spielen ein freiwilliges Werbevideo, das du gegen eine Hilfe
        ansehen kannst (siehe Abschnitt 5).{' '}
        {adsense
          ? 'Im Browser gibt es nur die freiwilligen Werbevideos, über Google AdSense.'
          : 'Im Browser gibt es keine Werbung.'}
      </p>
      <p>
        <strong>Ohne Konto bleibt alles auf deinem Gerät.</strong> Du kannst jedes Spiel als Gast
        spielen; Punkte, Level und Abzeichen liegen dann ausschließlich im Speicher deines Browsers
        und erreichen uns nie.
      </p>

      <h2>3. Welche Daten verarbeitet werden</h2>

      <h3>a) Auf deinem Gerät (immer)</h3>
      <p>
        Die App speichert im Browser deines Geräts (IndexedDB und localStorage): Spielstand und
        Level je Spiel, Ergebnisse, persönliche Rekorde, Abzeichen, gewähltes Gesicht (Avatar),
        Streak, die Runden des Familien-Modus, eigene Wortlisten für „Finde den Imposter", die Zahl
        der Fehlversuche je Bienen-Flow-Level (daraus entsteht der Bonus-Platz) den bei Squishy
        Dumplings gewählten Knödel den Trapbound-Fortschritt (offene Level, Tode, Bestzeiten,
        gefundene Kristalle, Ton- und Steuerungseinstellungen) sowie den Sudoku-Fortschritt (offene
        Stufen, Bestzeiten, angefangene Rätsel samt Notizen und Uhr, Einstellungen). Dazu kommen die
        gewählte Sprache und die Notiz, ob du als Gast oder mit Konto spielst. Diese Daten verlassen
        dein Gerät nur, wenn du ein Konto anlegst (siehe b). Du löschst sie, indem du die
        Websitedaten im Browser löschst.
      </p>
      <p>
        <strong>Mikrofon – nur im Spiel „Rückwärts".</strong> Dort sprichst du ein Wort ein, und das
        Spiel spielt es rückwärts ab. Aufgenommen wird erst, wenn du „Aufnahme starten" antippst,
        und nur bis zum Stopp; vorher fragt dein Browser oder Gerät um Erlaubnis. Die Aufnahme
        bleibt im Arbeitsspeicher deines Geräts: Sie wird nicht gespeichert, nicht übertragen und
        nach jeder Runde überschrieben – spätestens, wenn du das Spiel verlässt. Ohne die Erlaubnis
        fehlt nur dieses eine Spiel.
      </p>

      <h3>b) Mit Konto (freiwillig)</h3>
      <p>
        Legst du ein Konto an, verarbeiten wir: <strong>E-Mail-Adresse</strong> und{' '}
        <strong>Passwort</strong> (bei uns nur in gehashter Form), einen{' '}
        <strong>selbst gewählten Benutzernamen</strong>, einen Anzeigenamen und das gewählte Gesicht
        sowie deinen Spielfortschritt (XP, Spielerlevel, Streak, Level je Spiel, Ergebnisse,
        Rekorde, Abzeichen). Zweck ist, dass dein Fortschritt auf mehreren Geräten zur Verfügung
        steht. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertragserfüllung).
      </p>

      <h3>c) Öffentliche Rangliste</h3>
      <p>
        Sobald du dir einen <strong>Benutzernamen</strong> gibst, erscheinst du in der Rangliste.
        Für andere sichtbar sind dann: Benutzername, Spiel, Punkte, gesammelte XP, Anzahl der Runden
        und das erreichte Level — auch auf der Levelkarte.{' '}
        <strong>Wer keinen Benutzernamen hat, taucht dort nicht auf</strong>; der Benutzername ist
        die Anmeldung zur Rangliste. Nicht sichtbar sind E-Mail-Adresse, Anzeigename und alles
        Weitere. Rechtsgrundlage: Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), die du widerrufst,
        indem du den Benutzernamen entfernst.
      </p>

      <h3>d) Online-Runden mit Freunden (freiwillig)</h3>
      <p>
        Für gemeinsame Runden (Schützenrunde, Finde den Imposter, Wer bin ich?, Stadt-Land-Fluss,
        Kniffel, Mau-Mau, Letzte Karte, Texas Hold&apos;em, Schützenopoly, Schach, Käsekästchen,
        Dame, Mühle, Schiffe versenken) speichern wir für die Dauer der Runde: den Namen, den du für
        diese Runde eintippst, deinen Platz am Tisch und was du in der Runde tust – je nach Spiel
        deine Rolle, deine Stimme bei Abstimmungen, deine Antworten, Würfe, Karten oder Züge.
        Sichtbar ist das nur für die Mitspielenden derselben Runde; deine Karten auf der Hand und
        deine aufgestellte Flotte siehst nur du. Machst du einen Tisch öffentlich, sehen angemeldete
        Nutzer in der Liste „Offene Spiele“ den Spielcode und die Namen derer, die schon am Tisch
        sitzen. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
      </p>

      <h3>e) Technische Daten</h3>
      <p>
        Beim Aufruf fallen bei unseren Dienstleistern technisch bedingt Server-Logdaten an (z.B.
        IP-Adresse, Zeitpunkt, abgerufene Ressource). Sie dienen Bereitstellung, Stabilität und
        Sicherheit (Art. 6 Abs. 1 lit. f DSGVO).
      </p>
      <p>
        <strong>Cookies setzen wir nicht.</strong> Die App merkt sich Dinge im lokalen Speicher des
        Browsers bzw. der App. In der Android-App lädt Google AdMob Werbung; Google kann dabei – je
        nach deiner Wahl im Einwilligungsfenster – Kennungen wie die Werbe-ID deines Geräts
        verwenden (siehe Abschnitt 5).
        {adsense &&
          ' Im Browser wird Google AdSense erst geladen, wenn ein Spiel ein Werbevideo anbietet.'}
      </p>

      <h2>4. Kinder</h2>
      <p>
        Die Spiele sind für Kinder geeignet. Ein Konto ist dafür <strong>nicht nötig</strong> — als
        Gast funktioniert alles außer der Rangliste und den Online-Runden. Wird ein Konto für ein
        Kind angelegt, sollte das durch die Erziehungsberechtigten geschehen. Bitte bedenkt bei der
        Wahl des Benutzernamens, dass er öffentlich sichtbar ist; ein Spitzname ist einem echten
        Namen vorzuziehen.
      </p>

      <h2>5. Eingesetzte Dienstleister</h2>

      <h3>Supabase (Konto, Datenbank, Online-Runden)</h3>
      <p>
        Supabase Inc., 970 Toa Payoh North, Singapur. Wir nutzen Supabase für Anmeldung, Speicherung
        des Spielfortschritts und die Online-Runden. Die Datenbank steht in der Region, die im
        Projekt gewählt wurde; es kann zu einer Übermittlung in Drittländer kommen, abgesichert über
        EU-Standardvertragsklauseln. Details:{' '}
        <Extern href="https://supabase.com/privacy">supabase.com/privacy</Extern>
      </p>

      <h3>Cloudflare (Auslieferung)</h3>
      <p>
        Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, USA (für EU-Kunden: Cloudflare
        Germany GmbH). Über Cloudflare Pages wird die App ausgeliefert. Cloudflare ist nach dem
        EU-U.S. Data Privacy Framework zertifiziert. Details:{' '}
        <Extern href="https://www.cloudflare.com/privacypolicy/">
          cloudflare.com/privacypolicy
        </Extern>
      </p>

      <h3>PayPal (nur wenn du spendest)</h3>
      <p>
        Der Spenden-Knopf auf der Startseite ist ein einfacher Verweis auf{' '}
        <strong>paypal.me</strong> — <strong>kein eingebundenes Zahlungs-Widget</strong>. Solange du
        ihn nicht antippst, werden keine Daten an PayPal übertragen. Danach gilt die
        Datenschutzerklärung von PayPal (PayPal (Europe) S.à r.l. et Cie, S.C.A., Luxemburg). Wir
        erfahren von einer Spende nur, was PayPal uns anzeigt; wir speichern dazu nichts in der App.
      </p>

      <h3>Werbung mit Google AdMob (Android-App)</h3>
      <p>
        Anbieter: Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland. In der
        Android-App zeigt ein <strong>Werbebanner am unteren Bildschirmrand</strong> Werbung von
        Google AdMob. Außerdem bieten manche Spiele an, <strong>freiwillig</strong> ein kurzes
        Werbevideo anzusehen und dafür eine Hilfe zu bekommen – etwa einen Tipp, mehr Zeit oder
        einen zweiten Versuch. Auf den Seiten Datenschutz, Impressum und Konto löschen gibt es
        keinen Banner. Die Werbung ist auf Inhalte beschränkt, die für alle Altersgruppen geeignet
        sind.
      </p>
      <p>
        Für die Verarbeitung im Zusammenhang mit der Werbung ist Google{' '}
        <strong>eigenständig Verantwortlicher</strong>. Google verarbeitet dabei insbesondere die{' '}
        <strong>Werbe-ID</strong> deines Geräts (Android-Werbe-ID; du kannst sie in den
        Android-Einstellungen zurücksetzen oder löschen), deine <strong>IP-Adresse</strong> (und
        daraus einen ungefähren Standort), <strong>Geräteinformationen</strong> wie Modell,
        Betriebssystem, Sprache und App-Version sowie Angaben dazu, welche Anzeigen gezeigt,
        angesehen oder angetippt wurden, und Diagnosedaten. Google nutzt diese Daten, um Werbung
        auszuliefern und zu messen, um Betrug zu verhindern und – mit deiner Einwilligung – um
        Werbung zu personalisieren.
      </p>
      <p>
        <strong>Einwilligung:</strong> Bevor die erste Anzeige geladen wird, fragt dich ein Fenster
        von Google (User Messaging Platform), ob und wofür Google deine Daten verwenden darf.
        Rechtsgrundlage für personalisierte Werbung und für den Zugriff auf Informationen auf deinem
        Gerät ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG, früher TTDSG).
        Willigst du nicht ein, zeigt Google nur nicht personalisierte Werbung; Rechtsgrundlage dafür
        ist unser berechtigtes Interesse, die kostenlose App über Werbung zu finanzieren (Art. 6
        Abs. 1 lit. f DSGVO).
      </p>
      <p>
        Es kann zu einer Übermittlung an Google LLC in den USA kommen. Google LLC ist nach dem
        EU-U.S. Data Privacy Framework zertifiziert, für das die EU-Kommission ein angemessenes
        Datenschutzniveau festgestellt hat (Art. 45 DSGVO). Mehr dazu, wie Google Daten bei Werbung
        nutzt:{' '}
        <Extern href="https://policies.google.com/technologies/ads">
          policies.google.com/technologies/ads
        </Extern>
      </p>
      <p>
        <strong>Widerruf:</strong> Deine Auswahl kannst du jederzeit ändern und deine Einwilligung
        mit Wirkung für die Zukunft widerrufen – in der App auf der Startseite ganz unten unter{' '}
        <strong>„Datenschutz-Einstellungen für Werbung“</strong>
        {inDerApp() || adsense ? (
          <>
            {' '}
            oder direkt hier:{' '}
            <button type="button" className={styles.linkKnopf} onClick={einwilligungAendern}>
              Datenschutz-Einstellungen für Werbung
            </button>
          </>
        ) : (
          '.'
        )}
      </p>

      {adsense && (
        <>
          <h3>Google AdSense (nur freiwillige Werbevideos, Browser)</h3>
          <p>
            Im Browser kommen die freiwilligen Werbevideos von Google AdSense (Google Ireland
            Limited, wie oben). Google wird erst geladen, wenn ein Spiel ein solches Video anbietet,
            nicht beim Start der App; ansehen musst du es nie. Verarbeitet werden insbesondere
            IP-Adresse, Angaben zu Gerät und Browser und ob ein Video angesehen wurde; Google kann
            Cookies oder ähnliche Kennungen verwenden. Für Einwilligung, Rechtsgrundlagen,
            USA-Übermittlung und Widerruf gilt dasselbe wie oben bei AdMob.
          </p>
        </>
      )}

      <h2>6. Speicherdauer und Löschung</h2>
      <p>
        Kontodaten bleiben gespeichert, solange das Konto besteht. In der App kannst du unter{' '}
        <strong>Profil → Konto &amp; Anmeldung</strong> deinen Fortschritt zurücksetzen – und dort
        ganz unten auch <strong>dein Konto vollständig löschen</strong>. Das entfernt Konto,
        Anmeldung, Spielstände, Bestwerte, Abzeichen und Bestenlisten-Einträge sofort und endgültig;
        wie das geht, steht auf der Seite <Link to="/konto-loeschen">Konto löschen</Link>. Kommst du
        nicht mehr an dein Konto, genügt eine formlose E-Mail an {MAIL}. Abgeschlossene
        Online-Runden werden nicht dauerhaft aufbewahrt.
      </p>

      <h2>7. Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17),
        Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch
        gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Erteilte
        Einwilligungen kannst du jederzeit mit Wirkung für die Zukunft widerrufen. Eine formlose
        E-Mail genügt.
      </p>
      <p>
        Außerdem hast du das Recht, dich bei einer Datenschutz-Aufsichtsbehörde zu beschweren, z.B.
        bei der Landesbeauftragten für Datenschutz und Informationsfreiheit Nordrhein-Westfalen (
        <Extern href="https://www.ldi.nrw.de">ldi.nrw.de</Extern>
        ).
      </p>

      <h2>8. Datensicherheit</h2>
      <p>
        Die Übertragung erfolgt durchgehend verschlüsselt (TLS/HTTPS). Der Zugriff auf die Datenbank
        ist durch serverseitige Sicherheitsregeln so beschränkt, dass jede Person ausschließlich
        ihre eigenen Daten lesen und schreiben kann; die öffentliche Rangliste liest eine eigens
        dafür gebaute Ansicht, die nur Benutzername, Spiel und Zahlen enthält. Passwörter werden nie
        im Klartext gespeichert.
      </p>

      <h2>9. Änderungen dieser Erklärung</h2>
      <p>
        Wir passen diese Erklärung an, wenn sich die App oder die Rechtslage ändert. Die jeweils
        aktuelle Fassung findest du auf dieser Seite.
      </p>
    </>
  )
}

function TextEn() {
  // Im Browser kann es freiwillige Videos über AdSense geben; AdMob gilt immer (Android-App).
  const adsense = werbeAnbieter() === 'adsense'
  return (
    <>
      <p>
        <em>
          This is a translation for your convenience. If the two versions differ, the German version
          applies.
        </em>
      </p>

      <h2>1. Controller</h2>
      <Anbieter inhaber="Owner" land="Germany" />

      <h2>2. In short</h2>
      <p>
        TE-Mini Games is a collection of small games. We ourselves use{' '}
        <strong>no tracking and no analytics services</strong>, do not sell any data and do not use
        it for any other purpose.
      </p>
      <p>
        <strong>The Android app shows ads from Google AdMob:</strong> a banner at the bottom and, in
        some games, an optional ad video you can watch to get help (see section 5).{' '}
        {adsense
          ? 'In the browser there are only the optional ad videos, via Google AdSense.'
          : 'In the browser there are no ads.'}
      </p>
      <p>
        <strong>Without an account, everything stays on your device.</strong> You can play every
        game as a guest; points, levels and badges are then stored only in your browser&apos;s
        storage and never reach us.
      </p>

      <h2>3. What data is processed</h2>

      <h3>a) On your device (always)</h3>
      <p>
        The app stores in your device&apos;s browser (IndexedDB and localStorage): progress and
        level per game, results, personal records, badges, your chosen face (avatar), streak, the
        rounds of family mode, your own word lists for “Find the Imposter”, the number of failed
        attempts per Bee Flow level (this is what unlocks the bonus slot), the dumpling you chose in
        Squishy Dumplings, your Trapbound progress (unlocked levels, deaths, best times, crystals
        found, sound and control settings) and your Sudoku progress (unlocked tiers, best times,
        unfinished puzzles including notes and timer, settings). It also stores your chosen language
        and whether you play as a guest or with an account. This data only leaves your device if you
        create an account (see b). You delete it by clearing the site data in your browser.
      </p>
      <p>
        <strong>Microphone – only in the game “Backwards”.</strong> There you record a word and the
        game plays it backwards. Recording starts only when you tap “Start recording” and lasts only
        until you stop; your browser or device asks for permission first. The recording stays in
        your device&apos;s working memory: it is not stored, not transmitted, and it is overwritten
        after every round – at the latest when you leave the game. Without the permission, only this
        one game is unavailable.
      </p>

      <h3>b) With an account (optional)</h3>
      <p>
        If you create an account, we process: your <strong>email address</strong> and{' '}
        <strong>password</strong> (stored by us only in hashed form), a{' '}
        <strong>username you choose yourself</strong>, a display name and your chosen face, as well
        as your game progress (XP, player level, streak, level per game, results, records, badges).
        The purpose is to make your progress available on several devices. Legal basis: Art. 6(1)(b)
        GDPR (performance of a contract).
      </p>

      <h3>c) Public leaderboard</h3>
      <p>
        As soon as you give yourself a <strong>username</strong>, you appear on the leaderboard.
        Others can then see: username, game, points, XP collected, number of rounds and the level
        reached — also on the level map.{' '}
        <strong>If you have no username, you do not appear there</strong>; the username is your
        sign-up for the leaderboard. Your email address, display name and everything else are not
        visible. Legal basis: consent (Art. 6(1)(a) GDPR), which you withdraw by removing your
        username.
      </p>

      <h3>d) Online rounds with friends (optional)</h3>
      <p>
        For shared rounds (Marksmen Round, Find the Imposter, Who am I?, Categories, Yahtzee-style
        Dice, Mau-Mau, Last Card, Texas Hold&apos;em, Schützenopoly, Chess, Dots and Boxes,
        Checkers, Nine Men&apos;s Morris, Sea Battle) we store for the duration of the round: the
        name you type in for this round, your seat at the table and what you do in the round –
        depending on the game your role, your vote in polls, your answers, rolls, cards or moves.
        Only the other players in the same round can see this; the cards in your hand and the fleet
        you placed are visible only to you. If you make a table public, signed-in users see the game
        code and the names of those already seated in the &quot;Open games&quot; list. Legal basis:
        Art. 6(1)(b) GDPR.
      </p>

      <h3>e) Technical data</h3>
      <p>
        When you open the app, our service providers necessarily receive server log data (e.g. IP
        address, time, resource requested). It is used for delivery, stability and security (Art.
        6(1)(f) GDPR).
      </p>
      <p>
        <strong>We do not set cookies.</strong> The app remembers things in the local storage of the
        browser or the app. In the Android app, Google AdMob loads ads; depending on your choice in
        the consent window, Google may use identifiers such as your device&apos;s advertising ID
        (see section 5).
        {adsense &&
          ' In the browser, Google AdSense is only loaded when a game offers an ad video.'}
      </p>

      <h2>4. Children</h2>
      <p>
        The games are suitable for children. An account is <strong>not required</strong> — as a
        guest, everything works except the leaderboard and online rounds. If an account is created
        for a child, a parent or guardian should do so. When choosing a username, please keep in
        mind that it is publicly visible; a nickname is better than a real name.
      </p>

      <h2>5. Service providers we use</h2>

      <h3>Supabase (account, database, online rounds)</h3>
      <p>
        Supabase Inc., 970 Toa Payoh North, Singapore. We use Supabase for sign-in, storing game
        progress and online rounds. The database is located in the region selected for the project;
        data may be transferred to third countries, safeguarded by EU standard contractual clauses.
        Details: <Extern href="https://supabase.com/privacy">supabase.com/privacy</Extern>
      </p>

      <h3>Cloudflare (delivery)</h3>
      <p>
        Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, USA (for EU customers:
        Cloudflare Germany GmbH). The app is delivered via Cloudflare Pages. Cloudflare is certified
        under the EU-U.S. Data Privacy Framework. Details:{' '}
        <Extern href="https://www.cloudflare.com/privacypolicy/">
          cloudflare.com/privacypolicy
        </Extern>
      </p>

      <h3>PayPal (only if you donate)</h3>
      <p>
        The donate button on the home page is a plain link to <strong>paypal.me</strong> —{' '}
        <strong>not an embedded payment widget</strong>. Unless you tap it, no data is sent to
        PayPal. After that, PayPal&apos;s privacy policy applies (PayPal (Europe) S.à r.l. et Cie,
        S.C.A., Luxembourg). We only learn about a donation what PayPal shows us; we store nothing
        about it in the app.
      </p>

      <h3>Advertising with Google AdMob (Android app)</h3>
      <p>
        Provider: Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland. In the
        Android app, a <strong>banner at the bottom of the screen</strong> shows ads from Google
        AdMob. In addition, some games offer an <strong>optional</strong> short ad video in exchange
        for help – such as a hint, more time or a second try. There is no banner on the privacy,
        legal notice and delete account pages. Ads are limited to content suitable for all ages.
      </p>
      <p>
        Google is an <strong>independent controller</strong> for the processing related to the ads.
        Google processes in particular your device&apos;s <strong>advertising ID</strong> (Android
        advertising ID; you can reset or delete it in your Android settings), your{' '}
        <strong>IP address</strong> (and an approximate location derived from it),{' '}
        <strong>device information</strong> such as model, operating system, language and app
        version, information about which ads were shown, watched or tapped, and diagnostic data.
        Google uses this data to deliver and measure ads, to prevent fraud and – with your consent –
        to personalise ads.
      </p>
      <p>
        <strong>Consent:</strong> Before the first ad is loaded, a Google window (User Messaging
        Platform) asks whether and for what Google may use your data. The legal basis for
        personalised ads and for accessing information on your device is your consent (Art. 6(1)(a)
        GDPR, § 25(1) TDDDG, formerly TTDSG). If you do not consent, Google only shows
        non-personalised ads; the legal basis for that is our legitimate interest in funding the
        free app through advertising (Art. 6(1)(f) GDPR).
      </p>
      <p>
        Data may be transferred to Google LLC in the USA. Google LLC is certified under the EU-U.S.
        Data Privacy Framework, for which the EU Commission has found an adequate level of data
        protection (Art. 45 GDPR). More on how Google uses data in advertising:{' '}
        <Extern href="https://policies.google.com/technologies/ads">
          policies.google.com/technologies/ads
        </Extern>
      </p>
      <p>
        <strong>Withdrawal:</strong> You can change your choice and withdraw your consent at any
        time with effect for the future – in the app at the very bottom of the home page under{' '}
        <strong>“Privacy settings for ads”</strong>
        {inDerApp() || adsense ? (
          <>
            {' '}
            or right here:{' '}
            <button type="button" className={styles.linkKnopf} onClick={einwilligungAendern}>
              Privacy settings for ads
            </button>
          </>
        ) : (
          '.'
        )}
      </p>

      {adsense && (
        <>
          <h3>Google AdSense (optional ad videos only, browser)</h3>
          <p>
            In the browser, the optional ad videos come from Google AdSense (Google Ireland Limited,
            as above). Google is only loaded when a game offers such a video, not when the app
            starts; you never have to watch it. Google processes in particular your IP address,
            device and browser details and whether a video was watched, and may use cookies or
            similar identifiers. Consent, legal bases, transfer to the USA and withdrawal work as
            described above for AdMob.
          </p>
        </>
      )}

      <h2>6. Retention and deletion</h2>
      <p>
        Account data is kept as long as the account exists. In the app, under{' '}
        <strong>Profile → Account &amp; sign-in</strong>, you can reset your progress – and at the
        very bottom you can also <strong>delete your account completely</strong>. This removes your
        account, sign-in, saved games, best scores, badges and leaderboard entries immediately and
        permanently; how to do it is described on the{' '}
        <Link to="/konto-loeschen">Delete account</Link> page. If you can no longer access your
        account, a simple email to {MAIL} is enough. Finished online rounds are not kept
        permanently.
      </p>

      <h2>7. Your rights</h2>
      <p>
        You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17),
        restriction of processing (Art. 18), data portability (Art. 20) and to object to processing
        based on legitimate interests (Art. 21). You can withdraw any consent you have given at any
        time with effect for the future. A simple email is enough.
      </p>
      <p>
        You also have the right to lodge a complaint with a data protection supervisory authority,
        e.g. the State Commissioner for Data Protection and Freedom of Information of North
        Rhine-Westphalia (<Extern href="https://www.ldi.nrw.de">ldi.nrw.de</Extern>
        ).
      </p>

      <h2>8. Data security</h2>
      <p>
        All data is transmitted encrypted (TLS/HTTPS). Access to the database is restricted by
        server-side security rules so that each person can only read and write their own data; the
        public leaderboard reads a view built specifically for it, which contains only username,
        game and numbers. Passwords are never stored in plain text.
      </p>

      <h2>9. Changes to this policy</h2>
      <p>
        We update this policy when the app or the law changes. You will always find the current
        version on this page.
      </p>
    </>
  )
}
