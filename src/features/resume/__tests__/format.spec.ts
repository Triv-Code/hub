import { describe, expect, it } from 'vitest'
import {
  formatDateRange,
  formatLocation,
  formatResumeDate,
  formatUrl,
  groupWorkByCompany,
  parseHighlight,
} from '../format'
import type { ResumeWork } from '../types'

describe('formatResumeDate', () => {
  it('formats year-month dates as "Mon YYYY"', () => {
    expect(formatResumeDate('2024-04')).toBe('Apr 2024')
    expect(formatResumeDate('2022-01')).toBe('Jan 2022')
    expect(formatResumeDate('2026-12')).toBe('Dec 2026')
  })

  it('keeps year-only dates as the year', () => {
    expect(formatResumeDate('2021')).toBe('2021')
  })

  it('ignores a day if one is given', () => {
    expect(formatResumeDate('2024-04-15')).toBe('Apr 2024')
  })

  it('returns anything it does not recognize unchanged', () => {
    expect(formatResumeDate('2024-13')).toBe('2024-13')
    expect(formatResumeDate('spring 2020')).toBe('spring 2020')
    expect(formatResumeDate('')).toBe('')
  })
})

describe('formatLocation', () => {
  it('joins city and region', () => {
    expect(formatLocation({ city: 'Louisville', region: 'KY', countryCode: 'US' })).toBe(
      'Louisville, KY',
    )
  })

  it('skips missing parts and handles no location', () => {
    expect(formatLocation({ city: 'Louisville' })).toBe('Louisville')
    expect(formatLocation(undefined)).toBe('')
  })
})

describe('formatUrl', () => {
  it('drops the scheme and a leading www', () => {
    expect(formatUrl('https://trivcode.dev')).toBe('trivcode.dev')
    expect(formatUrl('https://www.linkedin.com/in/jacobclarkdev')).toBe(
      'linkedin.com/in/jacobclarkdev',
    )
    expect(formatUrl('http://example.com/a')).toBe('example.com/a')
  })

  it('drops a trailing slash', () => {
    expect(formatUrl('https://trivcode.dev/')).toBe('trivcode.dev')
  })

  it('keeps www when it is not at the start of the host', () => {
    expect(formatUrl('https://wwwx.dev')).toBe('wwwx.dev')
  })
})

describe('formatDateRange', () => {
  it('joins start and end with an en dash', () => {
    expect(formatDateRange('2024-04', '2026-11')).toBe('Apr 2024 – Nov 2026')
  })

  it('says "Present" when there is no end date', () => {
    expect(formatDateRange('2024-04')).toBe('Apr 2024 – Present')
  })
})

describe('groupWorkByCompany', () => {
  const job = (overrides: Partial<ResumeWork>): ResumeWork => ({
    name: 'Acme',
    position: 'Engineer',
    startDate: '2024-01',
    ...overrides,
  })

  it('groups consecutive positions at one company, keeping their order', () => {
    const groups = groupWorkByCompany([
      job({
        position: 'Engineer',
        startDate: '2024-04',
        endDate: '2026-11',
        highlights: ['A', 'B'],
      }),
      job({ position: 'Junior', startDate: '2022-04', endDate: '2024-04', highlights: ['C'] }),
      job({ position: 'Intern', startDate: '2022-01', endDate: '2022-04' }),
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0]!.positions).toEqual([
      { title: 'Engineer', dates: 'Apr 2024 – Nov 2026' },
      { title: 'Junior', dates: 'Apr 2022 – Apr 2024' },
      { title: 'Intern', dates: 'Jan 2022 – Apr 2022' },
    ])
    expect(groups[0]!.highlights).toEqual(['A', 'B', 'C'])
  })

  it('takes the company details from its first (newest) entry', () => {
    const [group] = groupWorkByCompany([
      job({ location: 'Remote', description: 'Newest description' }),
      job({ location: 'Office', description: 'Older description' }),
    ])

    expect(group!.location).toBe('Remote')
    expect(group!.description).toBe('Newest description')
  })

  it('keeps different companies, and a return to an earlier company, as separate groups', () => {
    const groups = groupWorkByCompany([
      job({ name: 'Acme' }),
      job({ name: 'Globex' }),
      job({ name: 'Acme' }),
    ])

    expect(groups.map((group) => group.name)).toEqual(['Acme', 'Globex', 'Acme'])
  })

  it('does not change the input', () => {
    const work = [job({ highlights: ['A'] }), job({ highlights: ['B'] })]
    groupWorkByCompany(work)

    expect(work[0]!.highlights).toEqual(['A'])
  })

  it('returns no groups for no work', () => {
    expect(groupWorkByCompany([])).toEqual([])
  })
})

describe('parseHighlight', () => {
  it('splits a bold lead-in from the rest', () => {
    expect(parseHighlight('**Led a feature.** Wrote most of it.')).toEqual({
      lead: 'Led a feature.',
      text: 'Wrote most of it.',
    })
  })

  it('handles lead-ins that end mid-sentence', () => {
    expect(parseHighlight('**Hardened a nightly sync** after a bug.')).toEqual({
      lead: 'Hardened a nightly sync',
      text: 'after a bug.',
    })
  })

  it('returns bullets without markers as plain text', () => {
    expect(parseHighlight('Just a bullet.')).toEqual({ lead: null, text: 'Just a bullet.' })
  })

  it('treats unbalanced or mid-sentence markers as plain text', () => {
    expect(parseHighlight('**Unclosed lead and text')).toEqual({
      lead: null,
      text: '**Unclosed lead and text',
    })
    expect(parseHighlight('Text with **bold** later')).toEqual({
      lead: null,
      text: 'Text with **bold** later',
    })
  })

  it('never produces HTML: markup in the text stays as literal text', () => {
    expect(parseHighlight('**<b>Lead</b>** <i>rest</i>')).toEqual({
      lead: '<b>Lead</b>',
      text: '<i>rest</i>',
    })
  })
})

describe('the real resume', () => {
  it('gives every bullet a bold lead-in', async () => {
    const { resume } = await import('@/content/resume')
    const highlights = resume.work.flatMap((entry) => entry.highlights ?? [])

    expect(highlights.length).toBeGreaterThan(0)
    highlights.forEach((highlight) => expect(parseHighlight(highlight).lead).not.toBeNull())
  })
})
