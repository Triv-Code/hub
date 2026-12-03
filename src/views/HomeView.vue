<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import CoverImage from '@/components/CoverImage.vue'
import HomeCard from '@/components/HomeCard.vue'
import { albumCoverUrl, bookCoverUrl, nowReading, nowSpinning } from '@/content/now'
import { profile } from '@/content/profile'
import { projects, type ProjectStatus } from '@/content/portfolio'
import { resumeHighlights } from '@/content/resumeHighlights'

const statusLabels: Record<ProjectStatus, string> = {
  planned: 'Planned',
  'in-progress': 'To Be Continued...',
  shipped: 'Shipped',
}
</script>

<template>
  <main class="home">
    <section class="intro" aria-label="About me">
      <div class="bio">
        <p v-for="paragraph in profile.bio" :key="paragraph">{{ paragraph }}</p>
      </div>
      <dl class="glance">
        <div v-for="fact in profile.glance" :key="fact.label" class="fact">
          <dt>{{ fact.label }}</dt>
          <dd>{{ fact.value }}</dd>
        </div>
      </dl>
    </section>

    <div class="grid">
      <HomeCard title="Portfolio">
        <ul class="list">
          <li v-for="project in projects" :key="project.name" class="project">
            <h3 class="project-name">{{ project.name }}</h3>
            <p>{{ project.description }}</p>
            <p v-if="project.status !== 'shipped'" class="status">
              {{ statusLabels[project.status] }}
            </p>
          </li>
        </ul>
      </HomeCard>

      <HomeCard title="Resume">
        <ul class="list highlights">
          <li v-for="highlight in resumeHighlights" :key="highlight">{{ highlight }}</li>
        </ul>
        <RouterLink to="/resume" class="card-link">
          Full Resume <span aria-hidden="true">&gt;&gt;</span>
        </RouterLink>
      </HomeCard>

      <HomeCard title="Now Reading">
        <p>
          <cite class="media-title">{{ nowReading.title }}</cite>
          <span class="media-by">{{ nowReading.author }}</span>
        </p>
        <template #aside>
          <CoverImage :src="nowReading.isbn && bookCoverUrl(nowReading.isbn)" shape="book" />
        </template>
      </HomeCard>

      <HomeCard title="Now Spinning">
        <p>
          <cite class="media-title">{{ nowSpinning.title }}</cite>
          <span class="media-by">{{ nowSpinning.artist }}</span>
        </p>
        <template #aside>
          <CoverImage
            :src="nowSpinning.releaseId && albumCoverUrl(nowSpinning.releaseId)"
            shape="album"
          />
        </template>
      </HomeCard>
    </div>

    <RouterView />
  </main>
</template>

<style scoped>
.home {
  padding-block: var(--space-4) var(--space-8);
}

.intro {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);
  padding-block: var(--space-4) var(--space-6);
  border-bottom: var(--border-width) solid var(--color-rule);
}

.bio p {
  max-width: none;
}

.bio p + p {
  margin-top: var(--space-4);
}

.glance {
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

@media (min-width: 48rem) {
  /* Wider bio column, offset from the card grid's centered divider on purpose */
  .intro {
    grid-template-columns: 2fr 1fr;
    gap: 0;
  }

  .bio {
    padding-right: var(--space-6);
    border-right: var(--border-width) solid var(--color-rule);
  }

  .glance {
    padding-left: var(--space-6);
  }
}

.grid {
  display: grid;
  grid-template-columns: 1fr;
}

.grid > * + * {
  border-top: var(--border-width) solid var(--color-rule);
}

@media (min-width: 48rem) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .grid > * + * {
    border-top: 0;
  }

  .grid > :nth-child(n + 3) {
    border-top: var(--border-width) solid var(--color-rule);
  }

  /* Vertical divider stops short of the horizontal rules, like the intro's */
  .grid > :nth-child(odd) {
    position: relative;
    padding-right: var(--space-6);
  }

  .grid > :nth-child(odd)::after {
    content: '';
    position: absolute;
    top: var(--space-6);
    right: 0;
    bottom: var(--space-6);
    border-right: var(--border-width) solid var(--color-rule);
  }

  .grid > :nth-child(even) {
    padding-left: var(--space-6);
  }
}

.list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: 0;
  list-style: none;
}

.highlights {
  padding-left: var(--space-5);
  list-style: disc;
}

.project-name {
  font-size: var(--text-base);
}

.status {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  color: var(--color-muted);
}

.card-link {
  align-self: flex-end;
  margin-top: auto;
  font-family: var(--font-display);
  font-size: var(--text-sm);
}

.media-title {
  display: block;
  font-style: italic;
  font-weight: 600;
}

.media-by {
  display: block;
  color: var(--color-muted);
}
</style>
