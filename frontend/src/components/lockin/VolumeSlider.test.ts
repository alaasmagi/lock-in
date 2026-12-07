import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import VolumeSlider from './VolumeSlider.vue'

describe('VolumeSlider', () => {
  it('follows the drag locally and emits once on release', async () => {
    const wrapper = mount(VolumeSlider, { props: { volume: 50 } })
    const range = wrapper.find('input[type="range"]')

    await range.setValue('72')
    expect(wrapper.find('.volume__value').text()).toBe('72')
    expect(wrapper.emitted('change')).toEqual([[72]])
  })

  it('takes a new volume from the server', async () => {
    const wrapper = mount(VolumeSlider, { props: { volume: 50 } })

    await wrapper.setProps({ volume: 20 })

    expect(wrapper.find('.volume__value').text()).toBe('20')
  })
})
