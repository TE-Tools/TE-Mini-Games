/**
 * Werbung: was im Android-Paket steht und was im Code nie vorkommen darf.
 *
 *  - Die AdMob-App-ID steht als meta-data im Manifest; ihr Wert kommt aus
 *    app/build.gradle und ist ohne Angabe die App-ID von TE-Mini Games.
 *  - Google Mobile Ads und UMP haben feste Versionen, kein „+“.
 *  - Es gibt nur den Banner und die freiwilligen Belohnungsvideos: keine
 *    Interstitials, keine App-Open-Anzeigen, keine Belohnungs-Interstitials.
 */
import { describe, it, expect } from 'vitest'
import manifest from '../android/app/src/main/AndroidManifest.xml?raw'
import appGradle from '../android/app/build.gradle?raw'
import variablen from '../android/variables.gradle?raw'
import paket from '../package.json'

// Wie in tests/helles-design.test.ts: Vite löst das auf, ohne Node-Typen.
const quellen = import.meta.glob(['../src/**/*.ts', '../src/**/*.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const ANDROID = 'http://schemas.android.com/apk/res/android'

describe('AdMob im Android-Paket', () => {
  it('die App-ID steht als meta-data im Manifest', () => {
    const doc = new DOMParser().parseFromString(manifest, 'application/xml')
    const eintrag = [...doc.querySelectorAll('application > meta-data')].find(
      (m) => m.getAttributeNS(ANDROID, 'name') === 'com.google.android.gms.ads.APPLICATION_ID',
    )
    expect(eintrag?.getAttributeNS(ANDROID, 'value')).toBe('${admobAppId}')
  })

  it('ohne Angabe ist es die App-ID von TE-Mini Games', () => {
    expect(appGradle).toContain(
      "admobAppId: (project.findProperty('teAdmobAppId') ?: 'ca-app-pub-9622372327277679~3838584219')",
    )
  })

  it('Google Mobile Ads und UMP haben feste Versionen', () => {
    expect(variablen).toMatch(/playServicesAdsVersion = '\d+\.\d+\.\d+'/)
    expect(variablen).toMatch(/userMessagingPlatformVersion = '\d+\.\d+\.\d+'/)
    expect(variablen).not.toMatch(/Version = '[^']*\+'/)
  })

  it('das AdMob-Plugin hat eine feste Version', () => {
    expect((paket.dependencies as Record<string, string>)['@capacitor-community/admob']).toMatch(
      /^\d+\.\d+\.\d+$/,
    )
  })
})

describe('nur Banner und freiwillige Videos', () => {
  it('keine Interstitials, keine App-Open-Anzeigen', () => {
    const verboten =
      /prepareInterstitial|showInterstitial|InterstitialAdPluginEvents|RewardInterstitial|AppOpen/
    const treffer = Object.entries(quellen)
      .filter(([, text]) => verboten.test(text.replace(/\/\*[\s\S]*?\*\//g, '')))
      .map(([pfad]) => pfad)
    expect(treffer).toEqual([])
  })

  it('Banner nur aus services/werbebanner.ts, Videos nur aus services/werbungAdmob.ts', () => {
    const wo = (muster: RegExp) =>
      Object.entries(quellen)
        .filter(([, text]) => muster.test(text))
        .map(([pfad]) => pfad.replace(/^\.\.\/src\//, ''))
    expect(wo(/\.showBanner\(/)).toEqual(['services/werbebanner.ts'])
    expect(wo(/\.prepareRewardVideoAd\(/)).toEqual(['services/werbungAdmob.ts'])
  })
})
