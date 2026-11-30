import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import SiteHeader from '../SiteHeader.vue'

// A tiny router with the home route and one other page, so the header can
// be checked both where the name is the page heading and where it isn't.
async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div />' } },
      { path: '/other', name: 'other', component: { template: '<div />' } },
      { path: '/contact', name: 'contact', component: { template: '<div />' } },
      {
        path: '/document',
        name: 'document',
        component: { template: '<div />' },
        meta: { showLocation: true },
      },
    ],
  })
  await router.push(path)
  await router.isReady()
  return mount(SiteHeader, { global: { plugins: [router] } })
}

describe('SiteHeader', () => {
  describe('on the home page', () => {
    it('shows the name as the only h1, with the title below it', async () => {
      const wrapper = await mountAt('/')

      expect(wrapper.findAll('h1')).toHaveLength(1)
      expect(wrapper.get('h1').text()).toBe('Jacob Clark')
      expect(wrapper.get('.title').text()).toBe('Software Engineer · Front-end focused full-stack')
    })
  })

  describe('on other pages', () => {
    it('shows the name as a link home instead of a heading', async () => {
      const wrapper = await mountAt('/other')

      expect(wrapper.find('h1').exists()).toBe(false)
      const home = wrapper.get('a.name')
      expect(home.text()).toBe('Jacob Clark')
      expect(home.attributes('href')).toBe('/')
    })
  })

  describe('profile links', () => {
    it('carries a short URL for print, without the scheme or www', async () => {
      const wrapper = await mountAt('/')
      const urls = wrapper.findAll('.link-url').map((url) => url.text())

      expect(urls).toEqual(['github.com/Triv-Code', 'linkedin.com/in/jacobclarkdev'])
    })

    it('shows each profile link and Contact as an icon', async () => {
      const wrapper = await mountAt('/')
      const links = wrapper.get('nav[aria-label="Profile links"]').findAll('a')

      expect(links).toHaveLength(3)
      links.forEach((link) => {
        expect(link.find('svg[aria-hidden="true"]').exists()).toBe(true)
        expect(link.classes()).toContain('has-tooltip')
      })
    })

    it('names each icon link with text, shown as a label on hover and focus', async () => {
      const wrapper = await mountAt('/')
      const labels = wrapper
        .get('nav[aria-label="Profile links"]')
        .findAll('.link-label')
        .map((label) => ({ text: label.text(), tooltip: label.classes('tooltip') }))

      expect(labels).toEqual([
        { text: 'GitHub', tooltip: true },
        { text: 'LinkedIn', tooltip: true },
        { text: 'Contact', tooltip: true },
      ])
    })

    it('links to the real GitHub and LinkedIn profiles in the same tab', async () => {
      const wrapper = await mountAt('/')
      const nav = wrapper.get('nav[aria-label="Profile links"]')
      const links = nav.findAll('a[href^="https://"]').map((link) => ({
        label: link.get('.link-label').text(),
        href: link.attributes('href'),
        target: link.attributes('target'),
      }))

      expect(links).toEqual([
        { label: 'GitHub', href: 'https://github.com/Triv-Code', target: undefined },
        { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jacobclarkdev', target: undefined },
      ])
    })

    it('links Contact to the contact form', async () => {
      const wrapper = await mountAt('/')
      const contact = wrapper.get('.contact a')

      expect(contact.get('.link-label').text()).toBe('Contact')
      expect(contact.attributes('href')).toBe('/contact')
    })
  })

  it('includes the theme menu and no location by default', async () => {
    const wrapper = await mountAt('/')

    expect(wrapper.find('button[aria-label^="Theme:"]').exists()).toBe(true)
    expect(wrapper.find('.location').exists()).toBe(false)
  })

  describe('on document-style pages (the resume)', () => {
    it('shows the location, like a printed resume, and keeps the theme menu', async () => {
      const wrapper = await mountAt('/document')

      expect(wrapper.find('button[aria-label^="Theme:"]').exists()).toBe(true)
      expect(wrapper.get('.location').text()).toBe('Louisville, KY')
      expect(wrapper.find('nav[aria-label="Profile links"]').exists()).toBe(true)
    })
  })
})
