/*
 * Draws the resume as a one-page US Letter PDF with pdfkit.
 *
 * The layout recreates Jacob's existing ReportLab resume: single column,
 * Heros (a Helvetica-style font), olive accent, small caps-style section
 * headings with a rule under each. Sizes are in PDF points (72 per inch).
 *
 * pdfkit places text by the top of its line box. Rows with text on both sides
 * (company and location, role and dates) line the two sides up on their
 * baselines instead, so different font sizes still sit on one line.
 */
import PDFDocument from 'pdfkit'
import { fileURLToPath } from 'node:url'
import {
  formatLocation,
  formatResumeDate,
  formatUrl,
  groupWorkByCompany,
  parseHighlight,
} from '../../src/features/resume/format.ts'
import type { Resume } from '../../src/features/resume/types.ts'

type FontName = 'regular' | 'bold' | 'italic' | 'boldItalic'

const FONT_FILES: Record<FontName, string> = {
  regular: 'Heros-Regular.ttf',
  bold: 'Heros-Bold.ttf',
  italic: 'Heros-Italic.ttf',
  boldItalic: 'Heros-BoldItalic.ttf',
}

/** Each font's ascender as a fraction of the font size, from the font files. */
const ASCENT: Record<FontName, number> = {
  regular: 1.148,
  bold: 1.125,
  italic: 1.126,
  boldItalic: 1.123,
}

const INCH = 72
const PAGE = { width: 8.5 * INCH, height: 11 * INCH }
const MARGIN = { x: 0.7 * INCH, y: 0.5 * INCH }
const CONTENT_WIDTH = PAGE.width - 2 * MARGIN.x

const COLOR = { ink: '#1a1a1a', muted: '#555555', accent: '#556B2F' }

const BODY = 10.25
/** Line height as a multiple of the font size. */
const LEADING = 1.18
/** Space above each section heading. */
const SECTION_GAP = 7
/** Space above each bullet. */
const BULLET_GAP = 0.5
const BULLET_INDENT = 12

/**
 * Turns ligatures off. Some PDF text readers drop letters where "fi", "fl" or
 * "ff" are drawn as one glyph ("greenfield" came out as "greenfeld").
 * fontkit takes { tag: false } to switch off a default feature, but
 * @types/pdfkit only types the array form, which can add features and never
 * remove them; hence the cast.
 */
const NO_LIGATURES = { liga: false, clig: false } as unknown as PDFKit.Mixins.OpenTypeFeatures[]

interface Style {
  font: FontName
  size: number
  /** Line height in points. */
  leading: number
  color: string
}

const STYLE = {
  name: { font: 'bold', size: 22, leading: 25, color: COLOR.ink },
  tagline: { font: 'bold', size: 12, leading: 15, color: COLOR.accent },
  contact: { font: 'regular', size: 9, leading: 11.5, color: COLOR.muted },
  heading: { font: 'bold', size: 11.5, leading: 13, color: COLOR.accent },
  body: { font: 'regular', size: BODY, leading: BODY * LEADING, color: COLOR.ink },
  bullet: { font: 'regular', size: BODY, leading: BODY * (LEADING - 0.02), color: COLOR.ink },
  company: { font: 'bold', size: 12, leading: 14, color: COLOR.ink },
  role: { font: 'regular', size: BODY, leading: 13, color: COLOR.ink },
  note: { font: 'italic', size: 10, leading: 12, color: COLOR.muted },
  aside: { font: 'regular', size: BODY, leading: BODY * LEADING, color: COLOR.muted },
} satisfies Record<string, Style>

/** A piece of text in one font, optionally a link. Runs flow and wrap together. */
export interface Run {
  text: string
  font?: FontName
  link?: string
}

export interface RenderOptions {
  /** Runs for the contact line after the location, joined with " · ". */
  contact: Run[]
}

export class ResumeOverflowError extends Error {
  constructor() {
    super('The resume no longer fits on one page. Shorten the content or tighten the layout.')
    this.name = 'ResumeOverflowError'
  }
}

