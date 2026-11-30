import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import type { ContactRequest } from '../api'
import { sendToWorker } from '../send'

const request: ContactRequest = {
  name: 'Pat Lee',
  email: 'pat@example.com',
  message: 'Hi Jacob, loved the site.',
  website: '',
  turnstileToken: 'token',
}

let fetchMock: Mock<typeof fetch>

/** The Worker's answer: a JSON body, or any other text (like a host error page). */
function workerAnswers(body: unknown, status = 200) {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  fetchMock.mockResolvedValue(new Response(text, { status }))
}

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('sendToWorker', () => {
  it('posts the message as JSON to /api/contact', async () => {
    workerAnswers({ status: 'sent' })

    await sendToWorker(request)

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/contact')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(JSON.parse(init.body as string)).toEqual(request)
  })

  it.each([
    [{ status: 'sent' }, 200],
    [{ status: 'invalid', errors: { name: 'Enter your name.' } }, 422],
    [{ status: 'verification-failed' }, 403],
    [{ status: 'error' }, 502],
  ])('passes the Worker’s answer through: %o', async (body, status) => {
    workerAnswers(body, status)

    expect(await sendToWorker(request)).toEqual(body)
  })

  it.each([
    ['a host error page', '<html>Bad gateway</html>'],
    ['an unknown status', { status: 'maybe' }],
    ['"invalid" without errors', { status: 'invalid' }],
  ])('treats %s as an error', async (_, body) => {
    workerAnswers(body, 500)

    expect(await sendToWorker(request)).toEqual({ status: 'error' })
  })

  it('throws when the network fails, so the form can report it', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(sendToWorker(request)).rejects.toThrow('Failed to fetch')
  })
})
