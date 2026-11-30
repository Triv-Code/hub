<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import BaseModal from '@/components/BaseModal.vue'
import { profile } from '@/content/profile'
import { sendToWorker } from './send'
import TurnstileWidget from './TurnstileWidget.vue'
import { useContactForm } from './useContactForm'
import type { ContactField } from './validateContact'

const router = useRouter()
const turnstile = useTemplateRef('turnstile')
const { fields, errors, status, isSending, submit, setVerification, clearVerification } =
  useContactForm(sendToWorker, { resetVerification: () => turnstile.value?.reset() })

const linkedIn = profile.links.find((link) => link.label === 'LinkedIn')

const inputs = {
  name: useTemplateRef<HTMLInputElement>('name-input'),
  email: useTemplateRef<HTMLInputElement>('email-input'),
  message: useTemplateRef<HTMLTextAreaElement>('message-input'),
} satisfies Record<ContactField, unknown>

async function onSubmit() {
  const firstInvalid = await submit()
  if (firstInvalid) {
    await nextTick()
    inputs[firstInvalid].value?.focus()
  }
}

// Go back if the visitor came from within the site; a direct link has
// nowhere to go back to, so land on the home page instead.
function close() {
  if (router.options.history.state.back) router.back()
  else router.replace({ name: 'home' })
}

const describedBy = (field: ContactField) => (errors[field] ? `contact-${field}-error` : undefined)
</script>

<template>
  <BaseModal :open="true" title="Get in touch" @close="close">
    <div v-if="status === 'sent'" class="result" role="status">
      <p>Thanks, your message is on its way. I'll reply by email.</p>
    </div>

    <form v-else class="form" novalidate @submit.prevent="onSubmit">
      <p class="intro">
        Send me a message and I'll reply by email. You can also reach me on
        <a v-if="linkedIn" :href="linkedIn.href">LinkedIn</a>.
      </p>

      <div class="field">
        <label for="contact-name">Your name</label>
        <input
          id="contact-name"
          ref="name-input"
          v-model="fields.name"
          type="text"
          autocomplete="name"
          autofocus
          :aria-invalid="Boolean(errors.name)"
          :aria-describedby="describedBy('name')"
        />
        <p v-if="errors.name" id="contact-name-error" class="error">{{ errors.name }}</p>
      </div>

      <div class="field">
        <label for="contact-email">Your email</label>
        <input
          id="contact-email"
          ref="email-input"
          v-model="fields.email"
          type="email"
          autocomplete="email"
          :aria-invalid="Boolean(errors.email)"
          :aria-describedby="describedBy('email')"
        />
        <p v-if="errors.email" id="contact-email-error" class="error">{{ errors.email }}</p>
      </div>

      <div class="field">
        <label for="contact-message">Message</label>
        <textarea
          id="contact-message"
          ref="message-input"
          v-model="fields.message"
          rows="6"
          :aria-invalid="Boolean(errors.message)"
          :aria-describedby="describedBy('message')"
        ></textarea>
        <p v-if="errors.message" id="contact-message-error" class="error">
          {{ errors.message }}
        </p>
      </div>

      <!-- Honeypot: hidden from people and assistive tech; simple bots fill it in -->
      <div class="honeypot" aria-hidden="true">
        <label for="contact-website">Website</label>
        <input
          id="contact-website"
          v-model="fields.website"
          type="text"
          name="website"
          tabindex="-1"
          autocomplete="off"
        />
      </div>

      <TurnstileWidget
        ref="turnstile"
        @verified="setVerification"
        @unverified="clearVerification"
      />

      <p v-if="status === 'verification-failed'" class="notice" role="alert">
        I couldn't confirm you're not a bot yet. Wait a moment and try again, or reach me on
        <a v-if="linkedIn" :href="linkedIn.href">LinkedIn</a>.
      </p>
      <p v-else-if="status === 'error'" class="notice" role="alert">
        Something went wrong and your message wasn't sent. Please try again, or reach me on
        <a v-if="linkedIn" :href="linkedIn.href">LinkedIn</a>.
      </p>

      <button type="submit" class="send" :disabled="isSending">
        {{ isSending ? 'Sending…' : 'Send' }}
      </button>
    </form>
  </BaseModal>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.intro,
.result p,
.notice {
  max-width: none;
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.field label {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.field input,
.field textarea {
  padding: var(--space-2) var(--space-3);
  border: var(--border-width) solid var(--color-control-border);
  border-radius: var(--radius);
  background-color: var(--color-bg);
  color: var(--color-text);
}

.field textarea {
  resize: vertical;
}

.field [aria-invalid='true'] {
  border-color: var(--color-accent);
  border-width: 2px;
}

.error {
  color: var(--color-text);
  font-size: var(--text-sm);
}

.error::before {
  content: '! ';
  font-family: var(--font-display);
  font-weight: 700;
  color: var(--color-accent);
}

.honeypot {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

.notice {
  padding: var(--space-3) var(--space-4);
  border-left: 2px solid var(--color-accent);
}

.send {
  align-self: flex-end;
  padding: var(--space-2) var(--space-5);
  border: 0;
  border-radius: var(--radius);
  background-color: var(--color-accent);
  color: var(--color-on-accent);
  font-family: var(--font-display);
  cursor: pointer;
}

.send:disabled {
  cursor: progress;
  opacity: 0.7;
}
</style>
