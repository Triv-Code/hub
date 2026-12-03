import { computed, reactive, ref, watch } from 'vue'
import type { SendContactMessage } from './send'
import {
  FIELD_ORDER,
  trimContact,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactFields,
} from './validateContact'

export type ContactFormStatus =
  'idle' | 'sending' | 'sent' | 'verification-failed' | 'verification-unavailable' | 'error'

export interface ContactFormOptions {
  /** Ask Turnstile for a new token. Called after each attempt that didn't end in "sent". */
  resetVerification?: () => void
}

/**
 * State and behavior for the contact form, independent of any markup.
 *
 * - Validates on submit; after that, a field that has an error is re-checked
 *   as the visitor types, so the error clears (or updates) right away. Fields
 *   without an error aren't flagged mid-typing.
 * - `website` is a honeypot: people never see it, simple bots fill it in. A
 *   filled honeypot skips sending and still reports "sent".
 * - Needs a Turnstile token (`setVerification`) before it sends. Tokens work
 *   once, so each attempt uses up the current one.
 * - Submitting without a token says why: "verification-failed" while the check
 *   may still come through, "verification-unavailable" once the widget has
 *   failed (`setVerificationUnavailable`), until a new token arrives.
 * - Field errors from the server are shown like the form's own.
 * - Ignores repeat submits while a send is in progress.
 */
export function useContactForm(send: SendContactMessage, options: ContactFormOptions = {}) {
  const fields = reactive<ContactFields & { website: string }>({
    name: '',
    email: '',
    message: '',
    website: '',
  })
  const errors = reactive<ContactErrors>({})
  const status = ref<ContactFormStatus>('idle')
  const isSending = computed(() => status.value === 'sending')
  let verificationToken = ''
  let verificationUnavailable = false

  function setErrors(next: ContactErrors) {
    for (const field of FIELD_ORDER) {
      if (next[field]) errors[field] = next[field]
      else delete errors[field]
    }
  }

  const firstWithError = (found: ContactErrors) => FIELD_ORDER.find((field) => found[field]) ?? null

  watch(
    () => [fields.name, fields.email, fields.message],
    () => {
      const next = validateContact(fields)
      for (const field of FIELD_ORDER) {
        if (!errors[field]) continue
        if (next[field]) errors[field] = next[field]
        else delete errors[field]
      }
    },
  )

  function setVerification(token: string) {
    verificationToken = token
    verificationUnavailable = false
  }

  function clearVerification() {
    verificationToken = ''
  }

  function setVerificationUnavailable() {
    verificationToken = ''
    verificationUnavailable = true
  }

  /**
   * Validates and sends. Returns the first field with an error (for moving
   * focus there), or null when there's nothing to fix.
   */
  async function submit(): Promise<ContactField | null> {
    if (isSending.value) return null

    const found = validateContact(fields)
    setErrors(found)
    const firstInvalid = firstWithError(found)
    if (firstInvalid) return firstInvalid

    if (fields.website.trim() !== '') {
      status.value = 'sent'
      return null
    }

    if (!verificationToken) {
      status.value = verificationUnavailable ? 'verification-unavailable' : 'verification-failed'
      return null
    }

    status.value = 'sending'
    const turnstileToken = verificationToken
    verificationToken = ''

    const result = await send({
      ...trimContact(fields),
      website: fields.website,
      turnstileToken,
    }).catch(() => ({ status: 'error' as const }))

    if (result.status !== 'sent') options.resetVerification?.()

    if (result.status === 'invalid') {
      setErrors(result.errors)
      status.value = 'idle'
      return firstWithError(result.errors)
    }

    status.value = result.status
    return null
  }

  return {
    fields,
    errors,
    status,
    isSending,
    submit,
    setVerification,
    clearVerification,
    setVerificationUnavailable,
  }
}
