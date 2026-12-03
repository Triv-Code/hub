<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { useTheme } from '@/features/theme/useTheme'
import { loadTurnstile, siteKeyFor, type TurnstileApi } from './turnstile'

const emit = defineEmits<{
  /** A fresh, single-use token is ready. */
  verified: [token: string]
  /** The token expired; any token held is no longer usable. */
  unverified: []
  /** The script couldn't load or the widget failed; no token is coming unless it recovers. */
  unavailable: []
}>()

const container = useTemplateRef('container')
const { theme } = useTheme()

let api: TurnstileApi | undefined
let widgetId: string | undefined

onMounted(async () => {
  try {
    api = await loadTurnstile()
  } catch {
    emit('unavailable')
    return
  }
  // The form may have closed while the script loaded
  if (!container.value) return

  widgetId = api.render(container.value, {
    sitekey: siteKeyFor(window.location.hostname),
    theme: theme.value === 'ink' ? 'dark' : 'light',
    appearance: 'interaction-only',
    action: 'contact',
    callback: (token) => emit('verified', token),
    'expired-callback': () => emit('unverified'),
    'error-callback': () => emit('unavailable'),
  })
})

onBeforeUnmount(() => {
  if (api && widgetId) api.remove(widgetId)
})

/** Asks for a new token, since each one works only once. */
function reset() {
  if (api && widgetId) api.reset(widgetId)
}

defineExpose({ reset })
</script>

<template>
  <!-- Empty unless Cloudflare needs the visitor to click a checkbox -->
  <div ref="container" class="turnstile"></div>
</template>

<style scoped>
.turnstile:empty {
  display: none;
}
</style>
