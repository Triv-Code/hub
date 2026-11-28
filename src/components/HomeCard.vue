<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ title: string }>()

const headingId = useId()
</script>

<template>
  <article class="card" :aria-labelledby="headingId">
    <div class="body">
      <h2 :id="headingId" class="card-title">{{ title }}</h2>
      <slot />
    </div>
    <div v-if="$slots.aside" class="aside">
      <slot name="aside" />
    </div>
  </article>
</template>

<style scoped>
.card {
  display: flex;
  gap: var(--space-5);
  padding-block: var(--space-6);
}

.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.aside {
  flex-shrink: 0;
}

.card-title {
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
</style>
