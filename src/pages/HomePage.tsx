/**
 * Die Startseite.
 *
 * Aufbau nach Thomas' Entwurf vom 06.09.2026 (Nachmittag): oben die Marke
 * mit Menü und Avatar, darunter die Begrüßung, dann der Spielstand als
 * eine zusammenhängende Leiste, vier Reiter, und ganz unten die Spiele.
 *
 * Die Reiter sind keine Verzierung: Rangliste, Erfolge und Tagesziel waren
 * vorher Kacheln zwischen den Spielen. Jetzt zeigen sie hier direkt das
 * Wichtigste und verweisen für den Rest auf ihre Seite -- die Kachelfläche
 * bleibt den Spielen vorbehalten, wie im Entwurf.
 *
 * Bewegung (30.10.2026): Der Kopf bekommt schwebende 3D-Spielsachen, die
 * Kacheln kommen gestaffelt herein und neigen sich unter der Maus, der
 * Reiter gleitet, das Menü fährt hoch. Alles davon ist Schmuck: Ohne 3D
 * oder mit „Bewegung reduzieren" steht dieselbe Seite still da.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Link } from 'react-router-dom'
import styles from './HomePage.module.css'
import { getOrCreateGuestProfile, getRecentResults, type LocalProfile } from '@/offline'
import { getUnlockedAchievements } from '@/offline/achievements'
import {
  xpProgressInLevel,
  levelFromTotalXp,
  ACHIEVEMENTS,
  getDailyChallenge,
  todayKey,
  aufgabenFuerTag,
  fortschritt,
  standFuer,
  vorschlagFuer,
  leseTagesstand,
  leseGefeiertesLevel,
  schreibeGefeiertesLevel,
  aufFeiern,
  AUFGABE_XP,
  ALLE_AUFGABEN_XP,
  type Tagesstand,
} from '@/progression'
import { aufgabenText } from '@/components/feier/aufgabenText'
import type { AchievementId } from '@/progression/achievements'
import { InstallButton } from '@/components/install/InstallButton'
import { SprachKnopf } from '@/i18n/SprachKnopf'
import { useSprache, spielName } from '@/i18n/sprache'
import { getAvatar } from '@/profile/avatars'
import { LogoMark } from '@/components/brand/LogoMark'
import { DATA_PULLED_EVENT } from '@/services/remotePull'
import { getRemoteOverall, gameLabel, type OverallEntry } from '@/services/leaderboard'
import { StartBuehne } from '@/components/drei/StartBuehne'
import { einwilligungAendern, werbungAktiv } from '@/services/werbung'
import { inDerApp } from '@/services/werbungAdmob'
import {
  SPIELE_KACHELN,
  spielDesTages,
  SPIEL_GRUPPEN,
  gruppeVon,
  kachelFuer,
  type SpielGruppe,
} from './spiele-katalog'

type Reiter = 'spiele' | 'rangliste' | 'erfolge' | 'tagesziel'

const REITER: { id: Reiter }[] = [
  { id: 'spiele' },
  { id: 'rangliste' },
  { id: 'erfolge' },
  { id: 'tagesziel' },
]

export function HomePage() {
  const { t, sprache } = useSprache()
  const [profile, setProfile] = useState<LocalProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [reiter, setReiter] = useState<Reiter>('spiele')
  const [menueOffen, setMenueOffen] = useState(false)
  const [gruppe, setGruppe] = useState<SpielGruppe | 'alle'>('alle')
  const sichtbareSpiele =
    gruppe === 'alle' ? SPIELE_KACHELN : SPIELE_KACHELN.filter((k) => gruppeVon(k.id) === gruppe)

  const ladeProfil = useCallback(async () => {
    try {
      return await getOrCreateGuestProfile()
    } catch (err) {
      console.error('[HomePage] failed to load profile', err)
      const jetzt = new Date().toISOString()
      return {
        id: 'guest',
        displayName: 'Gast',
        avatar: null,
        totalXp: 0,
        playerLevel: 1,
        streakDays: 0,
        lastPlayedAt: null,
        createdAt: jetzt,
        updatedAt: jetzt,
      } satisfies LocalProfile
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void ladeProfil().then((p) => {
      if (cancelled) return
      setProfile(p)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [ladeProfil])

  // XP und Level ändern sich, wenn ein Abgleich den Kontostand nachzieht.
  useEffect(() => {
    const onPulled = () => {
      void ladeProfil().then(setProfile)
    }
    window.addEventListener(DATA_PULLED_EVENT, onPulled)
    return () => window.removeEventListener(DATA_PULLED_EVENT, onPulled)
  }, [ladeProfil])

  // Und wenn eine Tagesaufgabe XP gebracht hat.
  useEffect(() => aufFeiern(() => void ladeProfil().then(setProfile)), [ladeProfil])

  // Das Level, ab dem gefeiert wird, beim ersten Besuch festhalten -- sonst
  // feierte die erste Runde nach dem Einbau ein längst erreichtes Level.
  useEffect(() => {
    if (!profile) return
    if (leseGefeiertesLevel(profile.id) === null) {
      schreibeGefeiertesLevel(profile.id, levelFromTotalXp(profile.totalXp))
    }
  }, [profile])

  const totalXp = profile?.totalXp ?? 0
  const streakDays = profile?.streakDays ?? 0
  const xpProgress = xpProgressInLevel(totalXp)
  // Ring und Zahl sollen zusammenpassen: Das Level folgt aus den XP, auch
  // wenn das gespeicherte Profil nach einem Abgleich kurz hinterherhängt.
  const playerLevel = Math.max(profile?.playerLevel ?? 1, xpProgress.level)
  const fehlend = Math.max(0, xpProgress.needed - xpProgress.current)
  const anteil = Math.max(
    2,
    Math.min(100, (xpProgress.current / Math.max(1, xpProgress.needed)) * 100),
  )

  const xpAnzeige = useHochzaehlen(loading ? 0 : totalXp)

  return (
    <main className={styles.page}>
      <StartBuehne>
        <header className={styles.kopf}>
          <button
            type="button"
            className={styles.menueKnopf}
            onClick={() => setMenueOffen(true)}
            aria-label={t.start.menueOeffnen}
          >
            <span aria-hidden="true">⋮</span>
          </button>

          <div className={styles.marke}>
            <span className={styles.logo}>
              <LogoMark size={44} />
            </span>
            <h1 className={styles.markenName}>
              <span className={styles.markenTe}>TE</span> MINI GAMES
            </h1>
            <p className={styles.markenSpruch}>{t.marke.spruch}</p>
          </div>

          <div className={styles.kopfRechts}>
            <SprachKnopf />
            <Link to="/profile" className={styles.avatarKnopf} aria-label={t.start.profil}>
              <span className={styles.avatarGesicht} aria-hidden="true">
                {getAvatar(profile?.avatar).emoji}
              </span>
            </Link>
          </div>
        </header>

        <div className={styles.willkommen}>
          <h2 className={styles.willkommenTitel}>{t.start.titel}</h2>
          <p className={styles.willkommenText}>{t.start.untertitel}</p>
        </div>
      </StartBuehne>

      {/*
       * Spielerkarte (03.11.2026): Das Level steht in einem Ring, der sich mit
       * den XP bis zum nächsten Level füllt; XP und Serie daneben als Chips.
       */}
      <section
        className={styles.standLeiste}
        aria-label={t.start.fortschrittBereich}
        aria-busy={loading}
      >
        <div
          className={styles.levelRing}
          style={{ '--anteil': `${loading ? 0 : anteil}%` } as CSSProperties}
        >
          <span className={styles.ringKern}>
            <span className={styles.standLabel}>{t.start.level}</span>
            <span className={styles.ringZahl}>{loading ? '…' : playerLevel}</span>
          </span>
        </div>

        <div className={styles.standChips}>
          <div className={`${styles.standTeil} ${styles.chipXp}`}>
            <span className={styles.chipIcon} aria-hidden="true">
              ⚡
            </span>
            <span>
              <span className={styles.standLabel}>{t.start.xp}</span>
              <span className={styles.standWert}>
                {loading ? '…' : xpAnzeige.toLocaleString(sprache)}
              </span>
            </span>
          </div>
          <div
            className={`${styles.standTeil} ${styles.chipSerie} ${
              streakDays > 0 ? styles.chipAn : ''
            }`}
          >
            <span className={styles.chipIcon} aria-hidden="true">
              🔥
            </span>
            <span>
              <span className={styles.standLabel}>{t.start.serie}</span>
              <span className={styles.standWert}>
                {loading ? (
                  '…'
                ) : streakDays > 0 ? (
                  <span aria-label={t.start.serieTage(streakDays)}>
                    {streakDays}
                    <span className={styles.einheit} aria-hidden="true">
                      {' '}
                      {t.start.serieEinheit(streakDays)}
                    </span>
                  </span>
                ) : (
                  '—'
                )}
              </span>
            </span>
          </div>
        </div>

        {!loading && (
          <div className={styles.fortschritt}>
            <p className={styles.fortschrittText}>
              {t.start.nochBisLevel(fehlend, xpProgress.level + 1)}
            </p>
            <div
              className={styles.spur}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={xpProgress.needed}
              aria-valuenow={xpProgress.current}
              aria-label={t.start.fortschrittZuLevel(xpProgress.level + 1)}
            >
              <span className={styles.fuellung} style={{ width: `${anteil}%` }} />
            </div>
          </div>
        )}
      </section>

      <HeuteKarte profile={loading ? null : profile} />

      <ReiterLeiste aktiv={reiter} onWahl={setReiter} />

      {/* Der Schlüssel lässt den Inhalt bei jedem Wechsel neu hereingleiten. */}
      <div key={reiter} className={styles.reiterInhalt}>
        {reiter === 'spiele' && <ZuletztGespielt />}
        {reiter === 'rangliste' && <RanglisteKurz />}
        {reiter === 'erfolge' && <ErfolgeKurz />}
        {reiter === 'tagesziel' && <TageszielKurz />}
      </div>

      <InstallButton />

      <section className={styles.spiele}>
        <h2 className={styles.abschnittTitel}>{t.start.spieleEntdecken}</h2>
        <p className={styles.abschnittText}>{t.start.spieleEntdeckenText}</p>

        <SpielDesTages />

        {/* Wer mitspielen will, statt selbst zu eröffnen: alle öffentlichen
            Räume aller Online-Spiele auf einer Seite (12.09.2026, Thomas). */}
        <Link to="/offene-spiele" className={styles.offeneSpiele}>
          <span aria-hidden="true">🌐</span> {t.start.offeneSpiele}
        </Link>

        <div className={styles.gruppen} role="group" aria-label={t.start.spieleFiltern}>
          {[{ id: 'alle' as const, icon: '✨' }, ...SPIEL_GRUPPEN].map((g) => (
            <button
              key={g.id}
              type="button"
              className={styles.gruppe}
              aria-pressed={gruppe === g.id}
              onClick={() => setGruppe(g.id)}
            >
              <span aria-hidden="true">{g.icon}</span> {t.gruppen[g.id]}
            </button>
          ))}
        </div>

        {/* Der Schlüssel lässt die Kacheln nach jedem Filterwechsel neu
            hereinkommen, statt dass sie einfach verschwinden. */}
        <nav key={gruppe} className={styles.kacheln} aria-label={t.start.reiterSpiele}>
          {sichtbareSpiele.map((k, i) => (
            <article
              key={k.id}
              className={styles.kachel}
              data-game={k.id}
              style={{ '--i': i } as React.CSSProperties}
              onPointerMove={kachelNeigen}
              onPointerLeave={kachelGerade}
            >
              <span className={styles.kachelLicht} aria-hidden="true" />
              <div className={styles.kachelKopf}>
                <span className={styles.kachelIcon} aria-hidden="true">
                  {k.icon}
                </span>
              </div>
              <span className={styles.kachelArt}>{t.spielarten[k.art]}</span>
              <h3
                className={`${styles.kachelName} ${
                  langesWort(t.spiele[k.id]) ? styles.kachelNameLang : ''
                }`}
              >
                {t.spiele[k.id]}
              </h3>
              <Link to={k.pfad} className={styles.kachelKnopf}>
                <span className={styles.kachelPfeil} aria-hidden="true">
                  ▶
                </span>
                <span className={styles.kachelZiel}>
                  {t.start.spielen} – {t.spiele[k.id]}
                </span>
              </Link>
            </article>
          ))}
        </nav>
      </section>

      {/* Unter den Kacheln, nicht dazwischen: Das Spiel soll zuerst ein Spiel
          sein. Bewusst ein schlichter Verweis statt eines PayPal-Skripts --
          eingebundene Zahlungs-Widgets bringen fremdes Nachverfolgen mit, und
          fuer paypal.me braucht es nichts davon. */}
      <footer className={styles.spende}>
        <p className={styles.spendeText}>
          {inDerApp()
            ? t.start.spendeTextApp
            : werbungAktiv()
              ? t.start.spendeTextMitWerbung
              : t.start.spendeText}
        </p>
        <a
          className={styles.spendeKnopf}
          href="https://paypal.me/ThomasElsen"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span aria-hidden="true">☕</span> {t.start.spendeKnopf}
        </a>
        <p className={styles.spendeKlein}>{t.start.spendeHinweis}</p>

        {/* Pflichtangaben. Sie stehen hier unten, wo man sie sucht -- und seit
            es einen Spenden-Knopf gibt, gehoeren sie ohnehin dazu. */}
        <p className={styles.rechtliches}>
          <Link to="/impressum">{t.recht.impressum}</Link>
          <span aria-hidden="true"> · </span>
          <Link to="/datenschutz">{t.recht.datenschutz}</Link>
          {/* In der App gibt es Werbung -- dann gehört der Widerruf dorthin,
              wo man ihn ohne Suchen findet (services/werbebanner.ts). */}
          {inDerApp() && (
            <>
              <span aria-hidden="true"> · </span>
              <button type="button" className={styles.rechtKnopf} onClick={einwilligungAendern}>
                {t.recht.werbeEinstellungen}
              </button>
            </>
          )}
        </p>
      </footer>

      {menueOffen && <Menue onSchliessen={() => setMenueOffen(false)} />}
    </main>
  )
}

