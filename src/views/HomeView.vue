<script setup lang="ts">
import CoverImage from '@/components/CoverImage.vue'
import HomeCard from '@/components/HomeCard.vue'
import { nowReading, nowSpinning } from '@/content/now'
import { projects, type ProjectStatus } from '@/content/portfolio'
import { resumeHighlights } from '@/content/resumeHighlights'

const statusLabels: Record<ProjectStatus, string> = {
  planned: 'Planned',
  'in-progress': 'In progress',
  shipped: 'Shipped',
}
</script>

<template>
  <main class="home">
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
        <p class="coming-soon">View full resume → <span class="note">(coming soon)</span></p>
      </HomeCard>

      <HomeCard title="Now Reading">
        <p>
          <cite class="media-title">{{ nowReading.title }}</cite>
          <span class="media-by">{{ nowReading.author }}</span>
        </p>
        <template #aside>
          <CoverImage :src="nowReading.coverUrl" shape="book" />
        </template>
      </HomeCard>

      <HomeCard title="Now Spinning">
        <p>
          <cite class="media-title">{{ nowSpinning.title }}</cite>
          <span class="media-by">{{ nowSpinning.artist }}</span>
        </p>
        <template #aside>
          <CoverImage :src="nowSpinning.coverUrl" shape="album" />
        </template>
      </HomeCard>
    </div>
  </main>
</template>

<style scoped>
.home {
  padding-block: var(--space-4) var(--space-8);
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

  .grid > :nth-child(odd) {
    padding-right: var(--space-6);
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

.status,
.coming-soon {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  color: var(--color-muted);
}

.coming-soon {
  margin-top: auto;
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
