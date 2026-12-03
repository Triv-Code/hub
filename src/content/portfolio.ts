export type ProjectStatus = 'planned' | 'in-progress' | 'shipped'

export interface Project {
  name: string
  description: string
  status: ProjectStatus
  href?: string
}

export const projects: Project[] = [
  {
    name: 'D&D Character Creator',
    description:
      'A character builder for tabletop RPGs: a React front end on an Express API and PostgreSQL.',
    status: 'in-progress',
  },
  {
    name: 'Collection Tracker',
    description:
      'A vinyl and book collection tracker with search, filterable tables, and a reading-goal dashboard, in React + TypeScript.',
    status: 'planned',
  },
]
