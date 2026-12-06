import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import * as api from '../api/board'
import { settingsDto } from '../test/fixtures'
import { useSettingsStore } from './settings'

vi.mock('../api/board')

describe('settings store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it('save sends the values with the current token and applies the result', async () => {
    const store = useSettingsStore()
    store.apply(settingsDto())
    const { concurrencyToken: _, ...values } = settingsDto({ focusMinutes: 50 })
    vi.mocked(api.updateSettings).mockResolvedValue(settingsDto({ focusMinutes: 50, concurrencyToken: 'settings-2' }))

    await store.save(values)

    expect(api.updateSettings).toHaveBeenCalledWith(values, 'settings-1')
    expect(store.settings?.focusMinutes).toBe(50)
    expect(store.settings?.concurrencyToken).toBe('settings-2')
  })
})
