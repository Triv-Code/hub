<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  src?: string
  shape: 'book' | 'album'
}>()

// Ratio hint, so the browser holds the cover's space before it loads
const sizeHints = {
  book: { width: 2, height: 3 },
  album: { width: 1, height: 1 },
}

const failed = ref(false)

watch(
  () => props.src,
  () => {
    failed.value = false
  },
)
</script>

<template>
  <img
    v-if="src && !failed"
    :src="src"
    v-bind="sizeHints[shape]"
    alt=""
    loading="lazy"
    decoding="async"
    class="cover"
    :class="shape"
    @error="failed = true"
  />
  <div v-else class="cover frame" :class="shape" aria-hidden="true"></div>
</template>

<style scoped>
.cover {
  /* Book and album share one height so the two cards line up */
  height: clamp(8rem, 30vw, 13.5rem);
  border-radius: var(--radius);
}

/* Book covers keep their natural shape; only the empty frame needs a ratio */
.frame.book {
  aspect-ratio: 2 / 3;
}

.album {
  aspect-ratio: 1;
}

img.cover {
  width: auto;
  max-width: none;
  object-fit: cover;
}

.frame {
  border: var(--border-width) dashed var(--color-control-border);
}
</style>
