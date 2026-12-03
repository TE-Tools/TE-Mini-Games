/**
 * Der Werbebanner der Android-App (services/werbebanner.ts). Das Plugin wird
 * nachgestellt; geprüft wird, was die App daraus macht:
 *  - erst Einwilligung (UMP), dann Banner -- ohne Einwilligung keiner,
 *  - nur Googles Testbanner, solange der Schalter aus ist,
 *  - adaptiv, unten, Inhalte für alle Altersgruppen,
 *  - die Höhe landet als --werbebanner-hoehe auf <html>,
 *  - auf den Rechtsseiten kein Banner, im Browser gar keiner.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'

const zustand = vi.hoisted(() => ({
  nativ: true,
  status: 'REQUIRED' as 'REQUIRED' | 'OBTAINED',
  kannWerben: true,
  aufrufe: [] as string[],
  hoerer: new Map<string, (info: { width: number; height: number }) => void>(),
  bannerOptionen: null as Record<string, unknown> | null,
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => zustand.nativ },
}))

vi.mock('@capacitor-community/admob', () => ({
  MaxAdContentRating: { General: 'General' },
  BannerAdSize: { ADAPTIVE_BANNER: 'ADAPTIVE_BANNER' },
  BannerAdPosition: { BOTTOM_CENTER: 'BOTTOM_CENTER' },
  BannerAdPluginEvents: {
    SizeChanged: 'bannerAdSizeChanged',
    FailedToLoad: 'bannerAdFailedToLoad',
    Loaded: 'bannerAdLoaded',
  },
  RewardAdPluginEvents: {},
  AdMob: {
    initialize: vi.fn(async (o: { maxAdContentRating?: string }) => {
      zustand.aufrufe.push(`initialize:${o.maxAdContentRating}`)
    }),
    requestConsentInfo: vi.fn(async () => {
      zustand.aufrufe.push('einwilligungFragen')
      return {
        status: zustand.status,
        isConsentFormAvailable: true,
        canRequestAds: zustand.status === 'OBTAINED' && zustand.kannWerben,
      }
    }),
    showConsentForm: vi.fn(async () => {
      zustand.aufrufe.push('einwilligungsfenster')
      return { status: 'OBTAINED', canRequestAds: zustand.kannWerben }
    }),
    showBanner: vi.fn(async (o: Record<string, unknown>) => {
      zustand.aufrufe.push('showBanner')
      zustand.bannerOptionen = o
    }),
    hideBanner: vi.fn(async () => {
      zustand.aufrufe.push('hideBanner')
      zustand.hoerer.get('bannerAdSizeChanged')?.({ width: 0, height: 0 })
    }),
    resumeBanner: vi.fn(async () => {
      zustand.aufrufe.push('resumeBanner')
      zustand.hoerer.get('bannerAdSizeChanged')?.({ width: 360, height: 56 })
    }),
    addListener: vi.fn(
      async (name: string, f: (info: { width: number; height: number }) => void) => {
        zustand.hoerer.set(name, f)
        return { remove: async () => zustand.hoerer.delete(name) }
      },
    ),
  },
}))

const banner = await import('@/services/werbebanner')
const admob = await import('@/services/werbungAdmob')

const hoehe = () => document.documentElement.style.getPropertyValue('--werbebanner-hoehe')

beforeEach(() => {
  zustand.nativ = true
  zustand.status = 'REQUIRED'
  zustand.kannWerben = true
  zustand.aufrufe = []
  zustand.hoerer.clear()
  zustand.bannerOptionen = null
  admob.setzeAdmobFuerTests({})
  banner.setzeBannerFuerTests()
})

describe('Schalter für echte Werbung', () => {
  // Freigegeben am 03.12.2026 („echte Werbung direkt, kein Test“).
  it('steht an: Es wird der echte Banner von TE-Mini Games geladen', () => {
    expect(banner.ECHTE_WERBUNG_FREIGEGEBEN).toBe(true)
    expect(banner.bannerWahl(undefined, undefined, false)).toEqual({
      id: 'ca-app-pub-9622372327277679/9409852978',
      test: false,
    })
  })

  it('aus: nur Googles Test-Banner', () => {
    expect(banner.bannerWahl(false, banner.ECHTE_BANNER_ID, false)).toEqual({
      id: 'ca-app-pub-3940256099942544/9214589741',
      test: true,
    })
  })

  it('erst mit Freigabe die echte ID -- und nie, solange VITE_WERBUNG_TEST an ist', () => {
    expect(banner.bannerWahl(true, banner.ECHTE_BANNER_ID, false)).toEqual({
      id: 'ca-app-pub-9622372327277679/9409852978',
      test: false,
    })
    expect(banner.bannerWahl(true, banner.ECHTE_BANNER_ID, true).test).toBe(true)
    // Ein Platzhalter zählt nicht als echte ID.
    expect(banner.bannerWahl(true, 'ca-app-pub-9622372327277679/YYYYYYYYYY', false).test).toBe(true)
  })
})

describe('Banner in der App', () => {
  it('erst die Einwilligung, dann der Banner: adaptiv, unten, echter Block, für alle Altersgruppen', async () => {
    await banner.bannerZeigen(true)
    expect(zustand.aufrufe).toEqual([
      'initialize:General',
      'einwilligungFragen',
      'einwilligungsfenster',
      'showBanner',
    ])
    expect(zustand.bannerOptionen).toEqual({
      adId: 'ca-app-pub-9622372327277679/9409852978',
      isTesting: false,
      adSize: 'ADAPTIVE_BANNER',
      position: 'BOTTOM_CENTER',
      margin: 0,
    })
  })

  it('ohne Einwilligung, wo sie nötig ist: kein Banner', async () => {
    zustand.kannWerben = false
    await banner.bannerZeigen(true)
    expect(zustand.aufrufe).not.toContain('showBanner')
    expect(hoehe()).toBe('0px')
  })

  it('die Seite rückt um die gemeldete Bannerhöhe nach oben', async () => {
    const groesse = vi.fn()
    window.addEventListener('resize', groesse)
    await banner.bannerZeigen(true)
    zustand.hoerer.get('bannerAdSizeChanged')!({ width: 360, height: 56 })
    expect(hoehe()).toBe('56px')
    // Wer mit der Fenstergröße rechnet (Emberwake), erfährt davon.
    expect(groesse).toHaveBeenCalled()
    window.removeEventListener('resize', groesse)
  })

  it('auf einer Rechtsseite versteckt, danach wieder da', async () => {
    await banner.bannerZeigen(true)
    zustand.hoerer.get('bannerAdSizeChanged')!({ width: 360, height: 56 })

    await banner.bannerZeigen(banner.bannerAufSeite('/datenschutz'))
    expect(zustand.aufrufe.at(-1)).toBe('hideBanner')
    expect(hoehe()).toBe('0px')

    await banner.bannerZeigen(banner.bannerAufSeite('/'))
    expect(zustand.aufrufe.at(-1)).toBe('resumeBanner')
    expect(hoehe()).toBe('56px')
  })

  it('startet man auf einer Rechtsseite, kommt dort noch kein Banner', async () => {
    await banner.bannerZeigen(banner.bannerAufSeite('/impressum'))
    expect(zustand.aufrufe).toEqual([])
  })

  it('kein Banner geladen (keine Anzeige): Platz wieder frei', async () => {
    await banner.bannerZeigen(true)
    zustand.hoerer.get('bannerAdSizeChanged')!({ width: 360, height: 56 })
    zustand.hoerer.get('bannerAdFailedToLoad')!({ width: 0, height: 0 })
    expect(hoehe()).toBe('0px')
  })

  it('im Browser gibt es keinen Banner', async () => {
    zustand.nativ = false
    await banner.bannerZeigen(true)
    expect(zustand.aufrufe).toEqual([])
  })
})

describe('Welche Seiten einen Banner haben', () => {
  it('alle außer Datenschutz, Impressum und Konto löschen', () => {
    for (const pfad of ['/', '/play/sudoku', '/profile', '/leaderboard', '/auth']) {
      expect(banner.bannerAufSeite(pfad)).toBe(true)
    }
    for (const pfad of ['/datenschutz', '/impressum', '/konto-loeschen', '/datenschutz/']) {
      expect(banner.bannerAufSeite(pfad)).toBe(false)
    }
  })
})

describe('Banner bremst die App nicht', () => {
  it('erst das Spiel, dann der Banner: der erste Versuch wartet 2 Sekunden', async () => {
    vi.useFakeTimers()
    try {
      banner.setzeBannerFuerTests({ verzoegerungMs: 2000 })
      const laeuft = banner.bannerZeigen(true)
      await vi.advanceTimersByTimeAsync(1900)
      expect(zustand.aufrufe).toEqual([])
      await vi.advanceTimersByTimeAsync(200)
      await laeuft
      expect(zustand.aufrufe).toContain('showBanner')
    } finally {
      vi.useRealTimers()
    }
  })

  it('wer in den 2 Sekunden auf eine Rechtsseite wechselt, bekommt dort keinen Banner', async () => {
    vi.useFakeTimers()
    try {
      banner.setzeBannerFuerTests({ verzoegerungMs: 2000 })
      const laeuft = banner.bannerZeigen(true)
      await banner.bannerZeigen(banner.bannerAufSeite('/datenschutz'))
      await vi.advanceTimersByTimeAsync(2500)
      await laeuft
      expect(zustand.aufrufe).toEqual([])
    } finally {
      vi.useRealTimers()
    }
  })

  it('nach Fehlschlägen immer längere Pausen: 1, 2, 4 … höchstens 30 Minuten', () => {
    const min = 60_000
    expect(banner.pauseNachFehlschlaegen(0)).toBe(0)
    expect(banner.pauseNachFehlschlaegen(1)).toBe(1 * min)
    expect(banner.pauseNachFehlschlaegen(2)).toBe(2 * min)
    expect(banner.pauseNachFehlschlaegen(3)).toBe(4 * min)
    expect(banner.pauseNachFehlschlaegen(10)).toBe(30 * min)
  })

  it('kommt keine Anzeige, versucht ein Seitenwechsel es nicht gleich wieder', async () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date('2026-12-03T12:00:00Z'))
      const versuche = () => zustand.aufrufe.filter((a) => a === 'showBanner').length
      await banner.bannerZeigen(true)
      zustand.hoerer.get('bannerAdFailedToLoad')!({ width: 0, height: 0 })
      expect(versuche()).toBe(1)

      vi.setSystemTime(new Date('2026-12-03T12:00:30Z')) // 30 s später
      await banner.bannerZeigen(true)
      expect(versuche()).toBe(1)

      vi.setSystemTime(new Date('2026-12-03T12:01:01Z')) // nach 1 Minute
      await banner.bannerZeigen(true)
      expect(versuche()).toBe(2)
      zustand.hoerer.get('bannerAdFailedToLoad')!({ width: 0, height: 0 })

      vi.setSystemTime(new Date('2026-12-03T12:02:30Z')) // 1,5 min -- zweite Pause ist 2 min
      await banner.bannerZeigen(true)
      expect(versuche()).toBe(2)

      vi.setSystemTime(new Date('2026-12-03T12:03:02Z'))
      await banner.bannerZeigen(true)
      expect(versuche()).toBe(3)
    } finally {
      vi.useRealTimers()
    }
  })
})
