<script setup lang="ts">
import { RouterView } from 'vue-router'
import ThemeControl from './features/theme/ThemeControl.vue'
</script>

<template>
  <div class="theme-bar">
    <ThemeControl />
  </div>
  <RouterView />
</template>

<style scoped>
.theme-bar {
  display: flex;
  justify-content: flex-end;
  padding: var(--space-4) var(--space-5);
}
</style>
