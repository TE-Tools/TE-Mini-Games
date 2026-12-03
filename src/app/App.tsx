import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ImpressumPage } from '@/pages/recht/ImpressumPage'
import { DatenschutzPage } from '@/pages/recht/DatenschutzPage'
import { KontoLoeschenPage } from '@/pages/recht/KontoLoeschenPage'
import { PerfectSecondPage } from '@/pages/play/PerfectSecondPage'
import { WhatIsMissingPage } from '@/pages/play/WhatIsMissingPage'
import { SchuetzenrundePage } from '@/pages/play/SchuetzenrundePage'
import { FindeDenImposterPage } from '@/pages/play/FindeDenImposterPage'
import { ReihenfolgePage } from '@/pages/play/ReihenfolgePage'
import { KopfrechnenPage } from '@/pages/play/KopfrechnenPage'
import { WerBinIchPage } from '@/pages/play/WerBinIchPage'
import { StadtLandFlussPage } from '@/pages/play/StadtLandFlussPage'
import { ScharadePage } from '@/pages/play/ScharadePage'
import { WortbombePage } from '@/pages/play/WortbombePage'
import { WerWuerdeEherPage } from '@/pages/play/WerWuerdeEherPage'
import { RueckwaertsPage } from '@/pages/play/RueckwaertsPage'
import { SchuetzenopolyPage } from '@/pages/play/SchuetzenopolyPage'
import { SchachPage } from '@/pages/play/SchachPage'
import { KaesekaestchenPage } from '@/pages/play/KaesekaestchenPage'
import { DamePage } from '@/pages/play/DamePage'
import { MuehlePage } from '@/pages/play/MuehlePage'
import { SchiffeVersenkenPage } from '@/pages/play/SchiffeVersenkenPage'
import { KniffelPage } from '@/pages/play/KniffelPage'
import { BienenFlowPage } from '@/pages/play/BienenFlowPage'
import { SquishyDumplingsPage } from '@/pages/play/SquishyDumplingsPage'
import { TrapboundPage } from '@/pages/play/TrapboundPage'
import { SudokuPage } from '@/pages/play/SudokuPage'
import { TexasHoldemPage } from '@/pages/play/TexasHoldemPage'
import { MauMauPage } from '@/pages/play/MauMauPage'
import { OffeneSpielePage } from '@/pages/OffeneSpielePage'
import { FamilyPage } from '@/pages/family/FamilyPage'

// Emberwake bringt Three.js mit (rund 135 KB gzip). Das lädt erst, wer die
// Kachel antippt -- die Startseite und alle anderen Spiele bleiben davon frei.
const EmberwakePage = lazy(() =>
  import('@/pages/play/EmberwakePage').then((m) => ({ default: m.EmberwakePage })),
)
import { DailyPage } from '@/pages/daily/DailyPage'
import { LeaderboardPage } from '@/pages/leaderboard/LeaderboardPage'
import { AchievementsPage } from '@/pages/achievements/AchievementsPage'
import { AuthPage } from '@/auth/AuthPage'
import { ProfilePage } from '@/pages/profile/ProfilePage'
import { registerAllGames } from '@/games/register'
import { initRemoteSync, syncFullNow } from '@/services/remoteSync'
import { ermittleSpielerName } from '@/services/spielername'
import { onAuthStateChange, getSession, sitzungNurUnerreichbar } from '@/auth/authService'
import { getPlayMode, setPlayMode, type PlayMode } from '@/auth/sessionMode'
import { SprachProvider } from '@/i18n/SprachProvider'
import { FeierSchicht } from '@/components/feier/FeierSchicht'
import { Werbebanner } from '@/components/werbung/Werbebanner'
import { UpdateHinweis } from '@/components/update/UpdateHinweis'

type GateState = { status: 'loading' } | { status: 'gate' } | { status: 'ready'; mode: PlayMode }

