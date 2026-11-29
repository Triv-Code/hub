<script setup lang="ts">
import { useTheme, type ThemePreference } from './useTheme'

const { preference, setPreference } = useTheme()

const options: { value: ThemePreference; label: string }[] = [
  { value: 'paper', label: 'Light' },
  { value: 'ink', label: 'Dark' },
  { value: 'system', label: 'OS' },
]
</script>

<template>
  <fieldset class="theme-control">
    <legend class="legend">Mode:</legend>
    <template v-for="(option, index) in options" :key="option.value">
      <span v-if="index > 0" class="separator" aria-hidden="true">|</span>
      <label class="option">
        <input
          type="radio"
          name="theme"
          class="input"
          :value="option.value"
          :checked="preference === option.value"
          @change="setPreference(option.value)"
        />
        <span class="label">{{ option.label }}</span>
      </label>
    </template>
  </fieldset>
</template>

<style scoped>
.theme-control {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  border: 0;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  color: var(--color-muted);
}

.legend {
  float: left;
  padding: 0;
}

.option {
  position: relative;
  display: inline-grid;
  place-items: center;
  /* At least 24×24px to click or tap (WCAG 2.2 target size) */
  min-width: 1.5rem;
  min-height: 1.5rem;
  cursor: pointer;
}

.input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.label {
  border-radius: var(--radius);
}

.option:hover .label {
  color: var(--color-text);
}

.input:checked + .label {
  color: var(--color-accent);
  font-weight: 700;
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 0.25em;
}

.input:focus-visible + .label {
  outline: var(--focus-width) solid var(--color-focus);
  outline-offset: var(--focus-offset);
}
</style>
