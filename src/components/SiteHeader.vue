<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { profile } from '@/content/profile'
import ThemeControl from '@/features/theme/ThemeControl.vue'

const route = useRoute()
const isHome = computed(() => route.name === 'home')
const showThemeControl = computed(() => !route.meta.hideThemeControl)
const showLocation = computed(() => Boolean(route.meta.showLocation && profile.location))
</script>

<template>
  <header class="site-header">
    <div class="identity">
      <h1 v-if="isHome" class="name">{{ profile.name }}</h1>
      <RouterLink v-else to="/" class="name">{{ profile.name }}</RouterLink>
      <p class="title">{{ profile.title }}</p>
      <p v-if="showLocation" class="location">{{ profile.location }}</p>
    </div>

    <div class="actions">
      <div class="top-row">
        <nav aria-label="Profile links">
          <ul class="links">
            <li v-for="link in profile.links" :key="link.href">
              <a :href="link.href">
                <span class="link-label">{{ link.label }}</span>
                <span class="link-url">{{ link.href.replace(/^https?:\/\/(www\.)?/, '') }}</span>
              </a>
            </li>
            <li class="coming-soon">Contact <span class="note">(coming soon)</span></li>
          </ul>
        </nav>
        <!-- Pages can place their own actions here with <Teleport to="#header-page-actions"> -->
        <div id="header-page-actions"></div>
      </div>
      <ThemeControl v-if="showThemeControl" />
    </div>
  </header>
</template>

<style scoped>
.site-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-5);
  padding-block: var(--space-6) var(--space-5);
  border-bottom: var(--border-width) solid var(--color-rule);
}

.name {
  font-family: var(--font-display);
  font-size: var(--text-2xl);
  font-weight: 700;
  line-height: var(--leading-tight);
  color: var(--color-text);
  text-decoration: none;
}

.title {
  margin-top: var(--space-1);
  font-family: var(--font-display);
  font-size: var(--text-lg);
  color: var(--color-muted);
}

.location {
  margin-top: var(--space-1);
  color: var(--color-muted);
}

.actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.top-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2) var(--space-5);
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  padding: 0;
  list-style: none;
  font-family: var(--font-display);
  font-size: var(--text-base);
}

.coming-soon {
  color: var(--color-muted);
}

.note {
  font-size: var(--text-sm);
}

@media (min-width: 48rem) {
  /* Two columns: identity on the left, links and actions pinned top right */
  .site-header {
    flex-wrap: nowrap;
  }

  .identity {
    min-width: 0;
  }

  .actions {
    flex-shrink: 0;
    align-items: flex-end;
  }

  .top-row {
    justify-content: flex-end;
  }
}

/* On paper: a compact top block with written-out URLs; screen-only bits hidden */
.link-url {
  display: none;
}

@media print {
  .site-header {
    flex-wrap: nowrap;
    padding-block: 0 6pt;
  }

  .name {
    font-size: 16pt;
  }

  .title {
    margin-top: 0;
    font-size: 10pt;
    white-space: nowrap;
  }

  .location {
    margin-top: 0;
  }

  .actions {
    align-items: flex-end;
  }

  .links {
    flex-direction: column;
    align-items: flex-end;
    gap: 1pt;
    font-size: 9.5pt;
  }

  .link-label {
    display: none;
  }

  .link-url {
    display: inline;
  }

  .coming-soon,
  fieldset {
    display: none;
  }
}
</style>
