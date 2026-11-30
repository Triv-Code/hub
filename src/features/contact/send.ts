import type { ContactFields } from './validateContact'

/** What the form hands to whichever service delivers it. */
export type ContactMessage = ContactFields

export type SendResult = { status: 'sent' } | { status: 'not-connected' } | { status: 'error' }

/**
 * The one piece that changes when a form service is chosen: a function that
 * delivers a message and reports what happened. Everything else in the
 * contact form stays the same.
 */
export type SendContactMessage = (message: ContactMessage) => Promise<SendResult>

/**
 * Until a form service is set up: pauses briefly (so the "Sending…" state is
 * visible) and reports that the form isn't connected. Nothing is sent.
 */
export const notConnectedSender: SendContactMessage = async () => {
  await new Promise((resolve) => setTimeout(resolve, 600))
  return { status: 'not-connected' }
}
