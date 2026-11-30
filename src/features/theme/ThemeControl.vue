<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, useTemplateRef, watch } from 'vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import type { IconName } from '@/components/icons/icons'
import { useTheme, type ThemePreference } from './useTheme'

const { preference, setPreference } = useTheme()

interface ThemeOption {
  value: ThemePreference
  label: string
  icon: IconName
}

const systemOption: ThemeOption = { value: 'system', label: 'System', icon: 'monitor' }
const options: ThemeOption[] = [
  { value: 'paper', label: 'Light', icon: 'sun' },
  { value: 'ink', label: 'Dark', icon: 'moon' },
  systemOption,
]
const current = computed(
  () => options.find((option) => option.value === preference.value) ?? systemOption,
)

const isOpen = ref(false)
const menuId = useId()
const root = useTemplateRef('root')
const button = useTemplateRef('button')

async function open() {
  isOpen.value = true
  await nextTick()
  root.value?.querySelector<HTMLInputElement>('input:checked')?.focus()
}

function close({ returnFocus = false } = {}) {
  if (!isOpen.value) return
  isOpen.value = false
  if (returnFocus) button.value?.focus()
}

function isInside(target: EventTarget | null) {
  return target instanceof Node && Boolean(root.value?.contains(target))
}

// A mouse or tap choice closes the menu. Arrow keys also fire a click on the
// radio, but with detail 0, so keyboard users can try each option in place.
function onOptionClick(event: MouseEvent) {
  if (event.detail > 0) close({ returnFocus: true })
}

// Tabbing away closes the menu. Clicks outside are handled on pointerdown
// instead, since some browsers don't focus a radio when it's clicked.
function onFocusout(event: FocusEvent) {
  if (event.relatedTarget && !isInside(event.relatedTarget)) close()
}

function onDocumentPointerdown(event: PointerEvent) {
  if (!isInside(event.target)) close()
}

watch(isOpen, (nowOpen) => {
  if (nowOpen) document.addEventListener('pointerdown', onDocumentPointerdown)
  else document.removeEventListener('pointerdown', onDocumentPointerdown)
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDocumentPointerdown))
</script>

<template>
  <div
    ref="root"
    class="theme-control"
    @keydown.esc="close({ returnFocus: true })"
    @focusout="onFocusout"
  >
    <button
      ref="button"
      type="button"
      class="toggle has-tooltip"
      :aria-label="`Theme: ${current.label}`"
      :aria-expanded="isOpen"
      :aria-controls="menuId"
      @click="isOpen ? close() : open()"
    >
      <AppIcon :name="current.icon" />
      <span class="tooltip" aria-hidden="true">Theme</span>
    </button>

    <fieldset v-show="isOpen" :id="menuId" class="menu">
      <legend class="visually-hidden">Theme</legend>
      <label v-for="option in options" :key="option.value" class="option">
        <input
          type="radio"
          name="theme"
          class="input"
          :value="option.value"
          :checked="preference === option.value"
          @change="setPreference(option.value)"
          @click="onOptionClick"
          @keydown.enter.prevent="close({ returnFocus: true })"
        />
        <AppIcon :name="option.icon" />
        <span class="label">{{ option.label }}</span>
      </label>
    </fieldset>
  </div>
</template>

<style scoped>
.theme-control {
  position: relative;
}

.toggle {
  display: inline-grid;
  place-items: center;
  /* Comfortably over the 24×24px minimum target size */
  min-width: 2.5rem;
  min-height: 2.5rem;
  padding: 0;
  border: 0;
  border-radius: var(--radius);
  background: none;
  color: var(--color-text);
  cursor: pointer;
}

.toggle:hover,
.toggle[aria-expanded='true'] {
  color: var(--color-accent);
}

/* The menu is open, so the "Theme" label would only cover it */
.toggle[aria-expanded='true'] > .tooltip {
  display: none;
}

.menu {
  position: absolute;
  top: calc(100% + var(--space-1));
  left: 0;
  z-index: 20;
  min-width: 9rem;
  margin: 0;
  padding: var(--space-1);
  border: var(--border-width) solid var(--color-muted);
  border-radius: var(--radius);
  background-color: var(--color-bg);
  font-family: var(--font-display);
  font-size: var(--text-sm);
}

.option {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.25rem;
  padding-inline: var(--space-2);
  border-radius: var(--radius);
  color: var(--color-text);
  cursor: pointer;
}

/* The native radio covers the whole row: invisible, but it does the selecting */
.input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.option:hover {
  color: var(--color-accent);
}

.option:has(.input:checked) {
  color: var(--color-accent);
  font-weight: 700;
}

.option:has(.input:checked) .label::after {
  content: ' ✓';
}

.option:has(.input:focus-visible) {
  outline: var(--focus-width) solid var(--color-focus);
  outline-offset: calc(var(--focus-width) * -1);
}

@media (min-width: 48rem) {
  /* The header's controls sit at the right edge, so open the menu leftward */
  .menu {
    right: 0;
    left: auto;
  }
}

@media print {
  .theme-control {
    display: none;
  }
}
</style>
