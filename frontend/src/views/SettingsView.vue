<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import Alert from '../components/ds/Alert.vue'
import Button from '../components/ds/Button.vue'
import Input from '../components/ds/Input.vue'
import Switch from '../components/ds/Switch.vue'
import { useCommand } from '../composables/useCommand'
import { config } from '../config'
import { useConnectionStore } from '../stores/connection'
import { useSettingsStore } from '../stores/settings'
import type { SettingsValues } from '../types/api'
import { deviceVerificationUrl, normalizeUserCode } from '../utils/deviceLink'
import { settingsErrors, toSettingsValues, type SettingsForm } from '../utils/settingsForm'

const settings = useSettingsStore()
const connection = useConnectionStore()
const run = useCommand()

const offline = computed(() => connection.status === 'reconnecting')
const form = reactive<SettingsForm>(emptyForm())
const saving = ref(false)
const tvCode = ref('')

const errors = computed(() => settingsErrors(form))
const valid = computed(() => Object.keys(errors.value).length === 0)

function emptyForm(): SettingsForm {
  const s = settings.settings
  return {
    focusMinutes: s?.focusMinutes ?? 25,
    shortBreakMinutes: s?.shortBreakMinutes ?? 5,
    longBreakMinutes: s?.longBreakMinutes ?? 15,
    longBreakEvery: s?.longBreakEvery ?? 4,
    autoStartBreaks: s?.autoStartBreaks ?? true,
    autoStartFocus: s?.autoStartFocus ?? false,
  }
}

function reset(): void {
  Object.assign(form, emptyForm())
}

watch(() => settings.settings, reset)

async function save(): Promise<void> {
  if (!valid.value) return
  const values: SettingsValues = toSettingsValues(form)
  saving.value = true
  await run(() => settings.save(values))
  saving.value = false
}

function linkTv(): void {
  window.location.assign(deviceVerificationUrl(config.keycloakAuthority, tvCode.value))
}
</script>

<template>
  <header class="settings-header">
    <span class="ds-label-sm app-eyebrow">LockIn</span>
    <h1 class="ds-h1">Settings</h1>
  </header>
  <form class="app-card settings-card" novalidate @submit.prevent="save">
    <h2 class="ds-h3">Pomodoro</h2>
    <p class="ds-body app-secondary">Phase lengths in minutes. A long break follows every N focus sessions.</p>
    <div class="settings-row">
      <Input v-model.number="form.focusMinutes" label="Focus" type="number" inputmode="numeric" :error="errors.focusMinutes" />
      <Input
        v-model.number="form.shortBreakMinutes"
        label="Short break"
        type="number"
        inputmode="numeric"
        :error="errors.shortBreakMinutes"
      />
    </div>
    <div class="settings-row">
      <Input
        v-model.number="form.longBreakMinutes"
        label="Long break"
        type="number"
        inputmode="numeric"
        :error="errors.longBreakMinutes"
      />
      <Input
        v-model.number="form.longBreakEvery"
        label="Long break after (sessions)"
        type="number"
        inputmode="numeric"
        :error="errors.longBreakEvery"
      />
    </div>
    <Switch v-model="form.autoStartBreaks" label="Start breaks automatically" />
    <Switch v-model="form.autoStartFocus" label="Start focus automatically" />
    <Alert>Changes apply from the next phase. The running timer is not affected.</Alert>
    <div class="settings-actions">
      <Button type="submit" :loading="saving" :disabled="offline || !valid || !settings.settings">Save settings</Button>
      <Button variant="ghost" @click="reset">Cancel</Button>
    </div>
  </form>
  <form class="app-card settings-card" @submit.prevent="linkTv">
    <h2 class="ds-h3">Link a TV</h2>
    <p class="ds-body app-secondary">
      Open the LockIn app on the TV. It shows a QR code and a short code: scan it with your phone, or type the code here.
      No typing on the remote needed.
    </p>
    <div class="settings-link">
      <Input v-model="tvCode" class="settings-link__code" label="Code from the TV" placeholder="WDJB-MJHT" autocomplete="off" />
      <Button type="submit" icon="tv" :disabled="!normalizeUserCode(tvCode)">Link TV</Button>
    </div>
  </form>
</template>

<style scoped>
/* Figma: Client · Desktop / 08 Settings. */
.settings-header { display: flex; flex-direction: column; gap: var(--space-1); }
.settings-card { width: 720px; max-width: 100%; }
.settings-row { display: flex; gap: var(--space-4); }
.settings-row > * { flex: 1; }
.settings-actions { display: flex; align-items: center; gap: var(--space-3); }
.settings-link { display: flex; align-items: flex-end; gap: var(--space-3); }
.settings-link__code { width: 280px; }
</style>
