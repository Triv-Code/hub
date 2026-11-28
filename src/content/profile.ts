export interface ProfileLink {
  label: string
  href: string
}

export interface Profile {
  name: string
  title: string
  links: ProfileLink[]
}

export const profile: Profile = {
  name: 'Jacob Clark',
  title: 'Software Engineer',
  links: [
    { label: 'GitHub', href: 'https://github.com/Triv-Code' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jacobclarkdev' },
  ],
}
