/*
 * Builds a resume PDF.
 *
 *   npm run build:pdf
 *     Public version: resume.json → public/resume.pdf (served as /resume.pdf).
 *     No email or phone; the contact line links to the contact form.
 *
 *   npm run build:pdf -- --private [--input tailored.json] [--output file.pdf]
 *     Application version with the email and phone from resume.private.json
 *     (git-ignored; copy resume.private.example.json to start). Always
 *     written outside the repo. See plan.ts for how paths are chosen.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import {
  BuildError,
  checkPrivateDetails,
  checkResumeShape,
  contactRuns,
  parseBuildArgs,
  privateOutputPath,
  PRIVATE_FILE,
  PUBLIC_OUTPUT,
  REPO_ROOT,
  RESUME_JSON,
} from './plan.ts'
import { renderResumePdf, ResumeOverflowError } from './render.ts'

async function readJson(path: string, missingHint: string): Promise<unknown> {
  let text
  try {
    text = await readFile(path, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new BuildError(missingHint)
    throw error
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new BuildError(`${path} isn't valid JSON: ${(error as Error).message}`)
  }
}

async function build() {
  const args = parseBuildArgs(process.argv.slice(2))
  const inputPath = resolve(REPO_ROOT, args.input ?? RESUME_JSON)
  const resume = checkResumeShape(
    await readJson(inputPath, `Can't find the resume JSON at ${inputPath}.`),
    inputPath,
  )

  let output = resolve(REPO_ROOT, PUBLIC_OUTPUT)
  let details
  if (args.private) {
    details = checkPrivateDetails(
      await readJson(
        resolve(REPO_ROOT, PRIVATE_FILE),
        `No ${PRIVATE_FILE}. Copy resume.private.example.json to ${PRIVATE_FILE} and fill it in.`,
      ),
    )
    output = privateOutputPath(args, details.output, REPO_ROOT)
  }

  const pdf = await renderResumePdf(resume, { contact: contactRuns(resume, details) })
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, pdf)
  console.log(`Wrote ${output} (${Math.round(pdf.length / 1024)} KB)`)
}

try {
  await build()
} catch (error) {
  // Expected problems (bad arguments, missing files, too long for one page)
  // print just their message; anything else keeps its stack trace.
  if (error instanceof BuildError || error instanceof ResumeOverflowError) {
    console.error(error.message)
    process.exit(1)
  }
  throw error
}
