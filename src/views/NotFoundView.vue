<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="not-found">
    <h1 class="heading">Page not found</h1>
    <p class="message">
      There's nothing at this address. The link may have a typo, or the page may have moved.
    </p>
    <p>
      <RouterLink to="/" class="home-link">Go to the home page</RouterLink>
    </p>
  </main>
</template>

<style scoped>
.not-found {
  display: grid;
  gap: var(--space-4);
  padding-block: var(--space-7);
}

.heading {
  font-family: var(--font-display);
  font-size: var(--text-xl);
  line-height: var(--leading-tight);
}

.message {
  max-width: 36rem;
  color: var(--color-muted);
}

.home-link {
  font-family: var(--font-display);
}
</style>
