import { CONTACT_ENDPOINT, type ContactRequest, type ContactResponse } from './api'

export type SendResult = ContactResponse

/**
 * Delivers a message and reports what happened. The form takes this as a
 * parameter, so tests can pass a fake instead of calling the Worker.
 */
export type SendContactMessage = (request: ContactRequest) => Promise<SendResult>

const STATUSES = new Set<string>(['sent', 'invalid', 'verification-failed', 'error'])

function isContactResponse(value: unknown): value is ContactResponse {
  if (typeof value !== 'object' || value === null || !('status' in value)) return false
  if (!STATUSES.has(String(value.status))) return false
  return value.status !== 'invalid' || ('errors' in value && typeof value.errors === 'object')
}

/**
 * Posts the message to the Worker (worker/contact.ts). Anything other than a
 * recognized answer, such as a host error page, counts as an error. A network
 * failure (offline) throws, and the form reports it the same way.
 */
export const sendToWorker: SendContactMessage = async (request) => {
  const response = await fetch(CONTACT_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  const body: unknown = await response.json().catch(() => null)
  return isContactResponse(body) ? body : { status: 'error' }
}
