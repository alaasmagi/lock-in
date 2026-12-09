import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useSettingsStore } from '../stores/settings'
import { settingsDto } from '../test/fixtures'
import SettingsView from './SettingsView.vue'

vi.mock('../api/board')
vi.mock('../monitoring', () => ({ reportError: vi.fn() }))

describe('SettingsView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as typeof window.matchMedia
  })

  it('shows skeletons instead of default values until the settings have loaded', () => {
    const wrapper = mount(SettingsView)

    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)
    expect(wrapper.find('input[type="number"]').exists()).toBe(false)
  })

  it('shows the form with the loaded values', async () => {
    const wrapper = mount(SettingsView)

    useSettingsStore().apply(settingsDto({ focusMinutes: 50 }))
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)
    expect((wrapper.find('input[type="number"]').element as HTMLInputElement).value).toBe('50')
  })
})
