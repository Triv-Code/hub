// @vitest-environment node
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import data from '../../../src/content/resume.json' with { type: 'json' }
import type { Resume } from '../../../src/features/resume/types.ts'
import { renderResumePdf, ResumeOverflowError } from '../render.ts'

const resume: Resume = data
const contact = [{ text: 'trivcode.dev/contact', link: 'https://trivcode.dev/contact' }]

/** pdfkit writes one "/Type /Page" object per page (the page tree is "/Type /Pages"). */
function pageCount(pdf: Buffer): number {
  return pdf.toString('latin1').match(/\/Type \/Page\b/g)?.length ?? 0
}

/** The link targets in the PDF, from its link annotations. */
function links(pdf: Buffer): string[] {
  return [...pdf.toString('latin1').matchAll(/\/URI \(([^)]*)\)/g)].map((match) => match[1]!)
}

/**
 * The text each embedded glyph stands for, from the fonts' ToUnicode maps.
 * pdfkit compresses every stream, so each one is inflated before reading.
 * A ligature glyph shows up as one glyph mapped to two or more characters.
 */
function glyphTexts(pdf: Buffer): string[] {
  const raw = pdf.toString('latin1')
  const texts: string[] = []
  for (const match of raw.matchAll(/stream\r?\n/g)) {
    const start = match.index + match[0].length
    const end = raw.indexOf('endstream', start)
    let body: string
    try {
      body = inflateSync(pdf.subarray(start, end)).toString('latin1')
    } catch {
      continue // not a deflated stream (e.g. an embedded font program)
    }
    if (!body.includes('beginbfrange') && !body.includes('beginbfchar')) continue
    // Each entry maps glyph codes to UTF-16BE hex, e.g. <0000> <0002> [<0066> <0066 0069>].
    for (const hex of body.matchAll(/<([0-9a-fA-F ]{4,})>/g)) {
      const units = hex[1]!
        .replace(/ /g, '')
        .match(/.{4}/g)!
        .map((unit) => parseInt(unit, 16))
      texts.push(String.fromCharCode(...units))
    }
  }
  return texts
}

describe('renderResumePdf', () => {
  it('fits the committed resume on exactly one page', async () => {
    const pdf = await renderResumePdf(resume, { contact })

    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
    expect(pageCount(pdf)).toBe(1)
  })

  it('still fits when a long email wraps the contact line onto a second line', async () => {
    const privateContact = [
      { text: 'a-rather-long-application-address@example.com' },
      { text: '555-555-0100' },
      { text: 'trivcode.dev', link: 'https://trivcode.dev' },
      { text: 'github.com/Triv-Code' },
      { text: 'linkedin.com/in/jacobclarkdev' },
    ]
    const pdf = await renderResumePdf(resume, { contact: privateContact })

    expect(pageCount(pdf)).toBe(1)
  })

  it("links the project to its site, after the contact line's links", async () => {
    const pdf = await renderResumePdf(resume, { contact })

    expect(links(pdf)).toEqual(['https://trivcode.dev/contact', 'https://trivcode.dev'])
  })

  it('draws a resume without projects', async () => {
    const { projects: _projects, ...withoutProjects } = resume
    const pdf = await renderResumePdf(withoutProjects, { contact })

    expect(pageCount(pdf)).toBe(1)
    expect(links(pdf)).toEqual(['https://trivcode.dev/contact'])
  })

  it('draws "fi", "fl" and "ff" as separate letters, so copied text stays intact', async () => {
    const pdf = await renderResumePdf(resume, { contact })
    const texts = glyphTexts(pdf)

    expect(texts.length).toBeGreaterThan(0)
    expect(texts.filter((text) => /^(fi|fl|ff|ffi|ffl)$/.test(text))).toEqual([])
  })

  it('fails instead of spilling onto a second page', async () => {
    const [first] = resume.work
    const tooLong: Resume = {
      ...resume,
      work: [
        {
          ...first!,
          highlights: Array(40).fill(
            'A bullet long enough to wrap onto a second line of the page, more or less.',
          ),
        },
      ],
    }

    await expect(renderResumePdf(tooLong, { contact })).rejects.toBeInstanceOf(ResumeOverflowError)
  })
})
