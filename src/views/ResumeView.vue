<script setup lang="ts">
import { resume } from '@/content/resume'
import {
  formatResumeDate,
  formatUrl,
  groupWorkByCompany,
  parseHighlight,
} from '@/features/resume/format'

const { basics, projects = [], skills, education, earlierCareer } = resume

const companies = groupWorkByCompany(resume.work).map((company) => ({
  ...company,
  highlights: company.highlights.map(parseHighlight),
}))
</script>

<template>
  <main class="resume">
    <h1 class="visually-hidden">Resume</h1>

    <Teleport defer to="#header-page-actions">
      <a class="button pdf-link" href="/resume.pdf" download="Jacob-Clark-Resume.pdf">
        Download <span class="visually-hidden">resume as</span> PDF
      </a>
    </Teleport>

    <section class="section" aria-labelledby="summary-heading">
      <h2 id="summary-heading" class="section-title">Summary</h2>
      <p class="summary">{{ basics.summary }}</p>
    </section>

    <section class="section" aria-labelledby="experience-heading">
      <h2 id="experience-heading" class="section-title">Experience</h2>
      <article v-for="company in companies" :key="company.name" class="company">
        <h3 class="company-name">{{ company.name }}</h3>
        <p v-if="company.location || company.description" class="company-meta">
          <span v-if="company.description">{{ company.description }}</span>
          <span v-if="company.location"> · {{ company.location }}</span>
        </p>
        <ul class="positions">
          <li v-for="position in company.positions" :key="position.title" class="position">
            <span class="position-title">{{ position.title }}</span>
            {{ ' ' }}
            <span class="position-dates">{{ position.dates }}</span>
          </li>
        </ul>
        <ul class="highlights">
          <li v-for="highlight in company.highlights" :key="highlight.text">
            <strong v-if="highlight.lead">{{ highlight.lead }}</strong>
            {{ highlight.text }}
          </li>
        </ul>
      </article>
    </section>

    <section v-if="projects.length" class="section" aria-labelledby="projects-heading">
      <h2 id="projects-heading" class="section-title">Projects</h2>
      <article v-for="project in projects" :key="project.name" class="project">
        <h3 class="project-name">
          {{ project.name }}
          <template v-if="project.url">
            · <a :href="project.url">{{ formatUrl(project.url) }}</a>
          </template>
        </h3>
        <p v-if="project.keywords?.length" class="project-meta">
          {{ project.keywords.join(' · ') }}
        </p>
        <ul class="highlights">
          <li v-for="highlight in project.highlights?.map(parseHighlight)" :key="highlight.text">
            <strong v-if="highlight.lead">{{ highlight.lead }}</strong>
            {{ highlight.text }}
          </li>
        </ul>
      </article>
    </section>

    <section class="section" aria-labelledby="skills-heading">
      <h2 id="skills-heading" class="section-title">Skills</h2>
      <dl class="facts">
        <div v-for="skill in skills" :key="skill.name" class="fact">
          <dt>{{ skill.name }}</dt>
          <dd>{{ skill.keywords.join(' · ') }}</dd>
        </div>
      </dl>
    </section>

    <section class="section" aria-labelledby="education-heading">
      <h2 id="education-heading" class="section-title">Education</h2>
      <ul class="education">
        <li v-for="school in education" :key="school.institution" class="school">
          <span>
            <span class="school-name">{{ school.institution }}</span>
            · {{ school.studyType ? `${school.studyType}, ${school.area}` : school.area }}
          </span>
          {{ ' ' }}
          <span v-if="school.endDate" class="school-year">{{
            formatResumeDate(school.endDate)
          }}</span>
        </li>
      </ul>
      <p v-if="earlierCareer" class="earlier">{{ earlierCareer }}</p>
    </section>

    <p class="print-only">PDF version: trivcode.dev/resume.pdf</p>
  </main>
</template>

<style scoped>
.resume {
  display: flex;
  flex-direction: column;
  padding-block: var(--space-6) var(--space-8);
}

.summary {
  max-width: none;
}

.pdf-link {
  font-size: var(--text-sm);
}

.print-only {
  display: none;
}

.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding-block: var(--space-6);
  border-top: var(--border-width) solid var(--color-rule);
}

.section:first-of-type {
  padding-top: 0;
  border-top: 0;
}

.section-title {
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.facts {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.fact dt {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-muted);
}

.fact dd {
  margin: 0;
}

.company,
.project {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.company-meta,
.project-meta {
  max-width: none;
  color: var(--color-muted);
}

.positions,
.education {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  list-style: none;
}

.position,
.school {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 var(--space-4);
}

.position-title,
.school-name {
  font-family: var(--font-display);
  font-weight: 700;
}

.position-dates,
.school-year {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  color: var(--color-muted);
}

.highlights {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-left: var(--space-5);
}

.earlier {
  color: var(--color-muted);
  font-style: italic;
}

@media print {
  /* Block layout on paper: Chrome won't keep flex items from splitting across pages */
  .resume,
  .section,
  .company,
  .project,
  .positions,
  .education,
  .highlights,
  .facts {
    display: block;
  }

  .resume {
    padding-block: 0;
  }

  .pdf-link {
    display: none;
  }

  .print-only {
    display: block;
    margin-top: 8pt;
    font-size: 9pt;
  }

  .section {
    padding-block: 6pt;
  }

  .section-title {
    margin-bottom: 4pt;
    font-size: 11pt;
  }

  .company-name,
  .project-name {
    font-size: 10.5pt;
  }

  .company-meta,
  .project-meta {
    margin-block: 2pt 4pt;
    font-size: 9pt;
  }

  .position,
  .school {
    font-size: 9.5pt;
  }

  .position-dates,
  .school-year {
    font-size: 8.5pt;
  }

  .highlights {
    margin-top: 4pt;
    padding-left: 14pt;
  }

  .highlights li + li {
    margin-top: 3pt;
  }

  /* Skills: label and keywords on one line */
  .fact {
    display: flex;
    gap: 8pt;
    align-items: baseline;
  }

  .fact + .fact {
    margin-top: 2pt;
  }

  .fact dt {
    flex: 0 0 12em;
    white-space: nowrap;
    font-size: 8pt;
  }

  .earlier {
    margin-top: 4pt;
    font-size: 9pt;
  }
}
</style>
