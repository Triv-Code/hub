import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createRouter, createWebHistory, type Router } from 'vue-router'
import App from '@/App.vue'
import { routes } from '@/router'
import { installDialogStandIn } from '@/test/dialog'
import type { ContactRequest } from '../api'
import type { SendResult } from '../send'
import type { TurnstileOptions } from '../turnstile'

// Control when the (stubbed) send finishes, so "Sending…" can be checked.
let finishSending: (result: SendResult) => void = () => {}
const sent: ContactRequest[] = []
vi.mock('../send', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../send')>()),
  sendToWorker: (request: ContactRequest) => {
    sent.push(request)
    return new Promise<SendResult>((resolve) => (finishSending = resolve))
  },
}))

// A stand-in for Cloudflare's Turnstile script: passes right away, and hands
// out a new token each time the form asks for one. Set `turnstileBlocked` to
// act as if the script couldn't load (e.g. blocked by the browser).
let tokens = 0
let turnstileBlocked = false
const turnstileReset = vi.fn<() => void>()
vi.mock('../turnstile', async (importOriginal) => {
  const original = await importOriginal<typeof import('../turnstile')>()
  let issueToken = () => {}
  return {
    ...original,
    loadTurnstile: async () => {
      if (turnstileBlocked) throw new Error('Turnstile could not load')
      return {
        render: (_container: HTMLElement, options: TurnstileOptions) => {
          issueToken = () => options.callback(`token-${++tokens}`)
          issueToken()
          return 'widget-1'
        },
        reset: () => {
          turnstileReset()
          issueToken()
        },
        remove: () => {},
      }
    },
  }
})

beforeAll(installDialogStandIn)

let wrapper: VueWrapper | undefined

afterEach(() => {
  sent.length = 0
  turnstileBlocked = false
  turnstileReset.mockClear()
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
  it('open → submit empty → errors → fill in → sending → sent → close', async () => {
    const { app, router } = await visit('/')

    // Open from the header link
    const contactLink = app.get('.contact a')
    ;(contactLink.element as HTMLElement).focus()
    await contactLink.trigger('click')
    await waitForRoute(router, 'contact')

    expect(dialogOpen(app)).toBe(true)
    expect(app.get('dialog h2').text()).toBe('Drop a line...')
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

    expect(sent).toEqual([
      {
        name: 'Pat Lee',
        email: 'pat@example.com',
        message: 'Hi Jacob, loved the site.',
        website: '',
        turnstileToken: 'token-1',
      },
    ])

    // Sent: the form is replaced by a confirmation
    finishSending({ status: 'sent' })
    await flushPromises()
    const result = app.get('.result')
    expect(result.text()).toContain('See You Space Cowboy...')
    expect(result.text()).toContain("Your message is on its way, and I'll reply by email.")
    expect(result.attributes('role')).toBe('status')
    expect(app.find('form').exists()).toBe(false)

    // Close: back to the home page, focus back on the Contact link
    await app.get('.modal-close').trigger('click')
    await waitForRoute(router, 'home')

    expect(app.find('dialog').exists()).toBe(false)
    expect(document.activeElement).toBe(app.get('.contact a').element)
  })

  it('on a failed send, explains, keeps the message, and retries with a fresh token', async () => {
    const { app } = await visit('/contact')
    await app.get('#contact-name').setValue('Pat Lee')
    await app.get('#contact-email').setValue('pat@example.com')
    await app.get('#contact-message').setValue('Hi Jacob, loved the site.')

    await app.get('form').trigger('submit')
    finishSending({ status: 'error' })
    await flushPromises()

    const notice = app.get('.notice')
    expect(notice.text()).toContain("Something went wrong and your message wasn't sent.")
    expect(notice.attributes('role')).toBe('alert')
    expect((app.get('#contact-message').element as HTMLTextAreaElement).value).toBe(
      'Hi Jacob, loved the site.',
    )
    expect(turnstileReset).toHaveBeenCalledOnce()

    await app.get('form').trigger('submit')
    expect(sent).toHaveLength(2)
    expect(sent[1]!.turnstileToken).not.toBe(sent[0]!.turnstileToken)
  })

  it('when the spam check can’t load, says so and points to LinkedIn', async () => {
    turnstileBlocked = true
    const { app } = await visit('/contact')
    await app.get('#contact-name').setValue('Pat Lee')
    await app.get('#contact-email').setValue('pat@example.com')
    await app.get('#contact-message').setValue('Hi Jacob, loved the site.')

    await app.get('form').trigger('submit')
    await flushPromises()

    const notice = app.get('.notice')
    expect(notice.text()).toContain('No Bots Allowed!')
    expect(notice.attributes('role')).toBe('alert')
    expect(notice.get('a').text()).toBe('LinkedIn')
    expect(sent).toHaveLength(0)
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

    expect(app.get('.result').text()).toContain('Your message is on its way')
    expect(sent).toEqual([])
  })

  it('never puts an email address or mailto: link in the page', async () => {
    const { app } = await visit('/contact')

    expect(app.html()).not.toMatch(/mailto:/)
    expect(app.text()).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
  })
})