/**
 * Seiten, die jeder ohne Anmeldung sehen können muss.
 *
 * Google ruft die Datenschutzerklärung und den Löschweg beim Prüfen des
 * Store-Eintrags auf -- ohne Konto, versteht sich. Wer dort ein
 * Anmeldeformular vorfindet, bekommt die App zurück. Beim Impressum ist
 * es kein Store-Problem, sondern ein rechtliches: Es muss unmittelbar
 * erreichbar sein.
 *
 * Die Seiten kommen ohne Sitzung aus; die Löschseite fragt selbst nach,
 * ob jemand angemeldet ist, und zeigt entsprechend den Weg in der App
 * oder den über E-Mail.
 */
const OEFFENTLICHE_SEITEN = ['/impressum', '/datenschutz', '/konto-loeschen']

/**
 * Wohin es geht, wenn die Frage nach der Sitzung leer ausging.
 *
 * Gast bleibt Gast. Und wer mit Konto spielt, bleibt drin, wenn der Server
 * nur gerade nicht zu erreichen war: Die Anmeldung liegt noch im Speicher
 * und gilt wieder, sobald das Netz da ist. Vorher landete jeder, der die
 * App ohne Netz öffnete, auf der Anmeldeseite -- und ein Spiel, das ohne
 * Netz laufen soll, fing mit einer Anmeldung an, die ohne Netz nicht geht.
 *
 * Auf die Anmeldeseite führt nur noch: nie angemeldet, abgemeldet, oder
 * der Server hat die Anmeldung wirklich abgelehnt.
 */
function ohneSitzung(): GateState {
  const mode = getPlayMode()
  if (mode === 'guest') return { status: 'ready', mode: 'guest' }
  if (mode === 'account' && sitzungNurUnerreichbar()) return { status: 'ready', mode: 'account' }
  return { status: 'gate' }
}

function AuthGate({ children }: { children: ReactNode }) {
  const [gate, setGate] = useState<GateState>({ status: 'loading' })
  const location = useLocation()
  const oeffentlich = OEFFENTLICHE_SEITEN.includes(location.pathname)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const session = await getSession()
      if (cancelled) return
      if (session?.user) {
        setPlayMode('account')
        setGate({ status: 'ready', mode: 'account' })
        void ermittleSpielerName()
        void syncFullNow()
        return
      }
      setGate(ohneSitzung())
    })()

    const unsub = onAuthStateChange((user, abgemeldet) => {
      if (user) {
        setPlayMode('account')
        setGate({ status: 'ready', mode: 'account' })
        void ermittleSpielerName()
        void syncFullNow()
      } else if (abgemeldet) {
        // Wirklich abgemeldet: Hier zählt kein „nur nicht erreichbar".
        setGate(getPlayMode() === 'guest' ? { status: 'ready', mode: 'guest' } : { status: 'gate' })
      } else {
        // Supabase meldet beim Start „niemand da" -- auch dann, wenn es die
        // gespeicherte Anmeldung nur gerade nicht auffrischen konnte.
        // Erst nachfragen, dann entscheiden.
        void getSession().then((session) => {
          if (cancelled || session?.user) return
          setGate(ohneSitzung())
        })
      }
    })

    return () => {
      cancelled = true
      unsub()
    }
  }, [])

  useEffect(() => {
    if (gate.status === 'loading') return
    // Abbruchmarke wie im Effekt darueber. Ohne sie schreibt das
    // Versprechen noch in den Zustand, wenn die Komponente laengst weg
    // ist: In React eine Warnung, in Vitest ein harter Abbruch
    // ("window is not defined"), weil jsdom dann schon abgeraeumt ist.
    let abgebrochen = false
    void getSession().then((session) => {
      if (abgebrochen) return
      if (session?.user) {
        setPlayMode('account')
        setGate({ status: 'ready', mode: 'account' })
        return
      }
      setGate(ohneSitzung())
    })
    return () => {
      abgebrochen = true
    }
  }, [location.pathname, gate.status])

  // Vor jeder Prüfung: Diese Seiten warten auf nichts. Selbst das
  // "Laden…" wäre hier falsch -- ein Prüfer sieht dann eine leere Seite.
  if (oeffentlich) return <>{children}</>

  if (gate.status === 'loading') {
    return (
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 'calc(100dvh - var(--werbebanner-hoehe))',
          padding: '1.5rem',
        }}
      >
        <p style={{ opacity: 0.7 }}>Laden…</p>
      </main>
    )
  }

  if (gate.status === 'gate') {
    return <AuthPage gate />
  }

  return <>{children}</>
}

