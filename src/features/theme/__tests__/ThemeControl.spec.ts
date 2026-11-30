import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'

// The theme state lives at module level (see useTheme.ts), so each test
// imports a fresh copy of the component and its composable.
async function mountThemeControl() {
  vi.resetModules()
  const { default: ThemeControl } = await import('../ThemeControl.vue')
  // Attached to the document so focus and outside clicks behave as in a browser
  return mount(ThemeControl, { attachTo: document.body })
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
let wrapper: VueWrapper | undefined

const toggle = () => wrapper!.get('button')
const menu = () => wrapper!.get('fieldset')
const option = (value: string) => wrapper!.get<HTMLInputElement>(`input[value="${value}"]`)

async function openMenu() {
  await toggle().trigger('click')
}

beforeEach(() => {
  localStorage.clear()
  delete root.dataset.theme
  fakeLightOs()
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.unstubAllGlobals()
})

describe('ThemeControl', () => {
  describe('the button', () => {
    it('names the current theme: System on a first visit', async () => {
      wrapper = await mountThemeControl()

      expect(toggle().attributes('aria-label')).toBe('Theme: System')
      expect(toggle().attributes('aria-expanded')).toBe('false')
      expect(menu().isVisible()).toBe(false)
    })

    it('names the saved choice on a later visit', async () => {
      localStorage.setItem('hub:theme', 'ink')
      wrapper = await mountThemeControl()

      expect(toggle().attributes('aria-label')).toBe('Theme: Dark')
    })

    it('controls the menu it opens', async () => {
      wrapper = await mountThemeControl()

      expect(toggle().attributes('aria-controls')).toBe(menu().attributes('id'))
    })
  })

  describe('the menu', () => {
    it('opens with Light, Dark, and System, focusing the selected one', async () => {
      wrapper = await mountThemeControl()
      await openMenu()

      expect(toggle().attributes('aria-expanded')).toBe('true')
      expect(menu().isVisible()).toBe(true)
      expect(menu().get('legend').text()).toBe('Theme')
      expect(wrapper.findAll('label').map((label) => label.text())).toEqual([
        'Light',
        'Dark',
        'System',
      ])
      expect(document.activeElement).toBe(option('system').element)
    })

    it('switches the theme when an option is chosen', async () => {
      wrapper = await mountThemeControl()
      await openMenu()

      await option('ink').setValue()
      expect(root.dataset.theme).toBe('ink')
      expect(option('ink').element.checked).toBe(true)
      expect(toggle().attributes('aria-label')).toBe('Theme: Dark')

      await option('system').setValue()
      expect(root.dataset.theme).toBeUndefined()
      expect(localStorage.getItem('hub:theme')).toBeNull()
    })

    it('closes after a mouse or tap choice and returns focus to the button', async () => {
      wrapper = await mountThemeControl()
      await openMenu()

      // A pointer click carries detail 1 (the click count)
      await option('paper').trigger('click', { detail: 1 })

      expect(toggle().attributes('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(toggle().element)
    })

    it('stays open while arrow keys move through the options', async () => {
      wrapper = await mountThemeControl()
      await openMenu()

      // Arrow keys select a radio with a click that has detail 0
      await option('ink').trigger('click', { detail: 0 })

      expect(toggle().attributes('aria-expanded')).toBe('true')
    })

    it('closes on Enter, keeping the choice', async () => {
      wrapper = await mountThemeControl()
      await openMenu()
      await option('ink').setValue()

      await option('ink').trigger('keydown', { key: 'Enter' })

      expect(toggle().attributes('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(toggle().element)
      expect(root.dataset.theme).toBe('ink')
    })

    it('closes on Escape and returns focus to the button', async () => {
      wrapper = await mountThemeControl()
      await openMenu()

      await option('system').trigger('keydown', { key: 'Escape' })

      expect(menu().isVisible()).toBe(false)
      expect(document.activeElement).toBe(toggle().element)
    })

    it('closes on a click outside', async () => {
      wrapper = await mountThemeControl()
      await openMenu()

      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
      await wrapper.vm.$nextTick()

      expect(toggle().attributes('aria-expanded')).toBe('false')
    })

    it('stays open for clicks inside it', async () => {
      wrapper = await mountThemeControl()
      await openMenu()

      menu().element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
      await wrapper.vm.$nextTick()

      expect(toggle().attributes('aria-expanded')).toBe('true')
    })

    it('closes when focus moves elsewhere on the page', async () => {
      const elsewhere = document.createElement('button')
      document.body.append(elsewhere)
      wrapper = await mountThemeControl()
      await openMenu()

      await option('system').trigger('focusout', { relatedTarget: elsewhere })

      expect(toggle().attributes('aria-expanded')).toBe('false')
      elsewhere.remove()
    })
  })
})
