/*
 * Cloudflare Turnstile: proof that a person, not a bot, filled in the contact form.
 * The widget runs in "interaction-only" mode, so most visitors never see it.
 * https://developers.cloudflare.com/turnstile/
 */

/** The hub's widget ("hub contact form"). Site keys are public by design. */
export const TURNSTILE_SITE_KEY = '0x4AAAAAAGY9yG_mwG7_Ufbc'

/** Cloudflare's test key: always passes, works on any host, pairs with the test secret in .dev.vars. */
export const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA'

export const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

/**
 * The real key only works on hosts listed on the widget, so local development
 * (including `npm run preview`) uses the test key. The live site and its
 * workers.dev addresses (PR previews) use the real one.
 */
export function siteKeyFor(hostname: string): string {
  const live = hostname === 'trivcode.dev' || hostname.endsWith('.trivcode.workers.dev')
  return live ? TURNSTILE_SITE_KEY : TURNSTILE_TEST_SITE_KEY
}

/** The parts of Turnstile's browser API the form uses. */
export interface TurnstileOptions {
  sitekey: string
  theme: 'light' | 'dark'
  appearance: 'always' | 'execute' | 'interaction-only'
  action: string
  callback: (token: string) => void
  'expired-callback': () => void
  'error-callback': () => void
}

export interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileOptions): string
  reset(widgetId: string): void
  remove(widgetId: string): void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let loading: Promise<TurnstileApi> | null = null

/**
 * Adds Cloudflare's script to the page the first time it's needed (when the
 * contact form opens) and resolves with its API. Later calls reuse it. If the
 * script fails to load (offline, blocked), the next call tries again.
 */
export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)

  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = TURNSTILE_SCRIPT_URL
    script.async = true
    script.addEventListener('load', () => {
      if (window.turnstile) resolve(window.turnstile)
      else fail()
    })
    script.addEventListener('error', fail)
    document.head.append(script)

    function fail() {
      script.remove()
      loading = null
      reject(new Error('Turnstile could not load'))
    }
  })
  return loading
}
