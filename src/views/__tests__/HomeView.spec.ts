import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import HomeView from '../HomeView.vue'

describe('HomeView', () => {
  it('renders the main landmark', () => {
    const wrapper = mount(HomeView)
    expect(wrapper.find('main').exists()).toBe(true)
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

  it('shows resume highlights, with the full resume marked as coming soon', () => {
    const wrapper = mount(HomeView)
    const resume = wrapper.findAll('article')[1]!

    expect(resume.findAll('li')).toHaveLength(3)
    expect(resume.get('.coming-soon').text()).toBe('View full resume → (coming soon)')
    expect(resume.find('a').exists()).toBe(false)
  })

  it('shows the current book and album', () => {
    const wrapper = mount(HomeView)
    const [, , reading, spinning] = wrapper.findAll('article')

    expect(reading!.get('cite').text()).toBe("Giovanni's Room")
    expect(reading!.text()).toContain('James Baldwin')
    expect(spinning!.get('cite').text()).toBe('Get Behind Me Satan')
    expect(spinning!.text()).toContain('The White Stripes')
  })
})