/* --------------------------------------------------------------- Heute */

/** Der Kalendertag vor `datum`, als YYYY-MM-DD (über den Tag, nicht 24 h: Zeitumstellung). */
function gesternKey(datum: Date = new Date()): string {
  return todayKey(new Date(datum.getFullYear(), datum.getMonth(), datum.getDate() - 1))
}

/**
 * „Heute" (25.11.2026, Thomas: „dass man mehr gebunden wird an die Spiele"):
 * die drei Tagesaufgaben mit Fortschritt und eine freundliche Zeile zur
 * Serie. Jede Aufgabe führt in ein Spiel, das sie voranbringt.
 *
 * Bewusst ohne Druck: keine Uhr bis Mitternacht, kein „sonst verfällt",
 * nichts zu kaufen. Was erledigt ist, bleibt erledigt. Regeln und Zahlen in
 * docs/design/bindung/README.md.
 */
function HeuteKarte({ profile }: { profile: LocalProfile | null }) {
  const { t } = useSprache()
  const userId = profile?.id ?? 'guest'
  const [stand, setStand] = useState<Tagesstand | null>(null)
  const datum = stand?.datum ?? todayKey()

  useEffect(() => {
    const lade = () => setStand(standFuer(leseTagesstand(userId), todayKey()))
    lade()
    // Wer die App über Mitternacht offen lässt, sieht beim Zurückkommen die neuen.
    window.addEventListener('focus', lade)
    const ab = aufFeiern(lade)
    return () => {
      window.removeEventListener('focus', lade)
      ab()
    }
  }, [userId])

  const aufgaben = aufgabenFuerTag(datum)
  const zuege = stand?.zuege ?? []
  const erledigt = stand?.erledigt ?? []

  const streakDays = profile?.streakDays ?? 0
  const serienTag = profile?.streakDate ?? null
  const serie =
    profile === null
      ? null
      : streakDays > 0 && serienTag === todayKey()
        ? { text: t.bindung.serieHeute(streakDays), an: true }
        : streakDays > 0 && serienTag === gesternKey()
          ? { text: t.bindung.serieHalten(streakDays), an: false }
          : { text: t.bindung.serieStarten, an: false }

  return (
    <section className={styles.heute} aria-label={t.bindung.aufgabenBereich}>
      <div className={styles.heuteKopf}>
        <h2 className={styles.heuteTitel}>{t.bindung.heute}</h2>
        <p className={styles.heuteHinweis}>{t.bindung.heuteHinweis}</p>
      </div>

      {serie && (
        <p className={`${styles.heuteSerie} ${serie.an ? styles.heuteSerieAn : ''}`}>
          <span aria-hidden="true">🔥</span> {serie.text}
        </p>
      )}

      <ul className={styles.aufgaben}>
        {aufgaben.map((a, i) => {
          const ist = fortschritt(a, zuege)
          const fertig = erledigt.includes(a.id) || ist >= a.ziel
          const kachel = kachelFuer(vorschlagFuer(a, zuege, datum))
          const satz = aufgabenText(a, t)
          const inhalt = (
            <>
              <span className={styles.aufgabeIcon} aria-hidden="true">
                {fertig ? '✓' : (kachel?.icon ?? '🎮')}
              </span>
              <span className={styles.aufgabeMitte}>
                <span className={styles.aufgabeText}>{satz}</span>
                <span
                  className={styles.aufgabeSpur}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={a.ziel}
                  aria-valuenow={ist}
                  aria-label={satz}
                >
                  <span
                    className={styles.aufgabeFuellung}
                    style={{ width: `${Math.max(fertig ? 100 : 4, (ist / a.ziel) * 100)}%` }}
                  />
                </span>
              </span>
              <span className={styles.aufgabeStand}>
                <span className={styles.aufgabeZahl}>
                  {fertig ? t.bindung.geschafft : t.bindung.stand(ist, a.ziel)}
                </span>
                <span className={styles.aufgabeXp}>{t.bindung.belohnung(AUFGABE_XP)}</span>
              </span>
            </>
          )
          return (
            <li
              key={a.id}
              className={styles.aufgabeZeile}
              data-fertig={fertig ? '' : undefined}
              style={{ '--i': i } as CSSProperties}
            >
              {kachel ? (
                <Link
                  to={kachel.pfad}
                  className={styles.aufgabe}
                  title={t.bindung.spielen(t.spiele[kachel.id])}
                >
                  {inhalt}
                </Link>
              ) : (
                <span className={styles.aufgabe}>{inhalt}</span>
              )}
            </li>
          )
        })}
      </ul>

      <p className={styles.heuteFuss}>
        {stand?.alleBelohnt ? t.bindung.alleFertig : t.bindung.alleBonus(ALLE_AUFGABEN_XP)}
      </p>
    </section>
  )
}

