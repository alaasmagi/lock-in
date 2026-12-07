<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Alert from '../components/ds/Alert.vue'
import Button from '../components/ds/Button.vue'
import Icon from '../components/ds/Icon.vue'
import Input from '../components/ds/Input.vue'
import { config } from '../config'
import { deviceVerificationUrl, normalizeUserCode } from '../utils/deviceLink'

const route = useRoute()
const router = useRouter()

// The TV's QR code opens /link?code=…; decision D1: a plain design-system Input instead of character boxes.
const code = ref(typeof route.query.code === 'string' ? normalizeUserCode(route.query.code) : '')
const canLink = computed(() => normalizeUserCode(code.value) !== '')

function link(): void {
  window.location.assign(deviceVerificationUrl(config.keycloakAuthority, code.value))
}

function cancel(): void {
  if (window.history.state?.back) router.back()
  else void router.push({ name: 'board' })
}
</script>

<template>
  <form class="link" @submit.prevent="link">
    <span class="link__icon"><Icon name="tv" :size="34" /></span>
    <h1 class="ds-h1">Link a TV</h1>
    <p class="ds-body app-secondary">Enter the code shown on the TV. If you scanned the QR code, it is already filled in.</p>
    <Input v-model="code" label="Code from the TV" placeholder="WDJB-MJHT" autocomplete="off" autocapitalize="characters" />
    <Alert>Only link TVs you own. The TV gets access to your timer, tasks and music until you sign it out.</Alert>
    <Button type="submit" icon="tv" full-width :disabled="!canLink">Link TV</Button>
    <Button variant="ghost" full-width @click="cancel">Cancel</Button>
  </form>
</template>

<style scoped>
/* Figma: Client · Mobile / 08 Link TV. Mobile 09 is skipped (decision t). */
.link { display: flex; flex-direction: column; gap: var(--space-5); width: 100%; max-width: 480px; padding-top: var(--space-4); }
.link__icon { display: inline-flex; align-items: center; justify-content: center; width: 72px; height: 72px; border-radius: var(--radius-xl); background: var(--color-accent-subtle); color: var(--color-accent-text); }
</style>
