import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import CoverImage from '../CoverImage.vue'

describe('CoverImage', () => {
  it('shows an empty frame when there is no cover', () => {
    const wrapper = mount(CoverImage, { props: { shape: 'book' } })

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.get('.frame').attributes('aria-hidden')).toBe('true')
  })

  it('shows the cover as a decorative image (the title is already next to it)', () => {
    const wrapper = mount(CoverImage, { props: { shape: 'album', src: '/covers/a.jpg' } })
    const img = wrapper.get('img')

    expect(img.attributes('src')).toBe('/covers/a.jpg')
    expect(img.attributes('alt')).toBe('')
    expect(img.classes()).toContain('album')
  })

  it('falls back to the frame when the image fails to load', async () => {
    const wrapper = mount(CoverImage, { props: { shape: 'book', src: '/missing.jpg' } })

    await wrapper.get('img').trigger('error')

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('.frame').exists()).toBe(true)
  })

  it('tries again when given a new cover after a failure', async () => {
    const wrapper = mount(CoverImage, { props: { shape: 'book', src: '/missing.jpg' } })
    await wrapper.get('img').trigger('error')

    await wrapper.setProps({ src: '/covers/b.jpg' })

    expect(wrapper.get('img').attributes('src')).toBe('/covers/b.jpg')
  })
})
