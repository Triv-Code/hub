import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import HomeCard from '../HomeCard.vue'

describe('HomeCard', () => {
  it('renders an article named by its heading, with the default slot below it', () => {
    const wrapper = mount(HomeCard, {
      props: { title: 'Now Reading' },
      slots: { default: '<p>Body text</p>' },
    })

    const heading = wrapper.get('h2')
    expect(heading.text()).toBe('Now Reading')
    expect(wrapper.get('article').attributes('aria-labelledby')).toBe(heading.attributes('id'))
    expect(wrapper.get('.body').text()).toContain('Body text')
  })

  it('renders the aside only when one is given', () => {
    const without = mount(HomeCard, { props: { title: 'Resume' } })
    expect(without.find('.aside').exists()).toBe(false)

    const withAside = mount(HomeCard, {
      props: { title: 'Now Spinning' },
      slots: { aside: '<div class="cover"></div>' },
    })
    expect(withAside.get('.aside').find('.cover').exists()).toBe(true)
  })
})
