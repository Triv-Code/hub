import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { useContactForm } from '../useContactForm'
import type { SendContactMessage, SendResult } from '../send'

const sentResult: SendResult = { status: 'sent' }

function fillValid(form: ReturnType<typeof useContactForm>) {
  form.fields.email = ' pat@example.com '
  form.fields.message = '  Hi Jacob, loved the site.  '
}

describe('useContactForm', () => {
  it('starts empty, with no errors', () => {
    const form = useContactForm(vi.fn())

    expect(form.fields).toEqual({ email: '', subject: '', message: '', website: '' })
    expect(form.errors).toEqual({})
    expect(form.status.value).toBe('idle')
  })

  describe('submitting an invalid form', () => {
    it('shows errors, points to the first problem, and sends nothing', async () => {
      const send = vi.fn<SendContactMessage>()
      const form = useContactForm(send)

      const firstInvalid = await form.submit()

      expect(firstInvalid).toBe('email')
      expect(Object.keys(form.errors)).toEqual(['email', 'message'])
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
    it('sends trimmed values, with a default subject when blank', async () => {
      const send = vi.fn<SendContactMessage>().mockResolvedValue(sentResult)
      const form = useContactForm(send)
      fillValid(form)

      expect(await form.submit()).toBeNull()

      expect(send).toHaveBeenCalledWith({
        email: 'pat@example.com',
        subject: 'Message from your site',
        message: 'Hi Jacob, loved the site.',
      })
      expect(form.status.value).toBe('sent')
    })

    it('uses the visitor’s subject when given', async () => {
      const send = vi.fn<SendContactMessage>().mockResolvedValue(sentResult)
      const form = useContactForm(send)
      fillValid(form)
      form.fields.subject = '  Role at Acme '

      await form.submit()

      expect(send.mock.calls[0]![0].subject).toBe('Role at Acme')
    })

    it('is "sending" while waiting, and ignores repeat submits', async () => {
      let finish: (result: SendResult) => void = () => {}
      const send = vi.fn<SendContactMessage>(
        () => new Promise<SendResult>((resolve) => (finish = resolve)),
      )
      const form = useContactForm(send)
      fillValid(form)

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

    it('reports "not connected" when the sender says so', async () => {
      const form = useContactForm(
        vi.fn<SendContactMessage>().mockResolvedValue({ status: 'not-connected' }),
      )
      fillValid(form)

      await form.submit()

      expect(form.status.value).toBe('not-connected')
    })

    it('reports an error if sending fails, keeping the message for a retry', async () => {
      const form = useContactForm(
        vi.fn<SendContactMessage>().mockRejectedValue(new Error('offline')),
      )
      fillValid(form)

      await form.submit()

      expect(form.status.value).toBe('error')
      expect(form.fields.message).toContain('Hi Jacob')
    })
  })

  describe('honeypot', () => {
    it('skips sending when filled, but still reports "sent"', async () => {
      const send = vi.fn<SendContactMessage>()
      const form = useContactForm(send)
      fillValid(form)
      form.fields.website = 'http://spam.example'

      await form.submit()

      expect(send).not.toHaveBeenCalled()
      expect(form.status.value).toBe('sent')
    })
  })
})
