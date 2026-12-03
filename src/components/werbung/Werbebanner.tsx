/**
 * Hält den Werbebanner der Android-App passend zur Seite: an auf allen
 * Seiten außer den Rechtsseiten (services/werbebanner.ts). Zeigt selbst
 * nichts -- der Banner ist eine eigene Fläche von Android unter der Seite.
 */
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { bannerAufSeite, bannerZeigen, beiNetzNeuVersuchen } from '@/services/werbebanner'

export function Werbebanner() {
  const { pathname } = useLocation()

  useEffect(() => beiNetzNeuVersuchen(), [])

  useEffect(() => {
    void bannerZeigen(bannerAufSeite(pathname))
  }, [pathname])

  return null
}
