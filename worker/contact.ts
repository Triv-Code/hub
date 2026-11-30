/*
 * POST /api/contact: checks a contact form submission and emails it to Jacob.
 *
 * Order of checks:
 *   1. Honeypot filled → answer "sent" and do nothing (bots get no signal).
 *   2. Fields validated with the same rules as the form (cheap, so before Turnstile).
 *   3. Turnstile token verified with Cloudflare (tokens are single use).
 *   4. Sent through the EMAIL binding: To the CONTACT_DESTINATION secret,
 *      Reply-To the visitor, so answering the email goes straight to them.
 *
 * Never logs the destination address or anything the visitor wrote.
 */
import type { ContactRequest, ContactResponse } from '../src/features/contact/api'
import { trimContact, validateContact } from '../src/features/contact/validateContact'

export const SITE_NAME = 'trivcode.dev'
export const SENDER = { email: 'contact@trivcode.dev', name: 'trivcode.dev contact form' }
export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export type ContactEnv = Pick<Env, 'EMAIL' | 'TURNSTILE_SECRET_KEY' | 'CONTACT_DESTINATION'>

const respond = (body: ContactResponse, status = 200) => Response.json(body, { status })

/** Reads the JSON body, treating anything missing or not a string as empty. */
async function readRequest(request: Request): Promise<ContactRequest | null> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return null
  }
  if (typeof body !== 'object' || body === null) return null

  const field = (key: keyof ContactRequest) => {
    const value = (body as Record<string, unknown>)[key]
    return typeof value === 'string' ? value : ''
  }
  return {
    name: field('name'),
    email: field('email'),
    message: field('message'),
    website: field('website'),
    turnstileToken: field('turnstileToken'),
  }
}

type TurnstileOutcome = 'passed' | 'failed' | 'unavailable'

async function verifyTurnstile(
  token: string,
  secret: string,
  visitorIp: string | null,
): Promise<TurnstileOutcome> {
  if (!token) return 'failed'

  const form = new FormData()
  form.append('secret', secret)
  form.append('response', token)
  if (visitorIp) form.append('remoteip', visitorIp)

  try {
    const response = await fetch(SITEVERIFY_URL, { method: 'POST', body: form })
    const result = await response.json<{ success?: boolean }>()
    return result.success === true ? 'passed' : 'failed'
  } catch {
    return 'unavailable'
  }
}

export function composeEmail(fields: { name: string; email: string; message: string }) {
  return {
    subject: `Message from ${fields.name} via ${SITE_NAME}`,
    text: [
      `Name: ${fields.name}`,
      `Email: ${fields.email}`,
      '',
      fields.message,
      '',
      '—',
      `Sent from the contact form on ${SITE_NAME}. Reply to this email to answer ${fields.name} directly.`,
    ].join('\n'),
  }
}

export async function handleContact(request: Request, env: ContactEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { Allow: 'POST' } })
  }

  const submission = await readRequest(request)
  if (!submission) return respond({ status: 'error' }, 400)

  if (submission.website.trim() !== '') return respond({ status: 'sent' })

  const errors = validateContact(submission)
  if (Object.keys(errors).length > 0) return respond({ status: 'invalid', errors }, 422)

  const turnstile = await verifyTurnstile(
    submission.turnstileToken,
    env.TURNSTILE_SECRET_KEY,
    request.headers.get('CF-Connecting-IP'),
  )
  if (turnstile === 'failed') return respond({ status: 'verification-failed' }, 403)
  if (turnstile === 'unavailable') return respond({ status: 'error' }, 502)

  const fields = trimContact(submission)
  try {
    await env.EMAIL.send({
      to: env.CONTACT_DESTINATION,
      from: SENDER,
      replyTo: fields.email,
      ...composeEmail(fields),
    })
  } catch (error) {
    // Only the error code: messages can echo addresses
    const code = error instanceof Error && 'code' in error ? String(error.code) : 'unknown'
    console.error(`contact: email send failed (${code})`)
    return respond({ status: 'error' }, 502)
  }

  return respond({ status: 'sent' })
}
