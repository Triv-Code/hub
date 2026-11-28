export interface ProfileLink {
  label: string
  href: string
}

export interface GlanceFact {
  label: string
  value: string
}

export interface Profile {
  name: string
  title: string
  /** One string per paragraph. */
  bio: string[]
  /** Short label/value facts shown beside the bio. */
  glance: GlanceFact[]
  links: ProfileLink[]
}

export const profile: Profile = {
  name: 'Jacob Clark',
  title: 'Software Engineer',
  bio: [
    "I'm a front-end focused full-stack engineer who likes the hard parts of building interfaces: flows where users can get themselves into trouble, logic that has to stay right no matter what order someone clicks in, and data-heavy screens that still need to be easy to read. I've spent nearly five years doing that in Vue, Node.js, and MySQL, and I'm now adding Vue 3, TypeScript, and React.",
    'Before software, I worked in photography and design, so I care how things look and feel.',
  ],
  glance: [
    { label: 'Focus', value: 'Front-end focused full-stack' },
    { label: 'Stack', value: 'Vue · JavaScript · Node.js · MySQL' },
    { label: 'Learning', value: 'Vue 3 · TypeScript · React' },
    { label: 'Open to', value: 'Remote or hybrid roles' },
  ],
  links: [
    { label: 'GitHub', href: 'https://github.com/Triv-Code' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jacobclarkdev' },
  ],
}
