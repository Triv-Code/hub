export interface ContactFields {
  email: string
  subject: string
  message: string
}

export type ContactField = keyof ContactFields
export type ContactErrors = Partial<Record<ContactField, string>>

/** The order fields appear in the form, so focus can go to the first problem. */
export const FIELD_ORDER: ContactField[] = ['email', 'subject', 'message']

export const MESSAGE_MIN = 10
export const MESSAGE_MAX = 5000
export const SUBJECT_MAX = 150

// Deliberately loose: some text, an @, then a domain with a dot. Strict patterns
// reject real addresses; the form service does the final check.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const count = (n: number) => n.toLocaleString('en-US')

/**
 * Returns an error message for each field that has a problem; an empty
 * object means the form is valid. Email and message are required; the
 * subject is optional. Surrounding whitespace is ignored.
 */
export function validateContact(fields: ContactFields): ContactErrors {
  const errors: ContactErrors = {}
  const email = fields.email.trim()
  const subject = fields.subject.trim()
  const message = fields.message.trim()

  if (!email) {
    errors.email = 'Enter your email so I can reply.'
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address, like name@example.com.'
  }

  if (subject.length > SUBJECT_MAX) {
    errors.subject = `Keep the subject under ${SUBJECT_MAX} characters.`
  }

  if (!message) {
    errors.message = 'Enter a message.'
  } else if (message.length < MESSAGE_MIN) {
    errors.message = `Your message needs at least ${MESSAGE_MIN} characters.`
  } else if (message.length > MESSAGE_MAX) {
    errors.message = `Keep your message under ${count(MESSAGE_MAX)} characters (it's ${count(message.length)} now).`
  }

  return errors
}