/* ------------------------------------------------------------ Bewegung */

/**
 * Zählt eine Zahl in gut einer halben Sekunde hoch, statt sie hinzusetzen.
 * Mit „Bewegung reduzieren" steht sie sofort da.
 */
function useHochzaehlen(ziel: number): number {
  const [wert, setWert] = useState(ziel)
  const von = useRef(0)

  useEffect(() => {
    const start = von.current
    von.current = ziel
    if (start === ziel || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setWert(ziel)
      return
    }
    const dauer = 650
    const beginn = performance.now()
    let rahmen = 0
    const schritt = (jetzt: number) => {
      const zeitanteil = Math.min(1, (jetzt - beginn) / dauer)
      const sanft = 1 - Math.pow(1 - zeitanteil, 3)
      setWert(Math.round(start + (ziel - start) * sanft))
      if (zeitanteil < 1) rahmen = requestAnimationFrame(schritt)
    }
    rahmen = requestAnimationFrame(schritt)
    return () => cancelAnimationFrame(rahmen)
  }, [ziel])

  return wert
}

/** Die Kachel neigt sich zur Maus hin. Auf dem Finger nicht -- dort drückt sie sich nur ein. */
function kachelNeigen(e: ReactPointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5
  const y = (e.clientY - r.top) / r.height - 0.5
  el.style.setProperty('--neigung-x', `${(-y * 10).toFixed(2)}deg`)
  el.style.setProperty('--neigung-y', `${(x * 12).toFixed(2)}deg`)
  el.style.setProperty('--licht-x', `${((x + 0.5) * 100).toFixed(1)}%`)
  el.style.setProperty('--licht-y', `${((y + 0.5) * 100).toFixed(1)}%`)
}

