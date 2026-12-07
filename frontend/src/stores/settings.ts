import { ref } from 'vue'
import { defineStore } from 'pinia'
import { updateSettings } from '../api/board'
import { trackLocal } from '../realtime/localChanges'
import type { SettingsDto, SettingsValues } from '../types/api'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<SettingsDto | null>(null)

  function apply(dto: SettingsDto): void {
    settings.value = dto
  }

  async function save(values: SettingsValues): Promise<void> {
    const token = settings.value?.concurrencyToken ?? null
    apply(await trackLocal('settings', () => updateSettings(values, token)))
  }

  return { settings, apply, save }
})
