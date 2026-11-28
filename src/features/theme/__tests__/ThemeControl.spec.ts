import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

// The theme state lives at module level (see useTheme.ts), so each test
// imports a fresh copy of the component and its composable.
async function mountThemeControl() {
  vi.resetModules()
  const { default: ThemeControl } = await import('../ThemeControl.vue')
  return mount(ThemeControl)
}

// jsdom has no matchMedia; a light-mode OS is enough for these tests.
function fakeLightOs() {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

const root = document.documentElement

beforeEach(() => {
  localStorage.clear()
  delete root.dataset.theme
  fakeLightOs()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ThemeControl', () => {
  it('shows a "Mode" group with Light, Dark, and OS options', async () => {
    const wrapper = await mountThemeControl()

    expect(wrapper.get('legend').text()).toBe('Mode:')
    const labels = wrapper.findAll('label').map((label) => label.text())
    expect(labels).toEqual(['Light', 'Dark', 'OS'])
  })

  it('selects OS on a first visit', async () => {
    const wrapper = await mountThemeControl()

    expect(wrapper.get<HTMLInputElement>('input[value="system"]').element.checked).toBe(true)
  })

  it('selects the saved choice', async () => {
    localStorage.setItem('hub:theme', 'ink')
    const wrapper = await mountThemeControl()

    expect(wrapper.get<HTMLInputElement>('input[value="ink"]').element.checked).toBe(true)
  })

  it('switches the theme when an option is chosen', async () => {
    const wrapper = await mountThemeControl()

    await wrapper.get('input[value="ink"]').setValue()
    expect(root.dataset.theme).toBe('ink')
    expect(wrapper.get<HTMLInputElement>('input[value="ink"]').element.checked).toBe(true)

    await wrapper.get('input[value="system"]').setValue()
    expect(root.dataset.theme).toBeUndefined()
    expect(localStorage.getItem('hub:theme')).toBeNull()
  })

  it('hides the separators from screen readers', async () => {
    const wrapper = await mountThemeControl()
    const separators = wrapper.findAll('.separator')

    expect(separators).toHaveLength(2)
    separators.forEach((separator) => expect(separator.attributes('aria-hidden')).toBe('true'))
  })
})
