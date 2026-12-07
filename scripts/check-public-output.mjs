// Fails if the built site contains an email address, phone number or restricted
// term it shouldn't.
//
// Jacob's personal contact details must never be in the repo or anything served
// from it: contact goes through the form, and its inbox address is a Worker
// secret. This scans every text file in dist/ (the site and the Worker bundle)
// and every PDF's text, links and metadata (the public resume), so a slip shows
// up in CI instead of on the live site.
//
// It also fails on restricted terms: words that must never appear in public
// copy. The list itself is private too, so it never lives in the repo:
//   - CI reads it from the RESTRICTED_TERMS secret (comma-separated).
//   - Locally it comes from restricted-terms.txt (git-ignored, one per line).
// Matching ignores case and finds a term inside longer words. A failure names
// the file and the term's number in the list, never the term, so it can't leak
// into a public CI log.
//
// Usage: npm run build-only && npm run check:public

import { readdir, readFile } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import { extractLinks, extractText, getDocumentProxy, getMeta } from 'unpdf'

const DIST = 'dist'
const TEXT_FILES = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.txt',
  '.svg',
  '.map',
  '.xml',
])

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g
const PHONE = /(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g

// Addresses that are fine to ship: the form's public sender, and the reserved
// example domains used in placeholder text (e.g. "like name@example.com").
const ALLOWED_EMAIL = /^(contact@trivcode\.dev|[^@]+@example\.(com|org|net))$/i

const TERMS_FILE = 'restricted-terms.txt'

// The secret wins when it's set; otherwise the local file. Missing both is an
// error in CI (so the check can't quietly switch off) and a warning locally
// (so fresh clones and worktrees still build).
async function restrictedTerms() {
  let raw = process.env.RESTRICTED_TERMS?.split(',')
  if (!raw?.some((term) => term.trim())) {
    try {
      raw = (await readFile(TERMS_FILE, 'utf8')).split('\n')
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      raw = []
    }
  }
  const terms = raw.map((term) => term.trim().toLowerCase()).filter(Boolean)

  if (terms.length === 0) {
    if (process.env.CI) {
      console.error('No restricted terms: set the RESTRICTED_TERMS secret for CI.')
      process.exit(1)
    }
    console.warn(`Warning: no ${TERMS_FILE} found, so restricted terms aren't checked.`)
  }
  return terms
}

async function* checkedFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* checkedFiles(path)
    else if (TEXT_FILES.has(extname(entry.name)) || extname(entry.name) === '.pdf') yield path
  }
}

// Everything a reader (or a scraper) can get out of a PDF: the visible text,
// link targets such as a mailto:, and the document info (title, author, ...).
async function pdfText(path) {
  const pdf = await getDocumentProxy(new Uint8Array(await readFile(path)))
  const { text } = await extractText(pdf, { mergePages: true })
  const { links } = await extractLinks(pdf)
  const { info } = await getMeta(pdf)
  return [text, ...links.flat(), JSON.stringify(info)].join('\n')
}

const terms = await restrictedTerms()
const problems = []
try {
  for await (const path of checkedFiles(DIST)) {
    const text = extname(path) === '.pdf' ? await pdfText(path) : await readFile(path, 'utf8')
    for (const [match] of text.matchAll(EMAIL)) {
      if (!ALLOWED_EMAIL.test(match))
        problems.push(`${relative('.', path)}: email address "${match}"`)
    }
    for (const [match] of text.matchAll(PHONE)) {
      problems.push(`${relative('.', path)}: phone number "${match}"`)
    }
    const lower = text.toLowerCase()
    terms.forEach((term, index) => {
      if (lower.includes(term))
        problems.push(`${relative('.', path)}: restricted term #${index + 1}`)
    })
  }
} catch (error) {
  if (error.code === 'ENOENT') {
    console.error(`No ${DIST}/ folder. Run "npm run build-only" first.`)
    process.exit(1)
  }
  throw error
}

if (problems.length > 0) {
  console.error('Private details found in the build output:')
  for (const problem of new Set(problems)) console.error(`  ${problem}`)
  console.error(
    'Personal email addresses and phone numbers must never ship (contact goes through the form), and neither may restricted terms.',
  )
  process.exit(1)
}

console.log(
  terms.length > 0
    ? 'No personal contact details or restricted terms in the build output.'
    : 'No personal contact details in the build output.',
)
