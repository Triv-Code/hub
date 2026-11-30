import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TurnstileApi } from '../turnstile'

// loadTurnstile keeps its script promise at module level, so each test
// imports a fresh copy.
async function freshModule() {
  vi.resetModules()
  return import('../turnstile')
}

const scripts = () =>
  [...document.querySelectorAll<HTMLScriptElement>('script')].filter((script) =>
    script.src.startsWith('https://challenges.cloudflare.com/'),
  )

const fakeApi: TurnstileApi = {
  render: vi.fn<TurnstileApi['render']>(),
  reset: vi.fn<TurnstileApi['reset']>(),
  remove: vi.fn<TurnstileApi['remove']>(),
}

beforeEach(() => {
  delete window.turnstile
  document.head.innerHTML = ''
})

afterEach(() => {
  delete window.turnstile
})

describe('siteKeyFor', () => {
  it('uses the real key on the live site and its workers.dev addresses', async () => {
    const { siteKeyFor, TURNSTILE_SITE_KEY } = await freshModule()

    expect(siteKeyFor('trivcode.dev')).toBe(TURNSTILE_SITE_KEY)
    expect(siteKeyFor('hub.trivcode.workers.dev')).toBe(TURNSTILE_SITE_KEY)
    expect(siteKeyFor('7f9c014d-hub.trivcode.workers.dev')).toBe(TURNSTILE_SITE_KEY)
  })

  it('uses Cloudflare’s test key anywhere else, like local development', async () => {
    const { siteKeyFor, TURNSTILE_TEST_SITE_KEY } = await freshModule()

    for (const host of [
      'localhost',
      '127.0.0.1',
      'trivcode.dev.example.com',
      'evil-trivcode.dev',
    ]) {
      expect(siteKeyFor(host)).toBe(TURNSTILE_TEST_SITE_KEY)
    }
  })
})

describe('loadTurnstile', () => {
  it('adds Cloudflare’s script once, in explicit-render mode, and resolves with its API', async () => {
    const { loadTurnstile } = await freshModule()

    const first = loadTurnstile()
    const second = loadTurnstile()
    expect(scripts()).toHaveLength(1)
    expect(scripts()[0]!.src).toBe(
      'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
    )

    window.turnstile = fakeApi
    scripts()[0]!.dispatchEvent(new Event('load'))

    expect(await first).toBe(fakeApi)
    expect(await second).toBe(fakeApi)
  })

  it('uses the API directly when the script is already on the page', async () => {
    const { loadTurnstile } = await freshModule()
    window.turnstile = fakeApi

    expect(await loadTurnstile()).toBe(fakeApi)
    expect(scripts()).toHaveLength(0)
  })

  it('rejects when the script can’t load, then tries again on the next call', async () => {
    const { loadTurnstile } = await freshModule()

    const failed = loadTurnstile()
    scripts()[0]!.dispatchEvent(new Event('error'))
    await expect(failed).rejects.toThrow('Turnstile could not load')
    expect(scripts()).toHaveLength(0)

    void loadTurnstile()
    expect(scripts()).toHaveLength(1)
  })
})
