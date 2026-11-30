/*
 * Builds the public resume PDF from src/content/resume.json.
 *
 * Usage: npm run build:pdf
 * Writes public/resume.pdf, which Vite copies into the site as /resume.pdf.
 * The public version has no email or phone: its contact line links to the
 * site's contact form instead.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import data from '../../src/content/resume.json' with { type: 'json' }
import type { Resume } from '../../src/features/resume/types.ts'
import { renderResumePdf, type Run } from './render.ts'

const OUTPUT = 'public/resume.pdf'

const resume: Resume = data

const profiles: Run[] = resume.basics.profiles.map((profile) => ({
  text: profile.url.replace(/^https?:\/\/(www\.)?/, ''),
  link: profile.url,
}))

const pdf = await renderResumePdf(resume, {
  contact: [{ text: 'trivcode.dev/contact', link: 'https://trivcode.dev/contact' }, ...profiles],
})

await mkdir(dirname(OUTPUT), { recursive: true })
await writeFile(OUTPUT, pdf)
console.log(`Wrote ${OUTPUT} (${Math.round(pdf.length / 1024)} KB)`)
