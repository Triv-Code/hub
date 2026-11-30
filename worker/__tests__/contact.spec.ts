// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import type { ContactRequest, ContactResponse } from '../../src/features/contact/api'
import { handleContact, SENDER, SITEVERIFY_URL, type ContactEnv } from '../contact'
import worker from '../index'

const DESTINATION = 'inbox@example.com'

const valid: ContactRequest = {
  name: ' Pat Lee ',
  email: ' pat@example.com ',
  message: ' Hi Jacob, loved the site. ',
  website: '',
  turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
}

type Send = (message: EmailMessageBuilder) => Promise<EmailSendResult>

let send: Mock<Send>
let siteverify: Mock<typeof fetch>
let env: ContactEnv

/** Fakes Cloudflare's Turnstile check; `success` decides the outcome. */
function turnstileAnswers(success: boolean) {
  siteverify.mockResolvedValue(Response.json({ success, 'error-codes': [] }))
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://trivcode.dev/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

async function submit(overrides: Partial<ContactRequest> = {}) {
  const response = await handleContact(post({ ...valid, ...overrides }), env)
  return { status: response.status, body: (await response.json()) as ContactResponse }
}

beforeEach(() => {
  send = vi.fn<Send>().mockResolvedValue({ messageId: 'test-id' })
  siteverify = vi.fn<typeof fetch>()
  turnstileAnswers(true)
  vi.stubGlobal('fetch', siteverify)
  env = {
    EMAIL: { send } as unknown as SendEmail,
    TURNSTILE_SECRET_KEY: 'test-secret',
    CONTACT_DESTINATION: DESTINATION,
  }
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('POST /api/contact', () => {
  describe('a valid submission', () => {
    it('emails Jacob, with Reply-To set to the visitor', async () => {
      const { status, body } = await submit()

      expect(status).toBe(200)
      expect(body).toEqual({ status: 'sent' })
      expect(send).toHaveBeenCalledOnce()
      expect(send).toHaveBeenCalledWith({
        to: DESTINATION,
        from: SENDER,
        replyTo: 'pat@example.com',
        subject: 'Message from Pat Lee via trivcode.dev',
        text: expect.stringContaining('Hi Jacob, loved the site.'),
      })
    })

    it('puts the name, email, and message in a plain-text body', async () => {
      await submit()
      const { text } = send.mock.calls[0]![0]

      expect(text).toBe(
        [
          'Name: Pat Lee',
          'Email: pat@example.com',
          '',
          'Hi Jacob, loved the site.',
          '',
          '—',
          'Sent from the contact form on trivcode.dev. Reply to this email to answer Pat Lee directly.',
        ].join('\n'),
      )
    })

    it('checks the Turnstile token with Cloudflare, passing the visitor IP', async () => {
      await handleContact(post(valid, { 'CF-Connecting-IP': '203.0.113.7' }), env)

      expect(siteverify).toHaveBeenCalledOnce()
      const [url, init] = siteverify.mock.calls[0] as [string, RequestInit]
      const form = init.body as FormData
      expect(url).toBe(SITEVERIFY_URL)
      expect(form.get('secret')).toBe('test-secret')
      expect(form.get('response')).toBe('XXXX.DUMMY.TOKEN.XXXX')
      expect(form.get('remoteip')).toBe('203.0.113.7')
    })
  })

  describe('the honeypot', () => {
    it('answers "sent" when filled, without checking or sending anything', async () => {
      const { status, body } = await submit({ website: 'https://spam.example' })

      expect(status).toBe(200)
      expect(body).toEqual({ status: 'sent' })
      expect(siteverify).not.toHaveBeenCalled()
      expect(send).not.toHaveBeenCalled()
    })
  })

  describe('Turnstile', () => {
    it('rejects a missing token without asking Cloudflare', async () => {
      const { status, body } = await submit({ turnstileToken: '' })

      expect(status).toBe(403)
      expect(body).toEqual({ status: 'verification-failed' })
      expect(siteverify).not.toHaveBeenCalled()
      expect(send).not.toHaveBeenCalled()
    })

    it('rejects a token Cloudflare doesn’t accept', async () => {
      turnstileAnswers(false)
      const { status, body } = await submit()

      expect(status).toBe(403)
      expect(body).toEqual({ status: 'verification-failed' })
      expect(send).not.toHaveBeenCalled()
    })

    it('reports an error when Cloudflare can’t be reached', async () => {
      siteverify.mockRejectedValue(new TypeError('fetch failed'))
      const { status, body } = await submit()

      expect(status).toBe(502)
      expect(body).toEqual({ status: 'error' })
      expect(send).not.toHaveBeenCalled()
    })
  })

  describe('validation', () => {
    it('rejects invalid fields with the same messages as the form', async () => {
      const { status, body } = await submit({ name: '', email: 'pat', message: 'short' })

      expect(status).toBe(422)
      expect(body).toEqual({
        status: 'invalid',
        errors: {
          name: 'Enter your name.',
          email: 'Enter a valid email address, like name@example.com.',
          message: 'Your message needs at least 10 characters.',
        },
      })
      expect(send).not.toHaveBeenCalled()
    })

    it('rejects a name that tries to add email headers', async () => {
      const { status } = await submit({ name: 'Pat\r\nBcc: someone@example.com' })

      expect(status).toBe(422)
      expect(send).not.toHaveBeenCalled()
    })

    it('treats missing or non-text fields as empty', async () => {
      const response = await handleContact(post({ name: 42, turnstileToken: 'token' }), env)

      expect(response.status).toBe(422)
    })

    it('rejects a body that isn’t JSON', async () => {
      const response = await handleContact(post('name=Pat'), env)

      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({ status: 'error' })
    })
  })

  describe('when sending fails', () => {
    it('reports an error and logs only the error code', async () => {
      const failure = Object.assign(new Error(`Recipient ${DESTINATION} not allowed`), {
        code: 'E_RECIPIENT_NOT_ALLOWED',
      })
      send.mockRejectedValue(failure)
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})

      const { status, body } = await submit()

      expect(status).toBe(502)
      expect(body).toEqual({ status: 'error' })
      expect(log).toHaveBeenCalledWith('contact: email send failed (E_RECIPIENT_NOT_ALLOWED)')
      expect(JSON.stringify(log.mock.calls)).not.toContain(DESTINATION)
    })
  })

  it('only accepts POST', async () => {
    const response = await handleContact(new Request('https://trivcode.dev/api/contact'), env)

    expect(response.status).toBe(405)
    expect(response.headers.get('Allow')).toBe('POST')
  })
})

describe('Worker routing', () => {
  // Real requests carry Cloudflare's request details (colo, etc.); tests don't need them
  const incoming = (request: Request) => request as Parameters<typeof worker.fetch>[0]

  it('sends /api/contact to the contact handler', async () => {
    const response = await worker.fetch(incoming(post(valid)), env as Env)

    expect(response.status).toBe(200)
    expect(send).toHaveBeenCalledOnce()
  })

  it('answers other /api paths with a JSON 404', async () => {
    const request = new Request('https://trivcode.dev/api/other')
    const response = await worker.fetch(incoming(request), env as Env)

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'Not found' })
  })
})
