<script setup lang="ts">
import { RouterView } from 'vue-router'
import SiteHeader from './components/SiteHeader.vue'
</script>

<template>
  <div class="page">
    <SiteHeader />
    <RouterView />
  </div>
</template>

<style scoped>
.page {
  max-width: 64rem;
  margin-inline: auto;
  padding-inline: var(--space-5);
}
</style>
