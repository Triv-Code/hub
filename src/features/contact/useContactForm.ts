import { computed, reactive, ref, watch } from 'vue'
import { DEFAULT_SUBJECT, type SendContactMessage } from './send'
import {
  FIELD_ORDER,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactFields,
} from './validateContact'

export type ContactFormStatus = 'idle' | 'sending' | 'sent' | 'not-connected' | 'error'

/**
 * State and behavior for the contact form, independent of any markup.
 *
 * - Validates on submit; after that, a field that has an error is re-checked
 *   as the visitor types, so the error clears (or updates) right away. Fields
 *   without an error aren't flagged mid-typing.
 * - `website` is a honeypot: people never see it, simple bots fill it in. A
 *   filled honeypot skips sending and still reports "sent".
 * - Ignores repeat submits while a send is in progress.
 */
export function useContactForm(send: SendContactMessage) {
  const fields = reactive<ContactFields & { website: string }>({
    email: '',
    subject: '',
    message: '',
    website: '',
  })
  const errors = reactive<ContactErrors>({})
  const status = ref<ContactFormStatus>('idle')
  const isSending = computed(() => status.value === 'sending')

  function setErrors(next: ContactErrors) {
    for (const field of FIELD_ORDER) {
      if (next[field]) errors[field] = next[field]
      else delete errors[field]
    }
  }

  watch(
    () => [fields.email, fields.subject, fields.message],
    () => {
      const next = validateContact(fields)
      for (const field of FIELD_ORDER) {
        if (!errors[field]) continue
        if (next[field]) errors[field] = next[field]
        else delete errors[field]
      }
    },
  )

  /**
   * Validates and sends. Returns the first field with an error (for moving
   * focus there), or null when there's nothing to fix.
   */
  async function submit(): Promise<ContactField | null> {
    if (isSending.value) return null

    const found = validateContact(fields)
    setErrors(found)
    const firstInvalid = FIELD_ORDER.find((field) => found[field]) ?? null
    if (firstInvalid) return firstInvalid

    if (fields.website.trim() !== '') {
      status.value = 'sent'
      return null
    }

    status.value = 'sending'
    try {
      const result = await send({
        email: fields.email.trim(),
        subject: fields.subject.trim() || DEFAULT_SUBJECT,
        message: fields.message.trim(),
      })
      status.value = result.status
    } catch {
      status.value = 'error'
    }
    return null
  }

  return { fields, errors, status, isSending, submit }
}
