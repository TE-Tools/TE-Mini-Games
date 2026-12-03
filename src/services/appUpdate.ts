/**
 * „Neue Version – Aktualisieren“ in der Android-App.
 *
 * Wunsch von Thomas (03.12.2026): Gibt es bei Google Play eine neue Version,
 * soll man das in der App sehen und direkt auf „Aktualisieren“ tippen können.
 * Dafür gibt es Googles In-App-Updates (Plugin @capawesome/capacitor-app-update):
 * Die App fragt Google Play, ob eine neuere Version bereitsteht; tippt man auf
 * „Aktualisieren“, zeigt Google sein eigenes Update-Fenster, lädt und startet
 * die App neu.
 *
 * Warum das nötig ist, obwohl die Seite ohnehin aus dem Netz kommt: Die Seite
 * ist immer frisch, die Hülle drumherum nicht -- und manche Neuerungen stecken
 * in der Hülle (Plugins, App-ID, SDK-Versionen).
 *
 * Geht nur bei einer App aus Google Play (auch Test-Tracks). Ältere Hüllen
 * ohne das Plugin, der Browser und alles ohne Netz bekommen einfach keinen
 * Hinweis. Wirft nie.
 */
import { Capacitor } from '@capacitor/core'
import { inDerApp } from './werbungAdmob'

export interface NeueVersion {
  /** Wie sie im Store heißt, z. B. „1.2.0“ -- wenn Google es verrät. */
  name: string | null
}

/** Googles Wert für „Update verfügbar“ (AppUpdateAvailability.UPDATE_AVAILABLE). */
const UPDATE_VERFUEGBAR = 2

function pluginDa(): boolean {
  try {
    return inDerApp() && Capacitor.isPluginAvailable('AppUpdate')
  } catch {
    return false
  }
}

async function plugin() {
  return (await import('@capawesome/capacitor-app-update')).AppUpdate
}

/** Fragt Google Play. Liefert die neue Version oder null. */
export async function neueVersionPruefen(): Promise<NeueVersion | null> {
  if (!pluginDa()) return null
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null
  try {
    const info = await (await plugin()).getAppUpdateInfo()
    if (info.updateAvailability !== UPDATE_VERFUEGBAR) return null
    return { name: info.availableVersionName ?? null }
  } catch {
    // Nicht aus Google Play installiert, kein Play Store, kein Netz -- dann eben nicht.
    return null
  }
}

/**
 * „Aktualisieren“: Googles Update-Fenster in der App. Erlaubt Google das
 * gerade nicht, öffnet sich die Seite der App im Play Store.
 */
export async function aktualisieren(): Promise<void> {
  if (!pluginDa()) return
  try {
    const app = await plugin()
    const info = await app.getAppUpdateInfo()
    if (info.updateAvailability === UPDATE_VERFUEGBAR && info.immediateUpdateAllowed) {
      await app.performImmediateUpdate()
      return
    }
    await app.openAppStore()
  } catch {
    try {
      await (await plugin()).openAppStore()
    } catch {
      /* Ohne Play Store bleibt nichts zu tun. */
    }
  }
}
