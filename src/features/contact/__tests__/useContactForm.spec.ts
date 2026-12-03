import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { useContactForm } from '../useContactForm'
import type { SendContactMessage, SendResult } from '../send'

const sentResult: SendResult = { status: 'sent' }

function fillValid(form: ReturnType<typeof useContactForm>) {
  form.fields.name = ' Pat Lee '
  form.fields.email = ' pat@example.com '
  form.fields.message = '  Hi Jacob, loved the site.  '
}

/** A form that has passed the Turnstile check, ready to send. */
function verifiedForm(send: SendContactMessage, resetVerification = vi.fn<() => void>()) {
  const form = useContactForm(send, { resetVerification })
  fillValid(form)
  form.setVerification('token-1')
  return { form, resetVerification }
}

describe('useContactForm', () => {
  it('starts empty, with no errors', () => {
    const form = useContactForm(vi.fn())

    expect(form.fields).toEqual({ name: '', email: '', message: '', website: '' })
    expect(form.errors).toEqual({})
    expect(form.status.value).toBe('idle')
  })

  describe('submitting an invalid form', () => {
    it('shows errors, points to the first problem, and sends nothing', async () => {
      const send = vi.fn<SendContactMessage>()
      const form = useContactForm(send)

      const firstInvalid = await form.submit()

      expect(firstInvalid).toBe('name')
      expect(Object.keys(form.errors)).toEqual(['name', 'email', 'message'])
      expect(send).not.toHaveBeenCalled()
      expect(form.status.value).toBe('idle')
    })

    it('keeps what the visitor typed', async () => {
      const form = useContactForm(vi.fn())
      form.fields.message = 'short'

      await form.submit()

      expect(form.fields.message).toBe('short')
    })
  })

  describe('after a failed submit', () => {
    it('clears a field’s error as soon as it’s fixed', async () => {
      const form = useContactForm(vi.fn())
      await form.submit()

      form.fields.email = 'pat@example.com'
      await nextTick()

      expect(form.errors.email).toBeUndefined()
      expect(form.errors.message).toBe('Enter a message.')
    })

    it('updates an error’s wording while the field is still wrong', async () => {
      const form = useContactForm(vi.fn())
      await form.submit()

      form.fields.email = 'pat@'
      await nextTick()

      expect(form.errors.email).toBe('Enter a valid email address, like name@example.com.')
    })

    it('doesn’t flag a field that had no error while the visitor types in it', async () => {
      const form = useContactForm(vi.fn())
      fillValid(form)
      form.fields.email = ''
      await form.submit()

      form.fields.message = 'x'
      await nextTick()

      expect(form.errors.message).toBeUndefined()
    })
  })

  describe('submitting a valid form', () => {
    it('sends trimmed values with the Turnstile token', async () => {
      const send = vi.fn<SendContactMessage>().mockResolvedValue(sentResult)
      const { form, resetVerification } = verifiedForm(send)

      expect(await form.submit()).toBeNull()

      expect(send).toHaveBeenCalledWith({
        name: 'Pat Lee',
        email: 'pat@example.com',
        message: 'Hi Jacob, loved the site.',
        website: '',
        turnstileToken: 'token-1',
      })
      expect(form.status.value).toBe('sent')
      expect(resetVerification).not.toHaveBeenCalled()
    })

    it('is "sending" while waiting, and ignores repeat submits', async () => {
      let finish: (result: SendResult) => void = () => {}
      const send = vi.fn<SendContactMessage>(
        () => new Promise<SendResult>((resolve) => (finish = resolve)),
      )
      const { form } = verifiedForm(send)

      const first = form.submit()
      expect(form.status.value).toBe('sending')
      expect(form.isSending.value).toBe(true)

      await form.submit()
      expect(send).toHaveBeenCalledTimes(1)

      finish(sentResult)
      await first
      expect(form.status.value).toBe('sent')
      expect(form.isSending.value).toBe(false)
    })

    it('reports an error if sending fails, keeping the message for a retry', async () => {
      const { form, resetVerification } = verifiedForm(
        vi.fn<SendContactMessage>().mockRejectedValue(new Error('offline')),
      )

      await form.submit()

      expect(form.status.value).toBe('error')
      expect(form.fields.message).toContain('Hi Jacob')
      expect(resetVerification).toHaveBeenCalledOnce()
    })

    it('shows field errors from the server and points to the first one', async () => {
      const { form } = verifiedForm(
        vi.fn<SendContactMessage>().mockResolvedValue({
          status: 'invalid',
          errors: { email: 'Enter a valid email address, like name@example.com.' },
        }),
      )

      expect(await form.submit()).toBe('email')
      expect(form.errors.email).toBe('Enter a valid email address, like name@example.com.')
      expect(form.status.value).toBe('idle')
    })
  })

  describe('Turnstile verification', () => {
    it('doesn’t send without a token, and says why', async () => {
      const send = vi.fn<SendContactMessage>()
      const form = useContactForm(send)
      fillValid(form)

      await form.submit()

      expect(send).not.toHaveBeenCalled()
      expect(form.status.value).toBe('verification-failed')
    })

    it('doesn’t send after the token expires', async () => {
      const send = vi.fn<SendContactMessage>()
      const { form } = verifiedForm(send)

      form.clearVerification()
      await form.submit()

      expect(send).not.toHaveBeenCalled()
      expect(form.status.value).toBe('verification-failed')
    })

    it('uses each token once and asks for a new one after a failed attempt', async () => {
      const send = vi.fn<SendContactMessage>().mockResolvedValue({ status: 'verification-failed' })
      const { form, resetVerification } = verifiedForm(send)

      await form.submit()
      expect(form.status.value).toBe('verification-failed')
      expect(resetVerification).toHaveBeenCalledOnce()

      // Without a new token, a retry isn't sent
      await form.submit()
      expect(send).toHaveBeenCalledTimes(1)

      form.setVerification('token-2')
      send.mockResolvedValue(sentResult)
      await form.submit()
      expect(send.mock.calls[1]![0].turnstileToken).toBe('token-2')
      expect(form.status.value).toBe('sent')
    })

    it('says the check is unavailable once the widget has failed', async () => {
      const send = vi.fn<SendContactMessage>()
      const { form } = verifiedForm(send)

      form.setVerificationUnavailable()
      await form.submit()

      expect(send).not.toHaveBeenCalled()
      expect(form.status.value).toBe('verification-unavailable')
    })

    it('sends normally if the widget recovers with a new token', async () => {
      const send = vi.fn<SendContactMessage>().mockResolvedValue(sentResult)
      const form = useContactForm(send)
      fillValid(form)

      form.setVerificationUnavailable()
      form.setVerification('token-2')
      await form.submit()

      expect(send.mock.calls[0]![0].turnstileToken).toBe('token-2')
      expect(form.status.value).toBe('sent')
    })

    it('goes back to "not yet" after a recovered token expires', async () => {
      const form = useContactForm(vi.fn<SendContactMessage>())
      fillValid(form)

      form.setVerificationUnavailable()
      form.setVerification('token-2')
      form.clearVerification()
      await form.submit()

      expect(form.status.value).toBe('verification-failed')
    })
  })

  describe('honeypot', () => {
    it('skips sending when filled, but still reports "sent"', async () => {
      const send = vi.fn<SendContactMessage>()
      const { form } = verifiedForm(send)
      form.fields.website = 'http://spam.example'

      await form.submit()

      expect(send).not.toHaveBeenCalled()
      expect(form.status.value).toBe('sent')
    })
  })
})
