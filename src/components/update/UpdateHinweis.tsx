/**
 * Der Hinweis „Neue Version verfügbar – Aktualisieren“ (services/appUpdate.ts).
 *
 * Gefragt wird beim Start und jedes Mal, wenn die App wieder nach vorn kommt
 * -- wer sie im Hintergrund liegen lässt, erfährt es also auch. „Später“
 * blendet ihn bis zum nächsten Öffnen aus; ein Muss ist das Update nie.
 * Er steht oben, damit er weder den Werbebanner noch die Knöpfe unten
 * verdeckt.
 */
import { useEffect, useState } from 'react'
import { aktualisieren, neueVersionPruefen, type NeueVersion } from '@/services/appUpdate'
import { inDerApp } from '@/services/werbungAdmob'
import { useSprache } from '@/i18n/sprache'
import styles from './UpdateHinweis.module.css'

export function UpdateHinweis() {
  const { t } = useSprache()
  const [neu, setNeu] = useState<NeueVersion | null>(null)
  const [spaeter, setSpaeter] = useState(false)

  useEffect(() => {
    if (!inDerApp()) return
    let abgebrochen = false
    let weg: (() => void) | null = null
    // Erst die Antwort von Google Play setzt den Zustand -- nie der Effekt selbst.
    const pruefen = () => {
      void neueVersionPruefen().then((gefunden) => {
        if (abgebrochen) return
        setNeu(gefunden)
        if (gefunden) setSpaeter(false)
      })
    }
    pruefen()
    void import('@capacitor/app')
      .then(({ App }) => App.addListener('resume', pruefen))
      .then((griff) => {
        if (abgebrochen) void griff.remove()
        else weg = () => void griff.remove()
      })
      .catch(() => {
        /* Ohne das Plugin bleibt es bei der Prüfung beim Start. */
      })
    return () => {
      abgebrochen = true
      weg?.()
    }
  }, [])

  if (!neu || spaeter) return null

  return (
    <aside className={styles.schicht} aria-label={t.update.titel}>
      <div className={styles.karte} role="status">
        <span className={styles.symbol} aria-hidden="true">
          ⬆️
        </span>
        <div className={styles.text}>
          <strong>{t.update.titel}</strong>
          <span>{neu.name ? t.update.mitVersion(neu.name) : t.update.ohneVersion}</span>
        </div>
        <div className={styles.knoepfe}>
          <button type="button" className={styles.los} onClick={() => void aktualisieren()}>
            {t.update.aktualisieren}
          </button>
          <button type="button" className={styles.spaeter} onClick={() => setSpaeter(true)}>
            {t.update.spaeter}
          </button>
        </div>
      </div>
    </aside>
  )
}
