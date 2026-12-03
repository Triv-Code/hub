import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import BaseModal from '../BaseModal.vue'
import { installDialogStandIn } from '@/test/dialog'

beforeAll(installDialogStandIn)

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
  document.documentElement.style.overflow = ''
})

// Attach to the document so focus and `isConnected` behave like a real page.
function mountModal(open: boolean) {
  wrapper = mount(BaseModal, {
    props: { open, title: 'Get in touch' },
    slots: { default: '<p class="body">Form goes here</p>' },
    attachTo: document.body,
  })
  return wrapper
}

const dialogOf = (w: VueWrapper) => w.get('dialog').element as HTMLDialogElement

describe('BaseModal', () => {
  it('stays closed until opened', () => {
    const modal = mountModal(false)

    expect(dialogOf(modal).open).toBe(false)
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('opens as a modal and locks page scroll', async () => {
    const modal = mountModal(false)
    await modal.setProps({ open: true })

    expect(dialogOf(modal).open).toBe(true)
    expect(document.documentElement.style.overflow).toBe('hidden')
  })

  it('opens right away when mounted open (direct link)', () => {
    const modal = mountModal(true)

    expect(dialogOf(modal).open).toBe(true)
  })

  it('is named by its title and shows its content', () => {
    const modal = mountModal(true)
    const labelledBy = modal.get('dialog').attributes('aria-labelledby')

    expect(modal.get(`#${labelledBy}`).text()).toBe('Get in touch')
    expect(modal.get('.body').text()).toBe('Form goes here')
  })

  describe('asking to close', () => {
    it('on Esc: asks the parent and stays open until told to close', async () => {
      const modal = mountModal(true)
      const esc = new Event('cancel', { cancelable: true })

      dialogOf(modal).dispatchEvent(esc)

      expect(esc.defaultPrevented).toBe(true)
      expect(modal.emitted('close')).toHaveLength(1)
      expect(dialogOf(modal).open).toBe(true)
    })

    it('on the Close button', async () => {
      const modal = mountModal(true)

      await modal.get('.modal-close').trigger('click')

      expect(modal.get('.modal-close').attributes('aria-label')).toBe('Close')
      expect(modal.emitted('close')).toHaveLength(1)
    })

    it('on a backdrop click, but not on a click inside the content', async () => {
      const modal = mountModal(true)

      await modal.get('.body').trigger('pointerdown')
      await modal.get('.body').trigger('click')
      expect(modal.emitted('close')).toBeUndefined()

      await modal.get('dialog').trigger('pointerdown')
      await modal.get('dialog').trigger('click')
      expect(modal.emitted('close')).toHaveLength(1)
    })

    // Pressing in one element and releasing in another clicks their nearest
    // shared ancestor, so a drag from the content out to the backdrop fires
    // `click` on the dialog itself.
    it('not when a press inside the content is released over the backdrop', async () => {
      const modal = mountModal(true)

      await modal.get('.body').trigger('pointerdown')
      await modal.get('dialog').trigger('click')

      expect(modal.emitted('close')).toBeUndefined()
      expect(dialogOf(modal).open).toBe(true)
      expect(modal.get('.body').text()).toBe('Form goes here')
    })

    it('if the browser closes the dialog on its own', () => {
      const modal = mountModal(true)

      dialogOf(modal).close()

      expect(modal.emitted('close')).toHaveLength(1)
    })
  })

  describe('closing', () => {
    it('unlocks scroll and returns focus to what opened it', async () => {
      const opener = document.createElement('button')
      document.body.appendChild(opener)
      opener.focus()

      const modal = mountModal(false)
      await modal.setProps({ open: true })
      await modal.setProps({ open: false })

      expect(dialogOf(modal).open).toBe(false)
      expect(document.documentElement.style.overflow).toBe('')
      expect(document.activeElement).toBe(opener)
    })

    it('falls back to the main content when nothing focusable opened it', async () => {
      const main = document.createElement('main')
      document.body.appendChild(main)

      const modal = mountModal(true)
      await modal.setProps({ open: false })

      expect(document.activeElement).toBe(main)
      expect(main.getAttribute('tabindex')).toBe('-1')
    })

    it('does not ask to close again when it closes the dialog itself', async () => {
      const modal = mountModal(true)

      modal.unmount()
      wrapper = undefined

      expect(modal.emitted('close')).toBeUndefined()
    })

    it('unlocks scroll if removed while open', () => {
      const modal = mountModal(true)

      modal.unmount()
      wrapper = undefined

      expect(document.documentElement.style.overflow).toBe('')
    })
  })
})
