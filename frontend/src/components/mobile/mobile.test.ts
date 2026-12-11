import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import * as api from '../../api/board'
import { usePlayHere } from '../../composables/usePlayHere'
import { useAuthStore } from '../../stores/auth'
import { useConnectionStore } from '../../stores/connection'
import { usePlayerStore } from '../../stores/player'
import { useSourcesStore } from '../../stores/sources'
import { useTimerStore } from '../../stores/timer'
import { playerDto, sourceDto, timerDto } from '../../test/fixtures'
import MenuDrawer from './MenuDrawer.vue'
import MobileMusic from './MobileMusic.vue'
import MobileTabBar from './MobileTabBar.vue'
import MobileTimer from './MobileTimer.vue'

vi.mock('../../api/board')
vi.mock('../../monitoring', () => ({ reportError: vi.fn() }))

const empty = { render: () => null }

async function withRouter(path = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['board', 'tasks', 'music', 'settings', 'link'].map((name) => ({
      path: name === 'board' ? '/' : `/${name}`,
      name,
      component: empty,
    })),
  })
  await router.push(path)
  return router
}

describe('mobile', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia
  })

  it('the tab bar marks the current tab', async () => {
    const router = await withRouter('/tasks')
    const wrapper = mount(MobileTabBar, { global: { plugins: [router] } })

    expect(wrapper.findAll('a').map((tab) => tab.text())).toEqual(['Timer', 'Tasks', 'Music'])
    expect(wrapper.find('[aria-current="page"]').text()).toBe('Tasks')
  })

  it('the menu links to Settings and Link a TV and closes on Esc and on the scrim', async () => {
    useAuthStore().email = 'ada@example.com'
    const router = await withRouter()
    const wrapper = mount(MenuDrawer, { props: { open: true }, global: { plugins: [router] }, attachTo: document.body })
    await flushPromises()

    expect(wrapper.findAll('.ds-nav-item').map((item) => item.text())).toEqual(['Settings', 'Link a TV'])
    expect(wrapper.text()).toContain('ada@example.com')

    await wrapper.setProps({ open: false })
    await wrapper.setProps({ open: true })
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.find('.menu').trigger('click')
    await wrapper.find('[aria-label="Sign out"]').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(2)
    expect(wrapper.emitted('logout')).toHaveLength(1)
    wrapper.unmount()
  })

  it('the timer tab shows the main toggle and full-width Skip and Reset', async () => {
    useTimerStore().apply(timerDto({ status: 'Running', endsAt: '2999-01-01T00:00:00Z', cycleFocusCount: 1 }))
    vi.mocked(api.sendTimerCommand).mockResolvedValue(timerDto())
    const wrapper = mount(MobileTimer)

    const labels = wrapper.findAll('.ds-button').map((button) => button.text())
    expect(labels).toEqual(['Pause', 'Skip', 'Reset'])
    expect(wrapper.text()).toContain('2 of 4')

    await wrapper.findAll('.ds-button')[0]!.trigger('click')
    expect(api.sendTimerCommand).toHaveBeenCalledWith('pause', 'timer-1')
  })

  it('the timer tab disables the controls while offline', async () => {
    useTimerStore().apply(timerDto())
    useConnectionStore().status = 'reconnecting'
    const wrapper = mount(MobileTimer)

    expect(wrapper.findAll('.ds-button').every((button) => button.attributes('disabled') !== undefined)).toBe(true)
  })

  it.each([
    [{ currentSourceId: 's1', isPlaying: true }, 'Playing on TV', 'On the TV · volume 50', 'Pause music'],
    [{ currentSourceId: 's1', isPlaying: false }, 'Paused', 'Paused · volume 50', 'Play music'],
    [{ currentSourceId: null, isPlaying: false }, undefined, 'Pick a station below', 'Play music'],
  ])('the music tab shows the player state %#', (state, badge, subtitle, button) => {
    useSourcesStore().apply([sourceDto('s1')])
    usePlayerStore().apply(playerDto(state))
    const wrapper = mount(MobileMusic)

    expect(wrapper.find('.ds-badge').exists() ? wrapper.find('.ds-badge').text() : undefined).toBe(badge)
    expect(wrapper.find('.m-music__subtitle').text()).toBe(subtitle)
    expect(wrapper.find('.ds-button').text()).toBe(button)
  })

  it('the music tab switches playing on this phone', async () => {
    usePlayHere().value = false
    usePlayerStore().apply(playerDto())
    const wrapper = mount(MobileMusic)

    expect(wrapper.text()).toContain('This phone is a remote.')

    await wrapper.find('[role="switch"]').setValue(true)

    expect(usePlayHere().value).toBe(true)
    expect(wrapper.text()).toContain('Sound plays on this phone too.')
    usePlayHere().value = false
  })
})
