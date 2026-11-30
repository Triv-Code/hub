// @vitest-environment node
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

describe('renderResumePdf', () => {
  it('fits the committed resume on exactly one page', async () => {
    const pdf = await renderResumePdf(resume, { contact })

    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
    expect(pageCount(pdf)).toBe(1)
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
