import { computed, readonly, ref } from 'vue'

/** What the visitor chose. 'system' means "follow the OS". */
export type ThemePreference = 'system' | 'paper' | 'ink'

/** What is actually showing. */
export type Theme = 'paper' | 'ink'

/**
 * localStorage key for the saved preference. The no-flash script in
 * index.html reads the same key; keep the two in sync.
 */
export const THEME_STORAGE_KEY = 'hub:theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'

function isSavedTheme(value: unknown): value is Theme {
  return value === 'paper' || value === 'ink'
}

// localStorage can throw (Safari private mode, storage blocked by the
// browser). The theme still works for the visit; it just isn't saved.
function readSavedPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    return isSavedTheme(saved) ? saved : 'system'
  } catch {
    return 'system'
  }
}

function savePreference(preference: ThemePreference): void {
  try {
    if (preference === 'system') {
      localStorage.removeItem(THEME_STORAGE_KEY)
    } else {
      localStorage.setItem(THEME_STORAGE_KEY, preference)
    }
  } catch {
    // Not saved; see readSavedPreference.
  }
}

// The CSS does the actual theming: no data-theme follows the OS,
// data-theme="paper" or "ink" forces one (see src/assets/tokens.css).
function applyToDocument(preference: ThemePreference): void {
  const root = document.documentElement
  if (preference === 'system') {
    delete root.dataset.theme
  } else {
    root.dataset.theme = preference
  }
}

// Module-level state: created once when this file is first imported, so
// every component that calls useTheme() shares the same refs.
const darkQuery = typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null
const osPrefersDark = ref(darkQuery?.matches ?? false)
darkQuery?.addEventListener('change', (event) => {
  osPrefersDark.value = event.matches
})

const preference = ref<ThemePreference>(readSavedPreference())
applyToDocument(preference.value)

const theme = computed<Theme>(() => {
  if (preference.value === 'system') {
    return osPrefersDark.value ? 'ink' : 'paper'
  }
  return preference.value
})

function setPreference(next: ThemePreference): void {
  preference.value = next
  savePreference(next)
  applyToDocument(next)
}

export function useTheme() {
  return {
    preference: readonly(preference),
    theme,
    setPreference,
  }
}
