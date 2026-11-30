import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AppIcon from '../AppIcon.vue'
import { icons, type IconName } from '../icons'

describe('AppIcon', () => {
  it('is decorative: hidden from screen readers and never focusable', () => {
    const svg = mount(AppIcon, { props: { name: 'mail' } }).get('svg')

    expect(svg.attributes('aria-hidden')).toBe('true')
    expect(svg.attributes('focusable')).toBe('false')
  })

  it('draws in the current text color, so it follows the theme', () => {
    const svg = mount(AppIcon, { props: { name: 'sun' } }).get('svg')

    expect(svg.attributes('stroke')).toBe('currentColor')
    expect(svg.attributes('fill')).toBe('none')
  })

  it.each(Object.keys(icons) as IconName[])(
    'renders every element of the %s icon as SVG',
    (name) => {
      const svg = mount(AppIcon, { props: { name } }).get('svg')
      const drawn = [...svg.element.children]

      expect(drawn.map((element) => element.tagName)).toEqual(icons[name].map(([tag]) => tag))
      // Created in the SVG namespace, not as unknown HTML elements
      drawn.forEach((element) => expect(element.namespaceURI).toBe('http://www.w3.org/2000/svg'))
    },
  )
})
