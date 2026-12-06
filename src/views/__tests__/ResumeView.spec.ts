import { describe, expect, it } from 'vitest'
import { mount as mountComponent } from '@vue/test-utils'
import ResumeView from '../ResumeView.vue'

// The PDF button is teleported into the site header; stubbing Teleport
// renders it in place so these tests don't need the header on the page.
const mount = (component: typeof ResumeView) =>
  mountComponent(component, { global: { stubs: { teleport: true } } })

describe('ResumeView', () => {
  it('has one h1, "Resume", hidden visually but kept for screen readers', () => {
    const wrapper = mount(ResumeView)

    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.get('h1').text()).toBe('Resume')
    expect(wrapper.get('h1').classes()).toContain('visually-hidden')
  })

  it('opens with the summary, then the other sections in order', () => {
    const wrapper = mount(ResumeView)

    expect(wrapper.findAll('h2').map((heading) => heading.text())).toEqual([
      'Summary',
      'Experience',
      'Projects',
      'Skills',
      'Education',
    ])
  })

  it('names each section by its heading', () => {
    const wrapper = mount(ResumeView)

    wrapper.findAll('section').forEach((section) => {
      expect(section.attributes('aria-labelledby')).toBe(section.get('h2').attributes('id'))
    })
  })

  it('shows the company once, with all three positions and their dates', () => {
    const wrapper = mount(ResumeView)
    const positions = wrapper.findAll('.position').map((position) => ({
      title: position.get('.position-title').text(),
      dates: position.get('.position-dates').text(),
    }))

    expect(wrapper.findAll('.company h3').map((heading) => heading.text())).toEqual([
      'Virtual Peaker',
    ])
    expect(positions).toEqual([
      { title: 'Software Engineer', dates: 'Apr 2024 – Nov 2026' },
      { title: 'Junior Software Developer', dates: 'Apr 2022 – Apr 2024' },
      { title: 'Software Developer Intern', dates: 'Jan 2022 – Apr 2022' },
    ])
  })

  it('renders each bullet with a bold lead-in and no leftover ** markers', () => {
    const wrapper = mount(ResumeView)
    const bullets = wrapper.findAll('.company .highlights li')

    expect(bullets).toHaveLength(9)
    bullets.forEach((bullet) => {
      expect(bullet.find('strong').exists()).toBe(true)
      expect(bullet.text()).not.toContain('**')
    })
  })

  it('shows the hub project, linked to the site, with its tech and two bullets', () => {
    const wrapper = mount(ResumeView)
    const project = wrapper.get('.project')
    const link = project.get('h3 a')

    expect(project.get('h3').text().replace(/\s+/g, ' ')).toBe('Hub, personal site · trivcode.dev')
    expect(link.attributes('href')).toBe('https://trivcode.dev')
    expect(project.get('.project-meta').text()).toBe(
      'Vue 3 · TypeScript · Vite · Cloudflare Workers · Vitest · GitHub Actions',
    )
    expect(project.findAll('.highlights li')).toHaveLength(2)
  })

  it('links Download PDF to the resume file, with a clear name and filename', () => {
    const wrapper = mount(ResumeView)
    const link = wrapper.get('a.pdf-link')

    expect(link.attributes('href')).toBe('/resume.pdf')
    expect(link.attributes('download')).toBe('Jacob-Clark-Resume.pdf')
    // Visible text is "Download PDF"; screen readers also hear "resume as"
    expect(link.text().replace(/\s+/g, ' ')).toBe('Download resume as PDF')
    expect(link.get('.visually-hidden').text()).toBe('resume as')
  })

  it('points printed copies to the PDF', () => {
    const wrapper = mount(ResumeView)

    expect(wrapper.get('.print-only').text()).toBe('PDF version: trivcode.dev/resume.pdf')
  })

  it('never shows an email address or phone number', () => {
    const wrapper = mount(ResumeView)

    expect(wrapper.html()).not.toMatch(/mailto:|tel:/)
    expect(wrapper.text()).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
    expect(wrapper.text()).not.toMatch(/\d{3}[-.\s]\d{3}[-.\s]\d{4}/)
  })

  it('lists skills and education', () => {
    const wrapper = mount(ResumeView)

    expect(wrapper.findAll('.facts dt').map((label) => label.text())).toEqual([
      'Front end',
      'Back end',
      'Testing & tools',
    ])
    // Collapse whitespace the way the browser does when it renders the text.
    const schools = wrapper.findAll('.school').map((school) => school.text().replace(/\s+/g, ' '))
    expect(schools).toEqual([
      'Code Louisville · Front-End Web Development 2021',
      'Jefferson CTC · A.A.S., Photography / Design 2018',
    ])
    expect(wrapper.get('.earlier').text()).toContain('Before tech')
  })
})
