/*
 * The contact form's rules. The browser uses them for instant feedback, and the
 * Worker (worker/contact.ts) imports this same file to check every submission
 * again, so the two can't drift apart. Keep it free of browser- and Vue-only code.
 */

export interface ContactFields {
  name: string
  email: string
  message: string
}

export type ContactField = keyof ContactFields
export type ContactErrors = Partial<Record<ContactField, string>>

/** The order fields appear in the form, so focus can go to the first problem. */
export const FIELD_ORDER: ContactField[] = ['name', 'email', 'message']

export const NAME_MAX = 100
export const EMAIL_MAX = 254
export const MESSAGE_MIN = 10
export const MESSAGE_MAX = 5000

// Deliberately loose: some text, an @, then a domain with a dot. Strict patterns
// reject real addresses; delivery is the real test.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Line breaks or other control characters in a name could be used to add
// email headers, since the name goes into the subject line.
// oxlint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/

const count = (n: number) => n.toLocaleString('en-US')

/**
 * The fields as they'll be sent: surrounding whitespace removed, and only the
 * three contact fields (anything else, like the honeypot, is left out).
 */
export function trimContact(fields: ContactFields): ContactFields {
  return { name: fields.name.trim(), email: fields.email.trim(), message: fields.message.trim() }
}

/**
 * Returns an error message for each field that has a problem; an empty
 * object means the form is valid. All three fields are required.
 * Surrounding whitespace is ignored.
 */
export function validateContact(fields: ContactFields): ContactErrors {
  const errors: ContactErrors = {}
  const { name, email, message } = trimContact(fields)

  if (!name) {
    errors.name = 'Enter your name.'
  } else if (name.length > NAME_MAX) {
    errors.name = `Keep your name under ${NAME_MAX} characters.`
  } else if (CONTROL_CHARACTERS.test(name)) {
    errors.name = 'Your name can only be one line of text.'
  }

  if (!email) {
    errors.email = 'Enter your email so I can reply.'
  } else if (email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address, like name@example.com.'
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
