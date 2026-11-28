import type { Resume } from '@/features/resume/types'
import data from './resume.json'

// Assigning to the Resume type makes `type-check` fail if resume.json is
// missing a required field or has the wrong type for one.
export const resume: Resume = data
