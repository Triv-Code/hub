import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { routes } from '@/router'

// The app's real routes, so these tests catch a catch-all that swallows known pages
async function mountAt(path: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(RouterView, { global: { plugins: [router] } })
  await flushPromises() // lazy-loaded views
  return { wrapper, router }
}

describe('not-found page', () => {
  it.each(['/asdf', '/resume/extra', '/contact/nope/deeper'])(
    'shows for an unknown path: %s',
    async (path) => {
      const { wrapper, router } = await mountAt(path)

      expect(router.currentRoute.value.name).toBe('not-found')
      expect(router.currentRoute.value.meta.title).toBe('Page not found')
      expect(wrapper.findAll('h1')).toHaveLength(1)
      expect(wrapper.get('h1').text()).toBe('Page not found')
    },
  )

  it('links back to the home page', async () => {
    const { wrapper } = await mountAt('/asdf')
    const home = wrapper.get('a.home-link')

    expect(home.text()).toBe('Go to the home page')
    expect(home.attributes('href')).toBe('/')
  })

  it.each([
    ['/', 'home'],
    ['/resume', 'resume'],
    ['/contact', 'contact'],
  ])('leaves known routes alone: %s', (path, name) => {
    const router = createRouter({ history: createMemoryHistory(), routes })

    expect(router.resolve(path).name).toBe(name)
  })
})
