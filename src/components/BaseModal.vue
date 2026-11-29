<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

const props = defineProps<{
  open: boolean
  title: string
}>()

const emit = defineEmits<{
  close: []
}>()

const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()
let returnFocusTo: HTMLElement | null = null

function show() {
  const element = dialog.value
  if (!element || element.open) return

  returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
  element.showModal()
  document.documentElement.style.overflow = 'hidden'
}

function hide() {
  const element = dialog.value
  if (element?.open) element.close()
  document.documentElement.style.overflow = ''
  restoreFocus()
}

// Back to whatever opened the modal; if that's gone (e.g. the modal was
// opened from a direct link), to the page's main content instead.
function restoreFocus() {
  const opener = returnFocusTo
  returnFocusTo = null

  if (opener && opener !== document.body && opener.isConnected) {
    opener.focus()
    return
  }

  const main = document.querySelector('main')
  if (main) {
    main.setAttribute('tabindex', '-1')
    main.focus()
  }
}

watch(
  () => props.open,
  (open) => (open ? show() : hide()),
)

onMounted(() => {
  if (props.open) show()
})

onBeforeUnmount(() => {
  if (dialog.value?.open) hide()
})

// Esc fires `cancel`: keep the dialog open and let the parent decide.
function onCancel(event: Event) {
  event.preventDefault()
  emit('close')
}

// Some browsers close the dialog on a repeated Esc anyway; keep the parent in sync.
function onNativeClose() {
  if (props.open) emit('close')
}

// A click on the dialog element itself (not its content) is a backdrop click.
function onClick(event: MouseEvent) {
  if (event.target === dialog.value) emit('close')
}
</script>

<template>
  <dialog
    ref="dialog"
    class="modal"
    :aria-labelledby="titleId"
    @cancel="onCancel"
    @close="onNativeClose"
    @click="onClick"
  >
    <div class="modal-content">
      <div class="modal-header">
        <h2 :id="titleId" class="modal-title">{{ title }}</h2>
        <button type="button" class="modal-close" @click="emit('close')">Close</button>
      </div>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
.modal {
  width: 100%;
  max-width: 36rem;
  padding: 0;
  border: var(--border-width) solid var(--color-rule);
  border-radius: var(--radius);
  background-color: var(--color-bg);
  color: var(--color-text);
}

.modal::backdrop {
  background-color: var(--color-backdrop);
}

.modal-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--space-6);
}

.modal-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-4);
}

.modal-title {
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.modal-close {
  padding: var(--space-1) var(--space-2);
  border: var(--border-width) solid var(--color-control-border);
  border-radius: var(--radius);
  background: none;
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: var(--text-sm);
  cursor: pointer;
}

/* Phones: fill the screen instead of floating a card */
@media (max-width: 47.99rem) {
  .modal {
    max-width: none;
    width: 100%;
    max-height: none;
    height: 100%;
    margin: 0;
    border: 0;
    border-radius: 0;
  }

  .modal-content {
    padding: var(--space-5);
  }
}
</style>