function kachelGerade(e: ReactPointerEvent<HTMLElement>) {
  const el = e.currentTarget
  el.style.removeProperty('--neigung-x')
  el.style.removeProperty('--neigung-y')
}

/* -------------------------------------------------------------- Reiter */

/**
 * Die vier Reiter mit einer Marke, die unter den aktiven gleitet. Die Marke
 * wird gemessen statt gerechnet: Ab Tablet stehen die Reiter mittig mit
 * fester Höchstbreite, da stimmt kein Prozentwert mehr.
 */
function ReiterLeiste({ aktiv, onWahl }: { aktiv: Reiter; onWahl: (r: Reiter) => void }) {
  const { t } = useSprache()
  const leiste = useRef<HTMLElement>(null)
  const [marke, setMarke] = useState<{ x: number; b: number } | null>(null)

  useLayoutEffect(() => {
    const el = leiste.current
    if (!el) return
    const messen = () => {
      const knopf = el.querySelector<HTMLElement>(`[data-reiter="${aktiv}"]`)
      if (knopf) setMarke({ x: knopf.offsetLeft, b: knopf.offsetWidth })
    }
    messen()
    // Ältere Browser (und die Testumgebung) kennen keinen ResizeObserver --
    // dann misst die Marke nur beim Wechsel.
    if (typeof ResizeObserver === 'undefined') return
    const beobachter = new ResizeObserver(messen)
    beobachter.observe(el)
    return () => beobachter.disconnect()
  }, [aktiv])

  return (
    <nav
      ref={leiste}
      className={styles.reiter}
      aria-label={t.start.bereiche}
      data-marke={marke && marke.b > 0 ? '' : undefined}
    >
      {marke && marke.b > 0 && (
        <span
          className={styles.reiterMarke}
          style={{ transform: `translateX(${marke.x}px)`, width: marke.b }}
          aria-hidden="true"
        />
      )}
      {REITER.map((r) => (
        <button
          key={r.id}
          type="button"
          data-reiter={r.id}
          className={aktiv === r.id ? styles.reiterAn : styles.reiterAus}
          onClick={() => onWahl(r.id)}
          aria-current={aktiv === r.id ? 'true' : undefined}
        >
          {t.reiter[r.id]}
        </button>
      ))}
    </nav>
  )
}

