import { describe, expect, it } from 'vitest'
import {
  createMemoryHistory,
  createRouter,
  START_LOCATION,
  type RouteLocationNormalized,
} from 'vue-router'
import { routes, scrollBehavior } from '@/router'

// The app's real routes, so the "stays on home" rule sees the real route tree.
const router = createRouter({ history: createMemoryHistory(), routes })
// resolve() gives the same route a navigation would; its type only allows a
// null name, which none of these paths have.
const at = (path: string) => router.resolve(path) as RouteLocationNormalized

const saved = { left: 0, top: 640 }

describe('scrollBehavior', () => {
  it('starts a new page at the top', () => {
    expect(scrollBehavior(at('/resume'), at('/'), null)).toEqual({ top: 0 })
    expect(scrollBehavior(at('/'), at('/resume'), null)).toEqual({ top: 0 })
  })

  it('starts the first page load at the top', () => {
    expect(scrollBehavior(at('/resume'), START_LOCATION, null)).toEqual({ top: 0 })
  })

  it('returns to the earlier position on back and forward', () => {
    expect(scrollBehavior(at('/'), at('/resume'), saved)).toEqual(saved)
    expect(scrollBehavior(at('/resume'), at('/contact'), saved)).toEqual(saved)
  })

  it('scrolls to the element a #hash names', () => {
    expect(scrollBehavior(at('/resume#experience'), at('/'), null)).toEqual({
      el: '#experience',
    })
  })

  it('scrolls to a #hash on home even from home', () => {
    expect(scrollBehavior(at('/#projects'), at('/'), null)).toEqual({ el: '#projects' })
  })

  it('leaves the page where it is when opening or closing Contact over home', () => {
    expect(scrollBehavior(at('/contact'), at('/'), null)).toBe(false)
    expect(scrollBehavior(at('/'), at('/contact'), null)).toBe(false)
  })

  it('shows home at the top behind Contact opened from another page', () => {
    expect(scrollBehavior(at('/contact'), at('/resume'), null)).toEqual({ top: 0 })
  })
})