export function App() {
  useEffect(() => {
    registerAllGames()
    initRemoteSync()
  }, [])

  return (
    <SprachProvider>
      <BrowserRouter>
        {/* Werbebanner der Android-App, unten (services/werbebanner.ts). */}
        <Werbebanner />
        <AuthGate>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/play/perfect-second" element={<PerfectSecondPage />} />
            <Route path="/play/what-is-missing" element={<WhatIsMissingPage />} />
            <Route path="/play/schuetzenrunde" element={<SchuetzenrundePage />} />
            <Route path="/play/finde-den-imposter" element={<FindeDenImposterPage />} />
            <Route path="/play/reihenfolge" element={<ReihenfolgePage />} />
            <Route path="/play/kopfrechnen" element={<KopfrechnenPage />} />
            <Route path="/play/wer-bin-ich" element={<WerBinIchPage />} />
            <Route path="/play/stadt-land-fluss" element={<StadtLandFlussPage />} />
            <Route path="/play/scharade" element={<ScharadePage />} />
            <Route path="/play/wortbombe" element={<WortbombePage />} />
            <Route path="/play/wer-wuerde-eher" element={<WerWuerdeEherPage />} />
            <Route path="/play/rueckwaerts" element={<RueckwaertsPage />} />
            <Route path="/play/schach" element={<SchachPage />} />
            <Route path="/play/kaesekaestchen" element={<KaesekaestchenPage />} />
            <Route path="/play/dame" element={<DamePage />} />
            <Route path="/play/muehle" element={<MuehlePage />} />
            <Route path="/play/schiffe-versenken" element={<SchiffeVersenkenPage />} />
            <Route path="/play/schuetzenopoly" element={<SchuetzenopolyPage />} />
            <Route path="/play/kniffel" element={<KniffelPage />} />
            <Route path="/play/texas-holdem" element={<TexasHoldemPage />} />
            <Route path="/play/maumau" element={<MauMauPage spiel="maumau" />} />
            <Route path="/play/letzte-karte" element={<MauMauPage spiel="letzte-karte" />} />
            <Route path="/play/bienen-flow" element={<BienenFlowPage />} />
            <Route path="/play/squishy-dumplings" element={<SquishyDumplingsPage />} />
            <Route path="/play/trapbound" element={<TrapboundPage />} />
            <Route
              path="/play/emberwake"
              element={
                <Suspense
                  fallback={
                    <main
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: 'calc(100dvh - var(--werbebanner-hoehe))',
                        padding: '1.5rem',
                      }}
                    >
                      <p style={{ opacity: 0.7 }}>Emberwake lädt…</p>
                    </main>
                  }
                >
                  <EmberwakePage />
                </Suspense>
              }
            />
            <Route path="/play/sudoku" element={<SudokuPage />} />
            <Route path="/offene-spiele" element={<OffeneSpielePage />} />
            <Route path="/family" element={<FamilyPage />} />
            <Route path="/daily" element={<DailyPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/impressum" element={<ImpressumPage />} />
            <Route path="/datenschutz" element={<DatenschutzPage />} />
            {/* Eigene Adresse, weil Google Play einen Löschweg ohne die App
              verlangt -- erreichbar auch abgemeldet. */}
            <Route path="/konto-loeschen" element={<KontoLoeschenPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthGate>
      </BrowserRouter>
      {/* Einmal für alle Spiele: Aufstieg, Abzeichen, Tagesaufgabe (docs/design/bindung/). */}
      <FeierSchicht />
      {/* Android-App: „Neue Version – Aktualisieren“ (services/appUpdate.ts). */}
      <UpdateHinweis />
    </SprachProvider>
  )
}
