<script setup lang="ts">
import { resume } from '@/content/resume'
import { formatResumeDate, groupWorkByCompany, parseHighlight } from '@/features/resume/format'

const { basics, skills, education, earlierCareer } = resume

const companies = groupWorkByCompany(resume.work).map((company) => ({
  ...company,
  highlights: company.highlights.map(parseHighlight),
}))
</script>

<template>
  <main class="resume">
    <h1 class="visually-hidden">Resume</h1>

    <Teleport defer to="#header-page-actions">
      <div class="download">
        <button type="button" class="pdf-button" aria-disabled="true" aria-describedby="pdf-note">
          Download PDF
        </button>
        <span id="pdf-note" class="pdf-note">PDF coming soon</span>
      </div>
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

.download {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-1);
}

.pdf-button {
  padding: var(--space-2) var(--space-4);
  border: var(--border-width) solid var(--color-control-border);
  border-radius: var(--radius);
  background: none;
  color: var(--color-muted);
  font-family: var(--font-display);
  font-size: var(--text-sm);
  cursor: not-allowed;
}

.pdf-note {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  color: var(--color-muted);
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

.company {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.company-meta {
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
  .positions,
  .education,
  .highlights,
  .facts {
    display: block;
  }

  .resume {
    padding-block: 0;
  }

  .download {
    display: none;
  }

  .section {
    padding-block: 6pt;
  }

  .section-title {
    margin-bottom: 4pt;
    font-size: 11pt;
  }

  .company-name {
    font-size: 10.5pt;
  }

  .company-meta {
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
