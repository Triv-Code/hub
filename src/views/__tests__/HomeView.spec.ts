import { describe, it, expect } from 'vitest'
import { mount as mountComponent, RouterLinkStub } from '@vue/test-utils'
import HomeView from '../HomeView.vue'

// Stand-ins for the router: the Resume card's link, and the outlet the
// contact modal renders into.
const mount = (component: typeof HomeView) =>
  mountComponent(component, {
    global: { stubs: { RouterLink: RouterLinkStub, RouterView: true } },
  })

describe('HomeView', () => {
  it('renders the main landmark', () => {
    const wrapper = mount(HomeView)
    expect(wrapper.find('main').exists()).toBe(true)
  })

  it('shows the bio above the cards, one paragraph per entry', () => {
    const wrapper = mount(HomeView)
    const bio = wrapper.get('section[aria-label="About me"]')
    const paragraphs = bio.findAll('p')

    expect(paragraphs).toHaveLength(2)
    expect(paragraphs[0]!.text()).toMatch(/^I'm a front-end focused full-stack engineer/)
    expect(paragraphs[1]!.text()).toBe(
      'Before software, I worked in photography and design, so I care how things look and feel.',
    )
  })

  it('shows the at-a-glance facts as label/value pairs', () => {
    const wrapper = mount(HomeView)
    const facts = wrapper
      .get('dl')
      .findAll('.fact')
      .map((fact) => ({
        label: fact.get('dt').text(),
        value: fact.get('dd').text(),
      }))

    expect(facts.map((fact) => fact.label)).toEqual(['Focus', 'Stack', 'Learning', 'Open to'])
    expect(facts[2]!.value).toBe('Vue 3 · TypeScript · React')
  })

  it('shows the four cards in order, each an article named by its h2', () => {
    const wrapper = mount(HomeView)
    const cards = wrapper.findAll('article')

    expect(cards.map((card) => card.get('h2').text())).toEqual([
      'Portfolio',
      'Resume',
      'Now Reading',
      'Now Spinning',
    ])
    cards.forEach((card) => {
      expect(card.attributes('aria-labelledby')).toBe(card.get('h2').attributes('id'))
    })
  })

  it('lists projects in order, each with its status', () => {
    const wrapper = mount(HomeView)
    const portfolio = wrapper.findAll('article')[0]!
    const projects = portfolio.findAll('li').map((item) => ({
      name: item.get('h3').text(),
      status: item.get('.status').text(),
    }))

    expect(projects).toEqual([
      { name: 'D&D Character Creator', status: 'In progress' },
      { name: 'Collection Tracker', status: 'Planned' },
    ])
  })

  it('shows resume highlights and links to the full resume', () => {
    const wrapper = mount(HomeView)
    const resume = wrapper.findAll('article')[1]!
    const link = resume.getComponent(RouterLinkStub)

    expect(resume.findAll('li')).toHaveLength(3)
    expect(link.text()).toBe('View full resume →')
    expect(link.props('to')).toBe('/resume')
  })

  it('shows the current book and album', () => {
    const wrapper = mount(HomeView)
    const [, , reading, spinning] = wrapper.findAll('article')

    expect(reading!.get('cite').text()).toBe('The Thrice-Bound Fool')
    expect(reading!.text()).toContain('Christopher Buehlman')
    expect(reading!.get('img').attributes('src')).toBe(
      'https://covers.openlibrary.org/b/isbn/9781250621214-L.jpg?default=false',
    )
    expect(spinning!.get('cite').text()).toBe('Mingus Mingus Mingus Mingus Mingus')
    expect(spinning!.text()).toContain('Charles Mingus')
    expect(spinning!.get('img').attributes('src')).toBe(
      'https://coverartarchive.org/release/70d13ec1-e731-3775-b70f-c1a2fb416828/front-500',
    )
  })
})
