import { describe, expect, it } from 'vitest'
import {
  EMAIL_MAX,
  MESSAGE_MAX,
  NAME_MAX,
  trimContact,
  validateContact,
  type ContactFields,
} from '../validateContact'

const valid: ContactFields = {
  name: 'Pat Lee',
  email: 'pat@example.com',
  message: 'Hi Jacob, loved the site.',
}

const check = (overrides: Partial<ContactFields>) => validateContact({ ...valid, ...overrides })

describe('validateContact', () => {
  it('accepts a valid form', () => {
    expect(check({})).toEqual({})
  })

  describe('name', () => {
    it('is required', () => {
      expect(check({ name: '' }).name).toBe('Enter your name.')
      expect(check({ name: '   ' }).name).toBe('Enter your name.')
    })

    it('has a length limit', () => {
      expect(check({ name: 'a'.repeat(NAME_MAX) }).name).toBeUndefined()
      expect(check({ name: 'a'.repeat(NAME_MAX + 1) }).name).toBe(
        'Keep your name under 100 characters.',
      )
    })

    it('must be one line, since it goes into the email subject', () => {
      for (const name of ['Pat\nLee', 'Pat\r\nBcc: someone@example.com', 'Pat\tLee']) {
        expect(check({ name }).name).toBe('Your name can only be one line of text.')
      }
    })

    it('accepts names from any language, ignoring surrounding spaces', () => {
      for (const name of ['  Pat Lee  ', 'Zoë O’Brien-Núñez', '李小龍']) {
        expect(check({ name }).name).toBeUndefined()
      }
    })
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

    it('has a length limit', () => {
      const tooLong = `${'a'.repeat(EMAIL_MAX)}@example.com`
      expect(check({ email: tooLong }).email).toBe(
        'Enter a valid email address, like name@example.com.',
      )
    })

    it('accepts ordinary real-world addresses, ignoring surrounding spaces', () => {
      for (const email of ['pat.lee+jobs@mail.example.co.uk', '  pat@example.com  ']) {
        expect(check({ email }).email).toBeUndefined()
      }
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

    it('may span several lines', () => {
      expect(check({ message: 'Hi Jacob,\n\nLoved the site.' }).message).toBeUndefined()
    })
  })

  it('reports every problem at once, in form order', () => {
    expect(Object.keys(check({ name: '', email: '', message: '' }))).toEqual([
      'name',
      'email',
      'message',
    ])
  })
})

describe('trimContact', () => {
  it('removes surrounding whitespace from every field', () => {
    expect(trimContact({ name: ' Pat ', email: ' pat@example.com ', message: '\n Hi \n' })).toEqual(
      {
        name: 'Pat',
        email: 'pat@example.com',
        message: 'Hi',
      },
    )
  })
})
