import { formatLocation } from '@/features/resume/format'
import { resume } from './resume'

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
  location: string
  /** One string per paragraph. */
  bio: string[]
  /** Short label/value facts shown beside the bio. */
  glance: GlanceFact[]
  links: ProfileLink[]
}

// Name, title, location, and links come from the resume so the two never drift apart.
export const profile: Profile = {
  name: resume.basics.name,
  title: resume.basics.label,
  location: formatLocation(resume.basics.location),
  bio: [
    "I'm a front-end focused full-stack engineer who likes the hard parts of building interfaces: flows where users can't get themselves into trouble, logic that has to stay right no matter what order someone clicks in, and data-heavy screens that still need to be easy to read. I've spent nearly five years doing that in Vue, Node.js, and MySQL. I built this site in Vue 3 and TypeScript; React is next.",
    'Before software, I worked in photography and design, so I care how things look and feel.',
  ],
  glance: [
    { label: 'Focus', value: 'Complex UIs and foolproof UX' },
    { label: 'Stack', value: 'Vue · TypeScript · Node.js · Express · MySQL' },
    { label: 'Learning', value: 'React · PostgreSQL' },
    { label: 'Open to', value: 'Remote or hybrid roles' },
  ],
  links: resume.basics.profiles.map(({ network, url }) => ({ label: network, href: url })),
}