/** Builds the PDF and resolves with its bytes. Rejects if it runs past one page. */
export function renderResumePdf(resume: Resume, options: RenderOptions): Promise<Buffer> {
  const { basics } = resume
  const doc = new PDFDocument({
    size: 'LETTER',
    margins: { top: MARGIN.y, bottom: MARGIN.y, left: MARGIN.x, right: MARGIN.x },
    info: { Title: `${basics.name} - Resume`, Author: basics.name },
    lang: 'en-US',
    displayTitle: true,
  })
  for (const [name, file] of Object.entries(FONT_FILES)) {
    doc.registerFont(name, fileURLToPath(new URL(`./fonts/${file}`, import.meta.url)))
  }

  const chunks: Buffer[] = []
  doc.on('data', (chunk: Buffer) => chunks.push(chunk))
  const finished = new Promise<Buffer>((resolve) =>
    doc.on('end', () => resolve(Buffer.concat(chunks))),
  )

  // pdfkit starts a new page when text runs past the bottom margin.
  let overflowed = false
  doc.on('pageAdded', () => (overflowed = true))

  let y = MARGIN.y

  /** pdfkit's lineGap is added to the font's natural line height; this makes it `leading`. */
  function setStyle(style: Style): number {
    doc.font(style.font).fontSize(style.size).fillColor(style.color)
    return style.leading - doc.currentLineHeight()
  }

  /** Draws runs as one wrapping paragraph whose first line's top is at `top`. Returns the bottom. */
  function paragraph(
    runs: Run[],
    style: Style,
    x: number,
    top: number,
    width: number,
    align: 'left' | 'right' = 'left',
  ): number {
    const lineGap = setStyle(style)
    runs.forEach((run, i) => {
      doc.font(run.font ?? style.font)
      const runOptions = {
        continued: i < runs.length - 1,
        link: run.link ?? null,
        features: NO_LIGATURES,
      }
      if (i === 0) doc.text(run.text, x, top, { width, lineGap, align, ...runOptions })
      else doc.text(run.text, runOptions)
    })
    return doc.y
  }

  /** Left text and right-aligned text, sharing the first line's baseline. */
  function row(left: Run[], leftStyle: Style, right: Run[], rightStyle: Style, leftShare: number) {
    const leftWidth = CONTENT_WIDTH * leftShare
    const baseline = y + ASCENT[leftStyle.font] * leftStyle.size
    const rightTop = baseline - ASCENT[rightStyle.font] * rightStyle.size
    const bottom = paragraph(left, leftStyle, MARGIN.x, y, leftWidth)
    paragraph(right, rightStyle, MARGIN.x + leftWidth, rightTop, CONTENT_WIDTH - leftWidth, 'right')
    y = bottom
  }

  function section(title: string) {
    y += SECTION_GAP
    y = paragraph([{ text: title.toUpperCase() }], STYLE.heading, MARGIN.x, y, CONTENT_WIDTH)
    y += 1.5
    doc
      .moveTo(MARGIN.x, y)
      .lineTo(MARGIN.x + CONTENT_WIDTH, y)
      .lineWidth(0.6)
      .strokeColor(COLOR.accent)
      .stroke()
    y += SECTION_GAP * 0.7
  }

  function bullets(highlights: string[]) {
    for (const highlight of highlights) {
      const { lead, text } = parseHighlight(highlight)
      const runs: Run[] = lead ? [{ text: `${lead} `, font: 'bold' }, { text }] : [{ text }]
      y += BULLET_GAP
      paragraph([{ text: '•' }], STYLE.bullet, MARGIN.x, y, BULLET_INDENT)
      y = paragraph(runs, STYLE.bullet, MARGIN.x + BULLET_INDENT, y, CONTENT_WIDTH - BULLET_INDENT)
    }
  }

  // Header
  row([{ text: basics.name }], STYLE.name, [{ text: basics.label }], STYLE.tagline, 0.36)
  y += 3
  const contact = [{ text: formatLocation(basics.location) }, ...options.contact].flatMap(
    (run, i) => (i === 0 ? [run] : [{ text: ' · ' }, run]),
  )
  y = paragraph(contact, STYLE.contact, MARGIN.x, y, CONTENT_WIDTH)

  section('Summary')
  y = paragraph([{ text: basics.summary }], STYLE.body, MARGIN.x, y, CONTENT_WIDTH)

  section('Experience')
  for (const company of groupWorkByCompany(resume.work)) {
    row(
      [{ text: company.name }],
      STYLE.company,
      [{ text: company.location ?? '' }],
      STYLE.aside,
      0.72,
    )
    if (company.description) {
      y = paragraph([{ text: company.description }], STYLE.note, MARGIN.x, y, CONTENT_WIDTH)
    }
    y += 3
    for (const position of company.positions) {
      row(
        [{ text: position.title, font: 'bold' }],
        STYLE.role,
        [{ text: position.dates }],
        STYLE.aside,
        0.72,
      )
    }
    y += 4
    bullets(company.highlights)
  }

  if (resume.projects?.length) {
    section('Projects')
    for (const project of resume.projects) {
      const title: Run[] = [{ text: project.name, font: 'bold' }]
      if (project.url) {
        title.push({ text: ' · ' }, { text: formatUrl(project.url), link: project.url })
      }
      y = paragraph(title, STYLE.role, MARGIN.x, y, CONTENT_WIDTH)
      if (project.keywords?.length) {
        const keywords = [{ text: project.keywords.join(', ') }]
        y = paragraph(keywords, STYLE.note, MARGIN.x, y, CONTENT_WIDTH)
      }
      y += 2
      bullets(project.highlights ?? [])
    }
  }

  section('Skills')
  for (const skill of resume.skills) {
    const runs: Run[] = [
      { text: `${skill.name}: `, font: 'bold' },
      { text: skill.keywords.join(', ') },
    ]
    y = paragraph(runs, STYLE.body, MARGIN.x, y, CONTENT_WIDTH)
  }

  section('Education')
  for (const school of resume.education) {
    const detail = [school.studyType, school.area].filter(Boolean).join(', ')
    const left: Run[] = [{ text: school.institution, font: 'bold' }, { text: ` · ${detail}` }]
    const year = school.endDate ? formatResumeDate(school.endDate) : ''
    row(left, STYLE.role, [{ text: year }], STYLE.aside, 0.72)
  }

  doc.end()
  if (overflowed || y > PAGE.height - MARGIN.y) return Promise.reject(new ResumeOverflowError())
  return finished
}
