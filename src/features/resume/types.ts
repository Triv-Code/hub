/*
 * The parts of the JSON Resume schema (https://jsonresume.org/schema) this
 * site uses. Dates are ISO strings as the schema expects: "2024-04" or "2018".
 */

export interface ResumeProfile {
  network: string
  username?: string
  url: string
}

export interface ResumeLocation {
  city?: string
  region?: string
  countryCode?: string
}

export interface ResumeBasics {
  name: string
  label: string
  /** Always empty in this repo; contact goes through the form and LinkedIn. */
  email: string
  /** Always empty in this repo. */
  phone: string
  url?: string
  summary: string
  location?: ResumeLocation
  profiles: ResumeProfile[]
}

export interface ResumeWork {
  /** Company name. Several positions at one company share the same name. */
  name: string
  position: string
  location?: string
  description?: string
  url?: string
  startDate: string
  endDate?: string
  /** Bullet points. A leading **bold phrase** is rendered as the bullet's lead-in. */
  highlights?: string[]
}

export interface ResumeSkill {
  name: string
  keywords: string[]
}

export interface ResumeProject {
  name: string
  /** Shown as a link next to the name. */
  url?: string
  /** The project's tech, listed under its name. */
  keywords?: string[]
  /** Bullet points, like work highlights (a leading **bold phrase** works here too). */
  highlights?: string[]
}

export interface ResumeEducation {
  institution: string
  area: string
  studyType?: string
  startDate?: string
  endDate?: string
}

export interface Resume {
  basics: ResumeBasics
  work: ResumeWork[]
  /** Optional so a tailored copy can drop it. */
  projects?: ResumeProject[]
  skills: ResumeSkill[]
  education: ResumeEducation[]
  /** Not part of the JSON Resume schema: a one-line note about work before tech. Shown on /resume only, not in the PDF. */
  earlierCareer?: string
}
