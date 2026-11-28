import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// useTheme keeps its state at module level (shared across components), so
// each test imports a fresh copy of the module after setting up the
// browser conditions it wants to start from.
async function loadUseTheme() {
  vi.resetModules()
  return import('../useTheme')
}

// jsdom has no matchMedia, so install a small fake whose OS preference
// can be flipped mid-test to simulate the visitor changing their OS theme.
function fakeOsTheme(prefersDark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const query = {
    matches: prefersDark,
    media: '(prefers-color-scheme: dark)',
    addEventListener: (_type: 'change', listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener)
    },
    removeEventListener: (_type: 'change', listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener)
    },
  }
  // Only the parts of MediaQueryList that useTheme uses are implemented.
  vi.stubGlobal('matchMedia', () => query as unknown as MediaQueryList)

  return {
    setPrefersDark(next: boolean) {
      query.matches = next
      listeners.forEach((listener) => listener({ matches: next } as MediaQueryListEvent))
    },
  }
}

const root = document.documentElement

// Saved values are set before the module is imported, so the key is
// spelled out here; the setPreference tests check it matches the export.
const KEY = 'hub:theme'

beforeEach(() => {
  localStorage.clear()
  delete root.dataset.theme
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useTheme', () => {
  describe('on first visit (nothing saved)', () => {
    it('defaults to the system preference and leaves data-theme off', async () => {
      fakeOsTheme(false)
      const { useTheme } = await loadUseTheme()
      const { preference } = useTheme()

      expect(preference.value).toBe('system')
      expect(root.dataset.theme).toBeUndefined()
    })

    it('shows paper when the OS is light', async () => {
      fakeOsTheme(false)
      const { useTheme } = await loadUseTheme()

      expect(useTheme().theme.value).toBe('paper')
    })

    it('shows ink when the OS is dark', async () => {
      fakeOsTheme(true)
      const { useTheme } = await loadUseTheme()

      expect(useTheme().theme.value).toBe('ink')
    })

    it('follows the OS live when it changes', async () => {
      const os = fakeOsTheme(false)
      const { useTheme } = await loadUseTheme()
      const { theme } = useTheme()

      os.setPrefersDark(true)
      expect(theme.value).toBe('ink')

      os.setPrefersDark(false)
      expect(theme.value).toBe('paper')
    })
  })

  describe('with a saved choice', () => {
    it.each(['paper', 'ink'] as const)('restores a saved %s choice on load', async (saved) => {
      fakeOsTheme(saved === 'paper') // OS says the opposite, to prove the saved choice wins
      localStorage.setItem(KEY, saved)
      const { useTheme } = await loadUseTheme()
      const { preference, theme } = useTheme()

      expect(preference.value).toBe(saved)
      expect(theme.value).toBe(saved)
      expect(root.dataset.theme).toBe(saved)
    })

    it('ignores OS changes while a choice is saved', async () => {
      const os = fakeOsTheme(false)
      localStorage.setItem(KEY, 'paper')
      const { useTheme } = await loadUseTheme()
      const { theme } = useTheme()

      os.setPrefersDark(true)
      expect(theme.value).toBe('paper')
    })

    it('treats an unknown saved value as system', async () => {
      fakeOsTheme(true)
      localStorage.setItem(KEY, 'neon')
      const { useTheme } = await loadUseTheme()
      const { preference, theme } = useTheme()

      expect(preference.value).toBe('system')
      expect(theme.value).toBe('ink')
      expect(root.dataset.theme).toBeUndefined()
    })
  })

  describe('setPreference', () => {
    it('forces paper or ink, and saves the choice', async () => {
      fakeOsTheme(false)
      const { useTheme, THEME_STORAGE_KEY } = await loadUseTheme()
      const { preference, theme, setPreference } = useTheme()

      expect(THEME_STORAGE_KEY).toBe(KEY)

      setPreference('ink')
      expect(preference.value).toBe('ink')
      expect(theme.value).toBe('ink')
      expect(root.dataset.theme).toBe('ink')
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('ink')

      setPreference('paper')
      expect(theme.value).toBe('paper')
      expect(root.dataset.theme).toBe('paper')
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('paper')
    })

    it('goes back to following the OS when set to system', async () => {
      fakeOsTheme(true)
      const { useTheme, THEME_STORAGE_KEY } = await loadUseTheme()
      const { preference, theme, setPreference } = useTheme()

      setPreference('paper')
      setPreference('system')

      expect(preference.value).toBe('system')
      expect(theme.value).toBe('ink')
      expect(root.dataset.theme).toBeUndefined()
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
    })

    it('is shared by every caller', async () => {
      fakeOsTheme(false)
      const { useTheme } = await loadUseTheme()
      const first = useTheme()
      const second = useTheme()

      first.setPreference('ink')
      expect(second.preference.value).toBe('ink')
      expect(second.theme.value).toBe('ink')
    })
  })

  describe('when storage is unavailable', () => {
    it('still works for the visit without saving', async () => {
      fakeOsTheme(false)
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('storage blocked')
      })
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('storage blocked')
      })
      const { useTheme } = await loadUseTheme()
      const { preference, theme, setPreference } = useTheme()

      expect(preference.value).toBe('system')

      expect(() => setPreference('ink')).not.toThrow()
      expect(theme.value).toBe('ink')
      expect(root.dataset.theme).toBe('ink')
    })
  })

  describe('in a browser without matchMedia', () => {
    it('falls back to paper for system', async () => {
      vi.stubGlobal('matchMedia', undefined)
      const { useTheme } = await loadUseTheme()

      expect(useTheme().theme.value).toBe('paper')
    })
  })
})
