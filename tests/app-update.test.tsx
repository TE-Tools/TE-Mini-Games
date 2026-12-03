/**
 * „Neue Version – Aktualisieren“ (services/appUpdate.ts, UpdateHinweis.tsx).
 * Googles In-App-Update wird nachgestellt; geprüft wird, was die App daraus
 * macht: Hinweis nur bei echter neuer Version, „Aktualisieren“ startet
 * Googles Update (sonst den Play Store), „Später“ blendet aus, und alte
 * Hüllen ohne das Plugin, der Browser und Fehler zeigen nichts.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'

const zustand = vi.hoisted(() => ({
  nativ: true,
  pluginDa: true,
  verfuegbar: 2,
  sofortErlaubt: true,
  wirft: false,
  aufrufe: [] as string[],
  zurueck: null as null | (() => void),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => zustand.nativ,
    isPluginAvailable: (name: string) => name === 'AppUpdate' && zustand.pluginDa,
  },
}))

vi.mock('@capawesome/capacitor-app-update', () => ({
  AppUpdate: {
    getAppUpdateInfo: vi.fn(async () => {
      zustand.aufrufe.push('fragen')
      if (zustand.wirft) throw new Error('nicht aus Google Play installiert')
      return {
        currentVersionName: '1.1.0',
        currentVersionCode: '2',
        availableVersionName: '1.2.0',
        updateAvailability: zustand.verfuegbar,
        immediateUpdateAllowed: zustand.sofortErlaubt,
      }
    }),
    performImmediateUpdate: vi.fn(async () => {
      zustand.aufrufe.push('update')
      return { code: 0 }
    }),
    openAppStore: vi.fn(async () => {
      zustand.aufrufe.push('store')
    }),
  },
}))

vi.mock('@capacitor/app', () => ({
  App: {
    addListener: vi.fn(async (name: string, f: () => void) => {
      if (name === 'resume') zustand.zurueck = f
      return { remove: async () => {} }
    }),
  },
}))

const { SprachProvider } = await import('@/i18n/SprachProvider')
const { UpdateHinweis } = await import('@/components/update/UpdateHinweis')

function zeige() {
  localStorage.setItem('te-sprache', 'de')
  return render(
    <SprachProvider>
      <UpdateHinweis />
    </SprachProvider>,
  )
}

beforeEach(() => {
  Object.assign(zustand, {
    nativ: true,
    pluginDa: true,
    verfuegbar: 2,
    sofortErlaubt: true,
    wirft: false,
    aufrufe: [],
    zurueck: null,
  })
})

describe('Hinweis auf eine neue Version', () => {
  it('zeigt die neue Version, „Aktualisieren“ startet Googles Update in der App', async () => {
    zeige()
    expect(await screen.findByText('Neue Version verfügbar')).toBeInTheDocument()
    expect(screen.getByText('Version 1.2.0 steht bei Google Play bereit.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Aktualisieren' }))
    await vi.waitFor(() => expect(zustand.aufrufe).toContain('update'))
    expect(zustand.aufrufe).not.toContain('store')
  })

  it('erlaubt Google das Update in der App gerade nicht, öffnet sich der Play Store', async () => {
    zustand.sofortErlaubt = false
    zeige()
    fireEvent.click(await screen.findByRole('button', { name: 'Aktualisieren' }))
    await vi.waitFor(() => expect(zustand.aufrufe).toContain('store'))
    expect(zustand.aufrufe).not.toContain('update')
  })

  it('„Später“ blendet aus -- beim nächsten Zurückkommen in die App fragt sie neu', async () => {
    zeige()
    fireEvent.click(await screen.findByRole('button', { name: 'Später' }))
    expect(screen.queryByText('Neue Version verfügbar')).toBeNull()
    await act(async () => zustand.zurueck?.())
    expect(await screen.findByText('Neue Version verfügbar')).toBeInTheDocument()
  })

  it('kommt eine neue Version heraus, während die App im Hintergrund liegt: Hinweis beim Zurückkommen', async () => {
    zustand.verfuegbar = 1
    zeige()
    await vi.waitFor(() => expect(zustand.aufrufe).toEqual(['fragen']))
    expect(screen.queryByText('Neue Version verfügbar')).toBeNull()
    zustand.verfuegbar = 2
    await act(async () => zustand.zurueck?.())
    expect(await screen.findByText('Neue Version verfügbar')).toBeInTheDocument()
  })

  it('ohne neue Version, bei Fehlern, in alten Hüllen und im Browser: kein Hinweis', async () => {
    for (const fall of [
      { verfuegbar: 1 },
      { wirft: true },
      { pluginDa: false },
      { nativ: false },
    ]) {
      Object.assign(zustand, { verfuegbar: 2, wirft: false, pluginDa: true, nativ: true }, fall)
      const { unmount } = zeige()
      await act(async () => {})
      expect(screen.queryByText('Neue Version verfügbar')).toBeNull()
      unmount()
    }
    // Alte Hülle und Browser fragen Google gar nicht erst.
    expect(zustand.aufrufe).toEqual(['fragen', 'fragen'])
  })
})
