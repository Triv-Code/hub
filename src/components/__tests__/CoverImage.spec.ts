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

  it('loads lazily and holds a book-shaped space until the cover arrives', () => {
    const wrapper = mount(CoverImage, { props: { shape: 'book', src: '/covers/a.jpg' } })
    const img = wrapper.get('img')

    expect(img.attributes('loading')).toBe('lazy')
    expect(img.attributes('decoding')).toBe('async')
    expect([img.attributes('width'), img.attributes('height')]).toEqual(['2', '3'])
  })

  it('holds a square space for an album', () => {
    const wrapper = mount(CoverImage, { props: { shape: 'album', src: '/covers/a.jpg' } })
    const img = wrapper.get('img')

    expect([img.attributes('width'), img.attributes('height')]).toEqual(['1', '1'])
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
