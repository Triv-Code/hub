import type { ResumeLocation, ResumeWork } from './types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/**
 * "2024-04" → "Apr 2024", "2021" → "2021".
 * Splits the string instead of using Date, so time zones can't shift a month.
 * Anything it doesn't recognize is returned as-is.
 */
export function formatResumeDate(isoDate: string): string {
  const [year, month] = isoDate.split('-')
  if (!year || !/^\d{4}$/.test(year)) return isoDate
  if (month === undefined) return year

  const name = MONTHS[Number(month) - 1]
  return name ? `${name} ${year}` : isoDate
}

/** { city: 'Louisville', region: 'KY' } → "Louisville, KY". Missing parts are skipped. */
export function formatLocation(location: ResumeLocation | undefined): string {
  if (!location) return ''
  return [location.city, location.region].filter(Boolean).join(', ')
}

/** "https://www.linkedin.com/in/x" → "linkedin.com/in/x": a link's address as printed text. */
export function formatUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
}

/** "Apr 2024 – Nov 2026", or "Apr 2024 – Present" when there's no end date. */
export function formatDateRange(start: string, end?: string): string {
  const to = end ? formatResumeDate(end) : 'Present'
  return `${formatResumeDate(start)} – ${to}`
}

export interface PositionSummary {
  title: string
  dates: string
}

export interface CompanyGroup {
  name: string
  location?: string
  description?: string
  /** In the same order as the resume (newest first). */
  positions: PositionSummary[]
  /** Every position's highlights, in order. */
  highlights: string[]
}

/**
 * JSON Resume stores one entry per position. Consecutive entries at the same
 * company become one group, so promotions show together under one heading.
 * A later return to an earlier company stays a separate group.
 */
export function groupWorkByCompany(work: ResumeWork[]): CompanyGroup[] {
  const groups: CompanyGroup[] = []

  for (const job of work) {
    const position = { title: job.position, dates: formatDateRange(job.startDate, job.endDate) }
    const current = groups[groups.length - 1]

    if (current && current.name === job.name) {
      current.positions.push(position)
      current.highlights.push(...(job.highlights ?? []))
      continue
    }

    groups.push({
      name: job.name,
      location: job.location,
      description: job.description,
      positions: [position],
      highlights: [...(job.highlights ?? [])],
    })
  }

  return groups
}

export interface HighlightParts {
  /** The bold lead-in, or null when the bullet has none. */
  lead: string | null
  text: string
}

const LEAD_PATTERN = /^\*\*(.+?)\*\*\s*([\s\S]*)$/

/**
 * Splits "**Bold lead.** The rest" into its lead and text, for rendering the
 * lead in <strong> without inserting HTML. Bullets without a well-formed
 * leading **…** are returned whole as plain text.
 */
export function parseHighlight(highlight: string): HighlightParts {
  const match = LEAD_PATTERN.exec(highlight)
  if (!match) return { lead: null, text: highlight }

  return { lead: match[1] ?? null, text: match[2] ?? '' }
}
