<script setup lang="ts">
import { icons, type IconName } from './icons'

defineProps<{ name: IconName }>()
</script>

<template>
  <svg
    class="icon"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <component :is="tag" v-for="([tag, attrs], index) in icons[name]" :key="index" v-bind="attrs" />
  </svg>
</template>

<style scoped>
.icon {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
}
</style>
