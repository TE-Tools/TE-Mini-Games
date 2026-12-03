/**
 * Startseite in der Android-App: Der Widerruf der Werbe-Einwilligung steht
 * unten neben Impressum und Datenschutz, und der Spendentext verspricht
 * keine werbefreie App mehr. Im Browser bleibt beides, wie es war.
 */
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const zustand = vi.hoisted(() => ({ nativ: true, widerruf: 0 }))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => zustand.nativ },
}))
vi.mock('@capacitor-community/admob', () => ({
  AdMob: {
    showPrivacyOptionsForm: vi.fn(async () => {
      zustand.widerruf++
    }),
  },
}))

const { SprachProvider } = await import('@/i18n/SprachProvider')
const { HomePage } = await import('@/pages/HomePage')

function zeige() {
  localStorage.setItem('te-sprache', 'de')
  return render(
    <SprachProvider>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </SprachProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  zustand.nativ = true
  zustand.widerruf = 0
})

describe('Startseite und Werbung', () => {
  it('in der App: „Datenschutz-Einstellungen für Werbung“ unten öffnet Googles Fenster', async () => {
    zeige()
    const knopf = screen.getByRole('button', { name: 'Datenschutz-Einstellungen für Werbung' })
    fireEvent.click(knopf)
    await vi.waitFor(() => expect(zustand.widerruf).toBe(1))
    expect(screen.queryByText(/kostenlos und ohne Werbung/)).toBeNull()
    expect(screen.getByText(/einen Banner unten/)).toBeInTheDocument()
  })

  it('im Browser: kein Knopf, der Text bleibt', () => {
    zustand.nativ = false
    zeige()
    expect(
      screen.queryByRole('button', { name: 'Datenschutz-Einstellungen für Werbung' }),
    ).toBeNull()
    expect(screen.getByText(/kostenlos und ohne Werbung/)).toBeInTheDocument()
  })
})
