/*
 * The contract between the contact form and the Worker's /api/contact endpoint.
 * Both sides import these types, so a change to one shows up as a type error in the other.
 */
import type { ContactErrors, ContactFields } from './validateContact'

export const CONTACT_ENDPOINT = '/api/contact'

export interface ContactRequest extends ContactFields {
  /** Honeypot: hidden from people, so it should always be empty. */
  website: string
  /** Proof from Cloudflare Turnstile that a person filled in the form. Single use. */
  turnstileToken: string
}

export type ContactResponse =
  | { status: 'sent' }
  /** The fields failed validation; same messages the form shows. */
  | { status: 'invalid'; errors: ContactErrors }
  /** The Turnstile check failed or expired; the form should get a fresh token. */
  | { status: 'verification-failed' }
  | { status: 'error' }
