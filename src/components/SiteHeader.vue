<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { profile } from '@/content/profile'
import AppIcon from '@/components/icons/AppIcon.vue'
import type { IconName } from '@/components/icons/icons'
import ThemeControl from '@/features/theme/ThemeControl.vue'

const route = useRoute()
const isHome = computed(() => route.name === 'home')
const showLocation = computed(() => Boolean(route.meta.showLocation && profile.location))

// Profile links come from the resume; a network without an icon here shows its name instead.
const networkIcons: Partial<Record<string, IconName>> = { GitHub: 'github', LinkedIn: 'linkedin' }
const links = profile.links.map((link) => ({ ...link, icon: networkIcons[link.label] }))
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
            <li v-for="link in links" :key="link.href">
              <a :href="link.href" :class="{ 'icon-link has-tooltip': link.icon }">
                <AppIcon v-if="link.icon" :name="link.icon" />
                <span class="link-label" :class="{ tooltip: link.icon }">{{ link.label }}</span>
                <span class="link-url">{{ link.href.replace(/^https?:\/\/(www\.)?/, '') }}</span>
              </a>
            </li>
            <li class="contact">
              <RouterLink :to="{ name: 'contact' }" class="icon-link has-tooltip">
                <AppIcon name="mail" />
                <span class="link-label tooltip">Contact</span>
              </RouterLink>
            </li>
          </ul>
        </nav>
        <ThemeControl />
        <!-- Pages can place their own actions here with <Teleport to="#header-page-actions"> -->
        <div id="header-page-actions"></div>
      </div>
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
  color: var(--color-accent);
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
  align-items: center;
  gap: var(--space-2) var(--space-1);
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
  padding: 0;
  list-style: none;
  font-family: var(--font-display);
  font-size: var(--text-base);
}

.icon-link {
  display: inline-grid;
  place-items: center;
  /* Comfortably over the 24×24px minimum target size */
  min-width: 2.5rem;
  min-height: 2.5rem;
  border-radius: var(--radius);
  color: var(--color-text);
}

.icon-link:hover {
  color: var(--color-accent);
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

  /* Set page actions (e.g. Download PDF) apart from the icons beside them */
  #header-page-actions:not(:empty) {
    margin-inline-start: var(--space-4);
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
    color: var(--color-text);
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

  .link-label,
  .icon {
    display: none;
  }

  .icon-link {
    display: inline;
    min-width: 0;
    min-height: 0;
  }

  .link-url {
    display: inline;
  }

  .contact {
    display: none;
  }
}
</style>
