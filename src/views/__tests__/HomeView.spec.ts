import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import HomeView from '../HomeView.vue'

describe('HomeView', () => {
  it('renders the name as the page heading', () => {
    const wrapper = mount(HomeView)
    expect(wrapper.get('h1').text()).toBe('Jacob Clark')
  })
})
