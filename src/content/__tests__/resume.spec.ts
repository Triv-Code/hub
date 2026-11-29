import { describe, expect, it } from 'vitest'
import { resume } from '../resume'
import { profile } from '../profile'

// The whole resume as one string, for the privacy and NDA guards below.
const everything = JSON.stringify(resume)

describe('resume data', () => {
  describe('privacy', () => {
    it('keeps email and phone empty', () => {
      expect(resume.basics.email).toBe('')
      expect(resume.basics.phone).toBe('')
    })

    it('contains no email address or phone number anywhere', () => {
      expect(everything).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
      expect(everything).not.toMatch(/\d{3}[-.\s]\d{3}[-.\s]\d{4}/)
    })
  })

  describe('NDA', () => {
    it('never mentions forecasting', () => {
      expect(everything).not.toMatch(/forecast/i)
    })
  })

  it('lists positions newest first', () => {
    const starts = resume.work.map((job) => job.startDate)
    expect(starts).toEqual([...starts].sort().reverse())
  })
})

describe('profile (built from the resume)', () => {
  it('takes name, title, and location from basics', () => {
    expect(profile.name).toBe(resume.basics.name)
    expect(profile.title).toBe(resume.basics.label)
    expect(profile.location).toBe('Louisville, KY')
  })

  it('takes its links from the resume profiles', () => {
    expect(profile.links).toEqual([
      { label: 'GitHub', href: 'https://github.com/Triv-Code' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jacobclarkdev' },
    ])
  })
})
