// @vitest-environment node
import { describe, expect, it } from 'vitest'
import data from '../../../src/content/resume.json' with { type: 'json' }
import type { Resume } from '../../../src/features/resume/types.ts'
import {
  BuildError,
  checkPrivateDetails,
  checkResumeShape,
  contactRuns,
  parseBuildArgs,
  privateOutputPath,
} from '../plan.ts'

const resume: Resume = data
const REPO = '/home/me/hub'
const details = {
  email: 'name@example.com',
  phone: '555-555-0100',
  output: '../job-search/resume.pdf',
}

describe('parseBuildArgs', () => {
  it('defaults to a public build', () => {
    expect(parseBuildArgs([])).toEqual({ private: false, input: undefined, output: undefined })
  })

  it('reads --private, --input and --output', () => {
    expect(parseBuildArgs(['--private', '--input', 'a.json', '--output', 'b.pdf'])).toEqual({
      private: true,
      input: 'a.json',
      output: 'b.pdf',
    })
  })

  it('rejects --input or --output without --private', () => {
    expect(() => parseBuildArgs(['--input', 'a.json'])).toThrow(BuildError)
    expect(() => parseBuildArgs(['--output', 'b.pdf'])).toThrow(BuildError)
  })

  it('rejects unknown options', () => {
    expect(() => parseBuildArgs(['--privat'])).toThrow(BuildError)
  })
})

describe('privateOutputPath', () => {
  const args = { private: true }

  it("uses the private file's default output", () => {
    expect(privateOutputPath(args, '../job-search/resume.pdf', REPO)).toBe(
      '/home/me/job-search/resume.pdf',
    )
  })

  it('puts a tailored PDF next to its JSON', () => {
    const tailored = { ...args, input: '../job-search/tailored/acme.json' }
    expect(privateOutputPath(tailored, 'ignored.pdf', REPO)).toBe(
      '/home/me/job-search/tailored/acme.pdf',
    )
  })

  it('prefers --output over everything else', () => {
    const explicit = { ...args, input: '../job-search/acme.json', output: '/tmp/out.pdf' }
    expect(privateOutputPath(explicit, 'ignored.pdf', REPO)).toBe('/tmp/out.pdf')
  })

  it.each([
    'public/resume.pdf',
    'dist/resume.pdf',
    'resume.pdf',
    '../hub/x.pdf',
    '/home/me/hub/a/b.pdf',
  ])('refuses %s, which is inside the repo', (output) => {
    expect(() => privateOutputPath({ ...args, output }, 'ignored.pdf', REPO)).toThrow(BuildError)
  })

  it('allows a sibling folder whose name starts with the repo name', () => {
    expect(privateOutputPath({ ...args, output: '../hub-private/a.pdf' }, 'x', REPO)).toBe(
      '/home/me/hub-private/a.pdf',
    )
  })
})

describe('checkPrivateDetails', () => {
  it('accepts a complete file', () => {
    expect(checkPrivateDetails(details)).toEqual(details)
  })

  it.each(['email', 'phone', 'output'])('rejects a missing or empty %s', (key) => {
    expect(() => checkPrivateDetails({ ...details, [key]: '' })).toThrow(`"${key}"`)
  })

  it('rejects something that is not an object', () => {
    expect(() => checkPrivateDetails(null)).toThrow(BuildError)
  })
})

describe('checkResumeShape', () => {
  it('accepts the committed resume', () => {
    expect(checkResumeShape(resume, 'resume.json')).toBe(resume)
  })

  it('lists every missing section', () => {
    const { work: _work, skills: _skills, ...partial } = resume
    expect(() => checkResumeShape(partial, 'acme.json')).toThrow(
      'acme.json is missing or has the wrong type for: work, skills',
    )
  })
})

describe('contactRuns', () => {
  it('links the contact form, then the profiles, in the public version', () => {
    expect(contactRuns(resume)).toEqual([
      { text: 'trivcode.dev/contact', link: 'https://trivcode.dev/contact' },
      { text: 'github.com/Triv-Code', link: 'https://github.com/Triv-Code' },
      { text: 'linkedin.com/in/jacobclarkdev', link: 'https://www.linkedin.com/in/jacobclarkdev' },
    ])
  })

  it('puts the email and phone first in the private version, with no form link', () => {
    const runs = contactRuns(resume, details)
    expect(runs.slice(0, 2)).toEqual([
      { text: 'name@example.com', link: 'mailto:name@example.com' },
      { text: '555-555-0100' },
    ])
    expect(runs.some((run) => run.text.includes('trivcode.dev'))).toBe(false)
  })
})
