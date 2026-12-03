/**
 * Der Werbebanner in der Android-App: ein adaptiver Banner unten, für alle.
 *
 * Entscheidung (03.12.2026, Thomas): Zu den freiwilligen Belohnungsvideos
 * (services/werbungAdmob.ts) kommt ein Banner. Was dafür gilt:
 *
 *  - **Nur dieser eine Banner, unten.** Keine Vollbild-, Interstitial- oder
 *    App-Open-Anzeigen, kein eigenes Neuladen -- wie oft der Banner wechselt,
 *    entscheidet allein die Einstellung des Anzeigenblocks in AdMob.
 *  - **Er verdeckt nichts.** Das Plugin meldet die Höhe des Banners; die
 *    steht dann als `--werbebanner-hoehe` auf <html>, und die Seiten rücken
 *    um genau so viel nach oben (styles/global.css). Wer etwas unten am
 *    Bildschirm festmacht, rechnet sie ab -- tests/werbebanner-platz.test.ts
 *    passt darauf auf.
 *  - **Erst die Einwilligung, dann der Banner.** Googles UMP-Fenster
 *    (`admobVorbereiten`) läuft vorher; nur wenn danach Werbung angefragt
 *    werden darf, wird ein Banner geladen.
 *  - **Nicht auf den Rechtsseiten** (Datenschutz, Impressum, Konto löschen):
 *    Wer dort die Einstellungen für Werbung sucht, soll keine Werbung sehen.
 *  - **Nur in der App.** Im Browser gibt es keinen Banner.
 */
import { admobVorbereiten, inDerApp } from './werbungAdmob'

/* ================================================================== */
/*  DER SCHALTER FÜR ECHTE WERBUNG -- die einzige Stelle.              */
/*                                                                     */
/*  false = nur Googles Testbanner.                                    */
/*  true  = der echte Anzeigenblock unten (AdMob, „Banner“).           */
/*                                                                     */
/*  Freigegeben am 03.12.2026 von Thomas: „echte Werbung direkt,       */
/*  kein Test“. Zurück auf Testanzeigen: true durch false ersetzen.    */
/* ================================================================== */
export const ECHTE_WERBUNG_FREIGEGEBEN = true

/** Der echte Banner-Anzeigenblock aus AdMob (angelegt 03.12.2026). */
export const ECHTE_BANNER_ID = 'ca-app-pub-9622372327277679/9409852978'

/** Googles öffentlicher Test-Anzeigenblock für adaptive Banner. */
export const TEST_BANNER_ID = 'ca-app-pub-3940256099942544/9214589741'

/** Die Seiten ohne Banner. */
const OHNE_BANNER = ['/datenschutz', '/impressum', '/konto-loeschen']

/**
 * Nach einem Fehlschlag (kein Netz, keine Anzeige) frühestens so spät neu --
 * und nach jedem weiteren doppelt so spät, höchstens alle 30 Minuten.
 * Jeder Versuch baut in Android eine eigene kleine Webansicht für die Anzeige
 * auf, im Hauptfaden der App. Kam keine Anzeige (etwa weil der Block nicht
 * zur App-ID des Pakets passt), lief das vorher jede Minute beim nächsten
 * Seitenwechsel -- und bremste genau dann den Start des Spiels.
 */
const NEUER_VERSUCH_MS = 60_000
const LAENGSTE_PAUSE_MS = 30 * 60_000

/**
 * So lange nach einem Seitenwechsel wartet der erste Versuch: Erst steht
 * das Spiel, dann kommt der Banner.
 */
const STARTVERZOEGERUNG_MS = 2000

interface Bannerwahl {
  id: string
  test: boolean
}

/**
 * Welcher Anzeigenblock geladen wird. Echt nur, wenn der Schalter oben an
 * ist und die ID wie eine echte aussieht -- und nie, solange in Cloudflare
 * `VITE_WERBUNG_TEST=on` steht.
 */
export function bannerWahl(
  freigegeben: boolean = ECHTE_WERBUNG_FREIGEGEBEN,
  echteId: string = ECHTE_BANNER_ID,
  testErzwungen: boolean = import.meta.env.VITE_WERBUNG_TEST === 'on',
): Bannerwahl {
  const gueltig = /^ca-app-pub-\d{10,20}\/\d{5,15}$/.test(echteId.trim())
  if (!freigegeben || !gueltig || testErzwungen) return { id: TEST_BANNER_ID, test: true }
  return { id: echteId.trim(), test: false }
}

/** Gehört auf diese Seite ein Banner? */
export function bannerAufSeite(pfad: string): boolean {
  const ohneSchraegstrich = pfad.length > 1 ? pfad.replace(/\/+$/, '') : pfad
  return !OHNE_BANNER.includes(ohneSchraegstrich)
}

