import { ref } from 'vue'
import { defineStore } from 'pinia'
import { updateSettings } from '../api/board'
import type { SettingsDto, SettingsValues } from '../types/api'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<SettingsDto | null>(null)

  function apply(dto: SettingsDto): void {
    settings.value = dto
  }

  async function save(values: SettingsValues): Promise<void> {
    apply(await updateSettings(values, settings.value?.concurrencyToken ?? null))
  }

  return { settings, apply, save }
})
