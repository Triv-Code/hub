import { describe, expect, it } from 'vitest'
import { MESSAGE_MAX, SUBJECT_MAX, validateContact, type ContactFields } from '../validateContact'

const valid: ContactFields = {
  email: 'pat@example.com',
  subject: '',
  message: 'Hi Jacob, loved the site.',
}

const check = (overrides: Partial<ContactFields>) => validateContact({ ...valid, ...overrides })

describe('validateContact', () => {
  it('accepts a valid form, with or without a subject', () => {
    expect(check({})).toEqual({})
    expect(check({ subject: 'Role at Acme' })).toEqual({})
  })

  describe('email', () => {
    it('is required', () => {
      expect(check({ email: '' }).email).toBe('Enter your email so I can reply.')
      expect(check({ email: '   ' }).email).toBe('Enter your email so I can reply.')
    })

    it('needs the basic shape of an address', () => {
      for (const email of ['pat', 'pat@', 'pat@example', '@example.com', 'pat @example.com']) {
        expect(check({ email }).email).toBe('Enter a valid email address, like name@example.com.')
      }
    })

    it('accepts ordinary real-world addresses, ignoring surrounding spaces', () => {
      for (const email of ['pat.lee+jobs@mail.example.co.uk', '  pat@example.com  ']) {
        expect(check({ email }).email).toBeUndefined()
      }
    })
  })

  describe('subject', () => {
    it('is optional but has a length limit', () => {
      expect(check({ subject: 'a'.repeat(SUBJECT_MAX) }).subject).toBeUndefined()
      expect(check({ subject: 'a'.repeat(SUBJECT_MAX + 1) }).subject).toBe(
        'Keep the subject under 150 characters.',
      )
    })
  })

  describe('message', () => {
    it('is required', () => {
      expect(check({ message: '  ' }).message).toBe('Enter a message.')
    })

    it('needs at least 10 characters, not counting surrounding spaces', () => {
      expect(check({ message: '   long enough   ' }).message).toBeUndefined()
      expect(check({ message: '  short  ' }).message).toBe(
        'Your message needs at least 10 characters.',
      )
    })

    it('has an upper limit and says how long the message is', () => {
      expect(check({ message: 'a'.repeat(MESSAGE_MAX) }).message).toBeUndefined()
      expect(check({ message: 'a'.repeat(5123) }).message).toBe(
        "Keep your message under 5,000 characters (it's 5,123 now).",
      )
    })
  })

  it('reports every problem at once', () => {
    expect(Object.keys(check({ email: '', message: '' }))).toEqual(['email', 'message'])
  })
})
