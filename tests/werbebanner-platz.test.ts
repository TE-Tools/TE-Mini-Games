/**
 * Der Werbebanner der Android-App darf nichts verdecken (services/werbebanner.ts).
 * Er liegt als eigene Android-Fläche unten über der Seite; seine Höhe steht
 * als --werbebanner-hoehe auf <html>. Alles, was unten am Fenster hängt oder
 * es ganz füllt, muss sie abziehen -- sonst liegen Knöpfe, Dialoge oder die
 * untere Leiste unter dem Banner.
 *
 * Geprüft wird jede CSS-Datei: Regeln mit `position: fixed`, die bis an den
 * unteren Rand reichen, und jede Höhe aus 100dvh/100vh. Ausnahmen nur für
 * Schmuck, den man nicht bedienen kann (unten in AUSNAHMEN, mit Grund).
 */
import { describe, it, expect } from 'vitest'

// Wie in tests/helles-design.test.ts: Vite löst das auf, ohne Node-Typen.
const stylesheets = import.meta.glob('../src/**/*.css', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** '../src/pages/x.css' -> 'pages/x.css' */
const kurz = (pfad: string) => pfad.replace(/^\.\.\/src\//, '')

/** Datei + Anfang des Selektors -- nur Dinge ohne Bedienung. */
const AUSNAHMEN: { datei: string; selektor: string; grund: string }[] = [
  { datei: 'styles/global.css', selektor: 'body::before', grund: 'Hintergrundlicht' },
  { datei: 'styles/global.css', selektor: 'body::after', grund: 'Punktraster im Hintergrund' },
  {
    datei: 'styles/global.css',
    selektor: 'body',
    grund: 'body hat padding-bottom = Bannerhöhe, min-height 100dvh schließt sie ein',
  },
  { datei: 'pages/play/wortbombe/Bombe.module.css', selektor: '.blitz', grund: 'Lichtblitz' },
  {
    datei: 'pages/play/schiffe/Schiffe.module.css',
    selektor: '.leinwand',
    grund: 'Effekt-Leinwand ohne Zeiger',
  },
]

interface Regel {
  selektor: string
  rumpf: string
}

/** Grob, reicht hier: die innersten { … }-Blöcke mit ihrem Selektor. */
function regeln(css: string): Regel[] {
  const ohneKommentare = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const ergebnis: Regel[] = []
  const muster = /([^{}]+)\{([^{}]*)\}/g
  let m: RegExpExecArray | null
  while ((m = muster.exec(ohneKommentare))) {
    ergebnis.push({ selektor: m[1]!.trim(), rumpf: m[2]! })
  }
  return ergebnis
}

function ausgenommen(datei: string, selektor: string): boolean {
  return AUSNAHMEN.some((a) => a.datei === datei && selektor === a.selektor)
}

const BANNER = 'var(--werbebanner-hoehe)'

describe('Werbebanner verdeckt nichts', () => {
  const dateien = Object.entries(stylesheets)

  it('findet die CSS-Dateien', () => {
    expect(dateien.length).toBeGreaterThan(50)
  })

  it('was fest unten am Fenster hängt, endet über dem Banner', () => {
    const fehler: string[] = []
    for (const [pfad, css] of dateien) {
      const datei = kurz(pfad)
      for (const { selektor, rumpf } of regeln(css)) {
        if (!/position:\s*fixed/.test(rumpf)) continue
        if (ausgenommen(datei, selektor)) continue
        const inset = /(?:^|;|\s)inset:\s*([^;]+)/.exec(rumpf)?.[1]?.trim()
        const unten = /(?:^|;|\s)bottom:\s*([^;]+)/.exec(rumpf)?.[1]?.trim()
        const insetTeile = inset?.split(/\s+(?![^(]*\))/) ?? []
        // inset: a | a b | a b c | a b c d  -> der dritte Wert ist unten.
        const insetUnten = insetTeile.length === 0 ? undefined : (insetTeile[2] ?? insetTeile[0])
        const untenWert = unten ?? insetUnten
        if (untenWert === undefined || untenWert === 'auto') continue
        if (!untenWert.includes(BANNER)) {
          fehler.push(`${datei} ${selektor}: unten = ${untenWert}`)
        }
      }
    }
    expect(fehler).toEqual([])
  })

  it('volle Fensterhöhe (100dvh/100vh) zieht den Banner ab', () => {
    const fehler: string[] = []
    for (const [pfad, css] of dateien) {
      const datei = kurz(pfad)
      for (const { selektor, rumpf } of regeln(css)) {
        if (ausgenommen(datei, selektor)) continue
        for (const zeile of rumpf.split(';')) {
          if (!/100(?:d|s|l)?vh/.test(zeile)) continue
          // Breiten aus der Höhe (gedrehte Flächen) zählen genauso.
          if (!zeile.includes(BANNER)) fehler.push(`${datei} ${selektor}: ${zeile.trim()}`)
        }
      }
    }
    expect(fehler).toEqual([])
  })

  it('die Höhe ist ohne Banner 0 und schiebt den Inhalt über ihn', () => {
    const global = stylesheets['../src/styles/global.css']!
    expect(global).toMatch(/--werbebanner-hoehe:\s*0px/)
    expect(global).toMatch(/padding-bottom:\s*var\(--werbebanner-hoehe\)/)
  })
})