/* --------------------------------------------------------------- Menü */

/** So lange läuft das Zufahren, bevor das Menü wirklich verschwindet. */
const MENUE_ZU_MS = 220

function Menue({ onSchliessen: schliessenSofort }: { onSchliessen: () => void }) {
  const { t } = useSprache()
  const [schliesst, setSchliesst] = useState(false)
  const onSchliessen = useCallback(() => {
    setSchliesst(true)
    window.setTimeout(schliessenSofort, MENUE_ZU_MS)
  }, [schliessenSofort])

  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSchliessen()
    }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [onSchliessen])

  const eintraege = [
    { pfad: '/profile', icon: '👤', name: t.menue.profil },
    { pfad: '/family', icon: '👨‍👩‍👧', name: t.menue.familie },
    { pfad: '/daily', icon: '📅', name: t.menue.daily },
    { pfad: '/leaderboard', icon: '🏆', name: t.menue.rangliste },
    { pfad: '/achievements', icon: '🏅', name: t.menue.abzeichen },
    { pfad: '/offene-spiele', icon: '🌐', name: t.menue.offeneSpiele },
  ]
  return (
    <div
      className={`${styles.menueHintergrund} ${schliesst ? styles.menueZufahren : ''}`}
      onClick={onSchliessen}
      role="presentation"
    >
      <div
        className={styles.menueTafel}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={t.start.menue}
      >
        <span className={styles.menueGriff} aria-hidden="true" />
        <ul className={styles.menueListe}>
          {eintraege.map((e, i) => (
            <li key={e.pfad} style={{ '--i': i } as React.CSSProperties}>
              <Link to={e.pfad} onClick={onSchliessen}>
                <span aria-hidden="true">{e.icon}</span> {e.name}
              </Link>
            </li>
          ))}
        </ul>
        <button type="button" className={styles.menueZu} onClick={onSchliessen}>
          Schließen
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------- Reiterinhalte */

function Tafel({
  titel,
  hinweis,
  mehr,
  children,
}: {
  titel: string
  hinweis: string
  mehr?: { pfad: string; text: string }
  children: React.ReactNode
}) {
  return (
    <section className={styles.tafel}>
      <div className={styles.tafelKopf}>
        <div>
          <h2 className={styles.abschnittTitel}>{titel}</h2>
          <p className={styles.abschnittText}>{hinweis}</p>
        </div>
        {mehr && (
          <Link to={mehr.pfad} className={styles.mehrLink}>
            {mehr.text}
          </Link>
        )}
      </div>
      <div className={styles.tafelInhalt}>{children}</div>
    </section>
  )
}

function ZuletztGespielt() {
  const { sprache, t } = useSprache()
  // Die Kennung merken, nicht den Namen: Sonst behalten die Zeilen beim
  // Sprachwechsel die Sprache, in der sie geladen wurden.
  const [zeilen, setZeilen] = useState<
    { id: string; gameId: string; punkte: number; sterne: number }[] | null
  >(null)

  useEffect(() => {
    let abbruch = false
    void getRecentResults(undefined, undefined, 3)
      .then((r) => {
        if (abbruch) return
        setZeilen(
          r.map((e) => ({
            id: e.id,
            gameId: e.gameId,
            punkte: e.score,
            sterne: e.stars,
          })),
        )
      })
      .catch(() => setZeilen([]))
    return () => {
      abbruch = true
    }
  }, [])

  // Noch nichts gespielt: Statt nur eines Satzes gleich ein Spiel zum Antippen --
  // das erste der Liste, außer es ist schon das Spiel des Tages darunter.
  const heute = spielDesTages()
  const vorschlag = SPIELE_KACHELN.find((k) => k.id !== heute.id)!

  return (
    <Tafel titel={t.start.zuletztGespielt} hinweis={t.start.zuletztGespieltText}>
      {zeilen === null && <p className={styles.leiseZeile}>{t.allgemein.laden}</p>}
      {zeilen?.length === 0 && (
        <Link to={vorschlag.pfad} className={styles.ersterSchritt} data-game={vorschlag.id}>
          <span aria-hidden="true">{vorschlag.icon}</span>
          {t.start.losMit(t.spiele[vorschlag.id])}
          <span className={styles.ersterPfeil} aria-hidden="true">
            ▶
          </span>
        </Link>
      )}
      {zeilen && zeilen.length > 0 && (
        <ul className={styles.liste}>
          {zeilen.map((z, i) => {
            const kachel = kachelFuer(z.gameId)
            const name = spielName(t, z.gameId, gameLabel(z.gameId))
            const inhalt = (
              <>
                <span className={styles.zeileIcon} aria-hidden="true">
                  {kachel?.icon ?? '🎮'}
                </span>
                <span className={styles.zeileName}>{name}</span>
                {z.sterne > 0 && (
                  <span className={styles.zeileSterne} aria-label={t.levelSpiele.sterne(z.sterne)}>
                    {'★'.repeat(Math.min(5, z.sterne))}
                  </span>
                )}
                <span className={styles.zeileWert}>{z.punkte.toLocaleString(sprache)}</span>
              </>
            )
            return (
              <li key={z.id} className={styles.listenZeile} style={{ '--i': i } as CSSProperties}>
                {/* Jede Zeile führt zurück ins Spiel -- „nur noch eine Runde". */}
                {kachel ? (
                  <Link to={kachel.pfad} className={styles.zeileLink}>
                    {inhalt}
                  </Link>
                ) : (
                  inhalt
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Tafel>
  )
}

const PLATZ_FARBEN = ['var(--color-gold)', 'var(--color-primary)', 'var(--color-accent)']

function RanglisteKurz() {
  const { t, sprache } = useSprache()
  const [oben, setOben] = useState<OverallEntry[] | null>(null)

  useEffect(() => {
    let abbruch = false
    void getRemoteOverall(3)
      .then((e) => {
        if (!abbruch) setOben(e)
      })
      .catch(() => setOben([]))
    return () => {
      abbruch = true
    }
  }, [])

  return (
    <Tafel
      titel={t.reiter.rangliste}
      hinweis={t.start.ranglisteHinweis}
      mehr={{ pfad: '/leaderboard', text: t.erfolge.alleAnsehen }}
    >
      {oben === null && <p className={styles.leiseZeile}>{t.allgemein.laden}</p>}
      {oben?.length === 0 && <p className={styles.leiseZeile}>{t.start.ranglisteOhneKonto}</p>}
      {oben && oben.length > 0 && (
        <ol className={styles.podest}>
          {oben.map((e, i) => (
            <li key={e.username} className={styles.podestPlatz}>
              <span className={styles.podestNummer} style={{ color: PLATZ_FARBEN[i] }}>
                {i + 1}
              </span>
              <span className={styles.podestName}>{e.username}</span>
              <span className={styles.podestXp}>{e.totalXp.toLocaleString(sprache)} XP</span>
            </li>
          ))}
        </ol>
      )}
    </Tafel>
  )
}

function ErfolgeKurz() {
  const { t } = useSprache()
  const [anzahl, setAnzahl] = useState<number | null>(null)
  const [letzte, setLetzte] = useState<{ id: AchievementId; icon: string }[]>([])

  useEffect(() => {
    let abbruch = false
    void getUnlockedAchievements()
      .then((offen) => {
        if (abbruch) return
        setAnzahl(offen.length)
        const nachId = new Map(ACHIEVEMENTS.map((a) => [a.id, a]))
        setLetzte(
          offen
            .slice(-3)
            .reverse()
            .map((e) => nachId.get(e.achievementId as (typeof ACHIEVEMENTS)[number]['id']))
            .filter((a): a is NonNullable<typeof a> => Boolean(a))
            .map((a) => ({ id: a.id, icon: a.icon })),
        )
      })
      .catch(() => setAnzahl(0))
    return () => {
      abbruch = true
    }
  }, [])

  return (
    <Tafel
      titel={t.reiter.erfolge}
      hinweis={
        anzahl === null ? t.allgemein.laden : t.erfolge.freigeschaltet(anzahl, ACHIEVEMENTS.length)
      }
      mehr={{ pfad: '/achievements', text: t.erfolge.alleAnsehen }}
    >
      {anzahl === 0 && <p className={styles.leiseZeile}>{t.erfolge.nochKeins}</p>}
      {letzte.length > 0 && (
        <ul className={styles.abzeichen}>
          {letzte.map((a) => (
            <li key={a.id} className={styles.abzeichenEintrag}>
              <span aria-hidden="true">{a.icon}</span>
              {t.abzeichen[a.id].name}
            </li>
          ))}
        </ul>
      )}
    </Tafel>
  )
}

function TageszielKurz() {
  const { t } = useSprache()
  const heute = getDailyChallenge()
  const spiel = kachelFuer(heute.gameId)
  return (
    <Tafel
      titel={t.reiter.tagesziel}
      hinweis={t.start.tageszielHinweis}
      mehr={{ pfad: '/daily', text: t.start.loslegen }}
    >
      <p className={styles.tagesSpiel}>
        <span aria-hidden="true">{spiel?.icon ?? '📅'}</span>{' '}
        <strong>{spielName(t, heute.gameId, gameLabel(heute.gameId))}</strong>
        <span className={styles.leiseZeile}>{t.start.levelZusatz(heute.level)}</span>
      </p>
    </Tafel>
  )
}

/**
 * Die große Karte oben über den Kacheln: Heute empfohlen. Sie gibt der Seite
 * einen Mittelpunkt -- statt 23 gleich großer Kacheln ein Spiel, das ruft.
 */
function SpielDesTages() {
  const { t } = useSprache()
  const k = spielDesTages()
  return (
    <Link to={k.pfad} className={styles.held} data-game={k.id}>
      <span className={styles.heldGlanz} aria-hidden="true" />
      <span className={styles.heldIcon} aria-hidden="true">
        {k.icon}
      </span>
      <span className={styles.heldText}>
        <span className={styles.heldMarke}>✨ {t.start.spielDesTages}</span>
        <strong className={styles.heldName}>{t.spiele[k.id]}</strong>
        <span className={styles.heldArt}>{t.spielarten[k.art]}</span>
      </span>
      <span className={styles.heldKnopf} aria-hidden="true">
        ▶
      </span>
    </Link>
  )
}

/** Hat der Name ein Wort, das neben dem Knopf keinen Platz hat? */
function langesWort(name: string): boolean {
  return name.split(/[\s-]+/).some((w) => w.length >= 12)
}
