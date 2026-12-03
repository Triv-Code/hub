/*
 * Decides what a build:pdf run reads and writes, before anything is drawn.
 *
 * Two kinds of build:
 * - Public (default): src/content/resume.json → public/resume.pdf, with a
 *   link to the contact form instead of an email or phone.
 * - Private (--private): any resume JSON (default resume.json; --input for a
 *   copy tailored to one job) plus the email and phone from the git-ignored
 *   resume.private.json, written outside the repo so it can never be
 *   committed or deployed.
 */
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import { formatUrl } from '../../src/features/resume/format.ts'
import type { Resume } from '../../src/features/resume/types.ts'
import type { Run } from './render.ts'

export const RESUME_JSON = 'src/content/resume.json'
export const PUBLIC_OUTPUT = 'public/resume.pdf'
export const PRIVATE_FILE = 'resume.private.json'
const CONTACT_FORM = 'https://trivcode.dev/contact'

/** A clear, user-facing failure: build.ts prints the message without a stack trace. */
export class BuildError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BuildError'
  }
}

export interface BuildArgs {
  private: boolean
  input?: string
  output?: string
}

export function parseBuildArgs(args: string[]): BuildArgs {
  let values
  try {
    ;({ values } = parseArgs({
      args,
      options: {
        private: { type: 'boolean', default: false },
        input: { type: 'string' },
        output: { type: 'string' },
      },
    }))
  } catch (error) {
    throw new BuildError(error instanceof Error ? error.message : String(error))
  }

  if (!values.private && (values.input || values.output)) {
    throw new BuildError(
      '--input and --output only work with --private. The public PDF is always built from resume.json.',
    )
  }
  return { private: values.private, input: values.input, output: values.output }
}

/** The contents of resume.private.json. */
export interface PrivateDetails {
  email: string
  phone: string
  /** Where the standard application PDF goes. Must be outside the repo. */
  output: string
}

export function checkPrivateDetails(value: unknown): PrivateDetails {
  const details = value as Partial<Record<keyof PrivateDetails, unknown>> | null
  for (const key of ['email', 'phone', 'output'] as const) {
    if (typeof details?.[key] !== 'string' || details[key] === '') {
      throw new BuildError(`${PRIVATE_FILE} needs a non-empty "${key}".`)
    }
  }
  return details as PrivateDetails
}

/**
 * Catches a malformed tailored copy (say, a chat dropped a section) with a
 * clear message, instead of a confusing error halfway through drawing.
 * Only checks what the layout needs; type-check covers resume.json itself.
 */
export function checkResumeShape(value: unknown, source: string): Resume {
  const resume = value as Partial<Resume> | null
  const problems = [
    typeof resume?.basics?.name !== 'string' && 'basics.name',
    typeof resume?.basics?.label !== 'string' && 'basics.label',
    typeof resume?.basics?.summary !== 'string' && 'basics.summary',
    !Array.isArray(resume?.basics?.profiles) && 'basics.profiles',
    !Array.isArray(resume?.work) && 'work',
    resume?.projects !== undefined && !Array.isArray(resume.projects) && 'projects',
    !Array.isArray(resume?.skills) && 'skills',
    !Array.isArray(resume?.education) && 'education',
  ].filter(Boolean)

  if (problems.length > 0) {
    throw new BuildError(`${source} is missing or has the wrong type for: ${problems.join(', ')}`)
  }
  return resume as Resume
}

/**
 * Where a private PDF goes: --output if given, else next to a tailored
 * --input (acme.json → acme.pdf), else the private file's default.
 * Refuses any path inside the repo, where it could be committed or served.
 */
export function privateOutputPath(
  args: BuildArgs,
  defaultOutput: string,
  repoRoot: string,
): string {
  const chosen =
    args.output ?? (args.input ? args.input.replace(/(\.json)?$/i, '.pdf') : defaultOutput)
  const output = resolve(repoRoot, chosen)

  const fromRepo = relative(repoRoot, output)
  const insideRepo = fromRepo === '' || (!fromRepo.startsWith('..') && !isAbsolute(fromRepo))
  if (insideRepo) {
    throw new BuildError(
      `Refusing to write a PDF with contact details inside the repo (${fromRepo}). Choose a path outside it, such as ../job-search/.`,
    )
  }
  return output
}

/**
 * The contact line after the location, then the profiles.
 * Private: email, phone, then the site (basics.url). Public: the contact
 * form link, which already carries the site's address.
 */
export function contactRuns(resume: Resume, details?: PrivateDetails): Run[] {
  const link = (url: string): Run => ({ text: formatUrl(url), link: url })
  const site = resume.basics.url ? [link(resume.basics.url)] : []

  const direct: Run[] = details
    ? [{ text: details.email, link: `mailto:${details.email}` }, { text: details.phone }, ...site]
    : [link(CONTACT_FORM)]

  return [...direct, ...resume.basics.profiles.map((profile) => link(profile.url))]
}

/** The repo root, from this file's location (scripts/resume-pdf/). */
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
