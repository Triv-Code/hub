import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createRouter, createWebHistory, type Router } from 'vue-router'
import App from '@/App.vue'
import { routes } from '@/router'
import { installDialogStandIn } from '@/test/dialog'
import type { SendResult } from '../send'

// Control when the (stubbed) send finishes, so "Sending…" can be checked.
let finishSending: (result: SendResult) => void = () => {}
vi.mock('../send', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../send')>()),
  notConnectedSender: () => new Promise<SendResult>((resolve) => (finishSending = resolve)),
}))

beforeAll(installDialogStandIn)

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

// The whole app with a real router, starting at `path` as a fresh page load.
// Browser history (as on the real site), since the modal's close button
// relies on it to know whether the visitor came from inside the site.
async function visit(path: string): Promise<{ app: VueWrapper; router: Router }> {
  window.history.replaceState(null, '', '/')
  const router = createRouter({ history: createWebHistory(), routes })
  await router.push(path)
  await router.isReady()
  wrapper = mount(App, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { app: wrapper, router }
}

// Lazy-loaded routes finish navigating a moment after a click.
async function waitForRoute(router: Router, name: string) {
  await vi.waitFor(() => expect(router.currentRoute.value.name).toBe(name))
  await flushPromises()
}

const dialogOpen = (app: VueWrapper) =>
  (app.find('dialog').element as HTMLDialogElement | undefined)?.open ?? false

describe('contact flow', () => {
  it('open → submit empty → errors → fill in → sending → not connected → close', async () => {
    const { app, router } = await visit('/')

    // Open from the header link
    const contactLink = app.get('.contact a')
    ;(contactLink.element as HTMLElement).focus()
    await contactLink.trigger('click')
    await waitForRoute(router, 'contact')

    expect(dialogOpen(app)).toBe(true)
    expect(app.get('dialog h2').text()).toBe('Get in touch')
    // The browser focuses the autofocus field when the dialog opens (checked in a real browser)
    expect(app.get('#contact-name').attributes('autofocus')).toBeDefined()

    // Submit empty: errors next to their fields, focus on the first one
    await app.get('form').trigger('submit')
    await flushPromises()

    const name = app.get('#contact-name')
    expect(name.attributes('aria-invalid')).toBe('true')
    expect(app.get(`#${name.attributes('aria-describedby')}`).text()).toBe('Enter your name.')
    expect(app.get('#contact-email-error').text()).toBe('Enter your email so I can reply.')
    expect(app.get('#contact-message-error').text()).toBe('Enter a message.')
    expect(document.activeElement).toBe(name.element)

    // Fill in: errors clear as fields are fixed
    await name.setValue('Pat Lee')
    await app.get('#contact-email').setValue('pat@example.com')
    await app.get('#contact-message').setValue('Hi Jacob, loved the site.')
    expect(app.find('.error').exists()).toBe(false)

    // Send: the button is disabled and says so while waiting
    await app.get('form').trigger('submit')
    const send = app.get('button.send')
    expect(send.text()).toBe('Sending…')
    expect(send.attributes('disabled')).toBeDefined()

    // The stub reports "not connected": clearly not a success
    finishSending({ status: 'not-connected' })
    await flushPromises()
    const notice = app.get('.notice')
    expect(notice.text()).toContain("This form isn't connected yet, so nothing was sent.")
    expect(notice.attributes('role')).toBe('status')
    expect(app.get('button.send').text()).toBe('Send')

    // Close: back to the home page, focus back on the Contact link
    await app.get('.modal-close').trigger('click')
    await waitForRoute(router, 'home')

    expect(app.find('dialog').exists()).toBe(false)
    expect(document.activeElement).toBe(app.get('.contact a').element)
  })

  it('opens directly from a /contact link, over the home page', async () => {
    const { app } = await visit('/contact')

    expect(dialogOpen(app)).toBe(true)
    expect(app.find('.grid').exists()).toBe(true)
  })

  it('returns to the page the visitor came from', async () => {
    const { app, router } = await visit('/resume')

    await app.get('.contact a').trigger('click')
    await waitForRoute(router, 'contact')

    await app.get('.modal-close').trigger('click')
    await waitForRoute(router, 'resume')
    expect(router.currentRoute.value.path).toBe('/resume')
  })

  it('closes on Esc', async () => {
    const { app, router } = await visit('/contact')

    app.get('dialog').element.dispatchEvent(new Event('cancel', { cancelable: true }))

    await waitForRoute(router, 'home')
    expect(app.find('dialog').exists()).toBe(false)
  })

  it('shows "sent" without sending when the honeypot is filled', async () => {
    const { app } = await visit('/contact')
    const honeypot = app.get('#contact-website')

    expect(app.get('.honeypot').attributes('aria-hidden')).toBe('true')
    expect(honeypot.attributes('tabindex')).toBe('-1')

    await app.get('#contact-name').setValue('Bot')
    await app.get('#contact-email').setValue('bot@example.com')
    await app.get('#contact-message').setValue('Buy cheap things now!!')
    await honeypot.setValue('http://spam.example')
    await app.get('form').trigger('submit')
    await flushPromises()

    expect(app.get('.result').text()).toContain('your message is on its way')
  })

  it('never puts an email address or mailto: link in the page', async () => {
    const { app } = await visit('/contact')

    expect(app.html()).not.toMatch(/mailto:/)
    expect(app.text()).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
  })
})
