# hub

My personal site: one place for my projects, resume, and links.

**Status:** in progress, built step by step in the open.

## Stack

Vite · Vue 3 (Composition API, `<script setup>`) · TypeScript (strict) · Vue Router · Vitest

This is also my first project in Vue 3 and TypeScript, coming from several years of Vue 2.

## How it's built

I'm building this with [Claude Code](https://claude.com/claude-code) as a pair programmer. Every change is planned first, and I review each diff before it's committed. Commits that Claude helped write carry a `Co-Authored-By: Claude` trailer.

## Running it locally

Requires Node 22.18+ or 24.12+.

```sh
npm install
cp .dev.vars.example .dev.vars  # local test secrets for the contact form (once)
npm run dev        # dev server (the Worker runs too, so /api/* works)
npm run test:unit  # run tests (Vitest)
npm run lint       # oxlint + ESLint
npm run build      # type-check and build for production (includes the resume PDF)
npm run build:pdf  # just the resume PDF; run once so /resume.pdf works in dev
npm run preview    # build, then serve the production build locally
```

## Hosting

The site runs on [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/) as static assets, configured in `wrangler.jsonc`. Any path that isn't a file serves `index.html`, so Vue Router handles `/resume` and `/contact` even on a refresh. Requests to `/api/*` go to the Worker in `worker/` instead. The [Cloudflare Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/) runs the same setup in Cloudflare's runtime during `npm run dev` and `npm run preview`. Cloudflare builds and deploys `main` automatically, and pull requests get preview URLs.

## Contact form

The form posts to `/api/contact`, handled by the Worker in `worker/contact.ts`. It checks the honeypot, validates the fields with the same rules as the form (`src/features/contact/validateContact.ts`), verifies a [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) token, and sends the message through [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/) with Reply-To set to the visitor.

The inbox address is never in the repo or the site: it's the `CONTACT_DESTINATION` secret, set with `TURNSTILE_SECRET_KEY` in the Cloudflare dashboard (hub Worker > Settings > Variables and Secrets). Locally, `.dev.vars` supplies test values, Turnstile uses Cloudflare's always-pass test key, and emails are logged instead of sent.

## Resume PDF

`/resume.pdf` is generated from the same `src/content/resume.json` as the `/resume` page, by `scripts/resume-pdf/` using [pdfkit](https://pdfkit.org/). Every build regenerates it, so it can't fall out of date, and it isn't committed. It has no email or phone: the contact line links to the contact form, and `check:public` reads the PDF's text, links, and metadata to make sure it stays that way.

The same script can also build the version I send with applications, with contact details from a git-ignored file. That version can never be written inside the repo.