/* ---------------------------------------------------------- Zustand */

type Stand = 'aus' | 'startet' | 'da'

let stand: Stand = 'aus'
let gewuenscht = false
let letzterFehlschlag = -Infinity
let fehlschlaege = 0
let hoererAngemeldet = false
let verzoegerungMs = STARTVERZOEGERUNG_MS

/** Nur für Tests: alles zurück, ohne Startverzögerung (außer angegeben). */
export function setzeBannerFuerTests(neu: { verzoegerungMs?: number } = {}): void {
  stand = 'aus'
  gewuenscht = false
  letzterFehlschlag = -Infinity
  fehlschlaege = 0
  hoererAngemeldet = false
  verzoegerungMs = neu.verzoegerungMs ?? 0
  setzeHoehe(0)
}

function fehlgeschlagen(): void {
  stand = 'aus'
  fehlschlaege++
  letzterFehlschlag = Date.now()
  setzeHoehe(0)
}

/** Wie lange nach dem letzten Fehlschlag gewartet wird. */
export function pauseNachFehlschlaegen(anzahl: number): number {
  if (anzahl <= 0) return 0
  return Math.min(NEUER_VERSUCH_MS * 2 ** (anzahl - 1), LAENGSTE_PAUSE_MS)
}

/**
 * Die Höhe des Banners als CSS-Variable. Ein „resize“ hinterher, damit
 * auch, was mit der Fenstergröße rechnet (Emberwake, Effekte), nachzieht.
 */
function setzeHoehe(px: number): void {
  if (typeof document === 'undefined') return
  const wert = `${Math.max(0, Math.round(px))}px`
  const root = document.documentElement
  if (root.style.getPropertyValue('--werbebanner-hoehe') === wert) return
  root.style.setProperty('--werbebanner-hoehe', wert)
  window.dispatchEvent(new Event('resize'))
}

async function plugin() {
  return import('@capacitor-community/admob')
}

async function hoererAnmelden(): Promise<void> {
  if (hoererAngemeldet) return
  hoererAngemeldet = true
  const { AdMob, BannerAdPluginEvents } = await plugin()
  await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (groesse) => {
    // Versteckt meldet das Plugin 0 -- dann rückt die Seite wieder zurück.
    setzeHoehe(gewuenscht ? groesse.height : 0)
  })
  await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
    // Das Plugin räumt den Banner dabei selbst ab (Höhe 0). Später neu.
    fehlgeschlagen()
  })
  await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
    fehlschlaege = 0
  })
}

async function starten(): Promise<void> {
  stand = 'startet'
  try {
    // Erst das Spiel, dann der Banner.
    if (verzoegerungMs > 0) await new Promise((r) => window.setTimeout(r, verzoegerungMs))
    if (!gewuenscht) {
      stand = 'aus' // inzwischen auf einer Rechtsseite -- beim Verlassen neu
      return
    }
    // Erst die Einwilligung -- ohne sie (wo nötig) kein Banner.
    if (!(await admobVorbereiten())) {
      fehlgeschlagen()
      return
    }
    await hoererAnmelden()
    const { AdMob, BannerAdPosition, BannerAdSize } = await plugin()
    const wahl = bannerWahl()
    await AdMob.showBanner({
      adId: wahl.id,
      isTesting: wahl.test,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
    })
    stand = 'da'
    // Inzwischen auf eine Rechtsseite gewechselt? Dann gleich verstecken.
    if (!gewuenscht) await AdMob.hideBanner()
  } catch {
    fehlgeschlagen()
  }
}

/**
 * Die App sagt bei jedem Seitenwechsel, ob der Banner zu sehen sein soll.
 * Wirft nie. Im Browser tut es nichts.
 */
export async function bannerZeigen(sichtbar: boolean): Promise<void> {
  if (!inDerApp()) return
  gewuenscht = sichtbar
  try {
    if (stand === 'aus') {
      if (!sichtbar) return
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return
      if (Date.now() - letzterFehlschlag < pauseNachFehlschlaegen(fehlschlaege)) return
      await starten()
      return
    }
    if (stand === 'startet') return // starten() schaut am Ende selbst nach
    const { AdMob } = await plugin()
    if (sichtbar) await AdMob.resumeBanner()
    else await AdMob.hideBanner()
  } catch {
    /* Ein Banner, der nicht will, darf die App nicht stören. */
  }
}

/** Kommt das Netz zurück, nach einem Fehlschlag gleich neu versuchen. */
export function beiNetzNeuVersuchen(): () => void {
  const neu = () => {
    letzterFehlschlag = -Infinity
    if (gewuenscht) void bannerZeigen(true)
  }
  window.addEventListener('online', neu)
  return () => window.removeEventListener('online', neu)
}
