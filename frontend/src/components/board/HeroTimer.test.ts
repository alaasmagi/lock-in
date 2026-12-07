import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import * as api from '../../api/board'
import { useConnectionStore } from '../../stores/connection'
import { useTasksStore } from '../../stores/tasks'
import { useTimerStore } from '../../stores/timer'
import { timerDto, todoDto } from '../../test/fixtures'
import type { TimerDto } from '../../types/api'
import HeroTimer from './HeroTimer.vue'

vi.mock('../../api/board')
vi.mock('../../monitoring', () => ({ reportError: vi.fn() }))

async function setup(timer: Partial<TimerDto>) {
  setActivePinia(createPinia())
  await useTasksStore().applyOpen([todoDto('a', { title: 'Write the spec' })])
  useTimerStore().apply(timerDto(timer))
  return mount(HeroTimer)
}

const buttonLabels = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('button').map((button) => button.text())

describe('HeroTimer', () => {
  beforeEach(() => vi.resetAllMocks())

  it('idle: Start, the phase length and the task prompt', async () => {
    const wrapper = await setup({})

    expect(buttonLabels(wrapper)).toEqual(['Start', 'Skip', 'Reset'])
    expect(wrapper.find('[role="timer"]').text()).toBe('25:00')
    expect(wrapper.text()).toContain('Pick a task to lock in on')
    expect(wrapper.text()).toContain('Session 1 of 4')
  })

  it('running: Pause and the active task', async () => {
    const wrapper = await setup({ status: 'Running', endsAt: '2999-01-01T00:00:00Z', activeTodoId: 'a' })

    expect(buttonLabels(wrapper)[0]).toBe('Pause')
    expect(wrapper.text()).toContain('Write the spec')
    expect(wrapper.classes()).toContain('hero--focus')
  })

  it('paused: Resume and a Paused badge', async () => {
    const wrapper = await setup({ status: 'Paused', remainingMs: 725_000 })

    expect(buttonLabels(wrapper)[0]).toBe('Resume')
    expect(wrapper.findAll('.ds-badge').map((badge) => badge.text())).toEqual(['Focus', 'Paused'])
  })

  it('the main button sends the toggle command and Skip sends skip', async () => {
    const wrapper = await setup({})
    vi.mocked(api.sendTimerCommand).mockResolvedValue(timerDto())

    await wrapper.findAll('button')[0]!.trigger('click')
    await wrapper.findAll('button')[1]!.trigger('click')

    expect(vi.mocked(api.sendTimerCommand).mock.calls.map(([command]) => command)).toEqual(['start', 'skip'])
  })

  it('offline: an Offline badge, running locally and disabled controls', async () => {
    const wrapper = await setup({ status: 'Running', endsAt: '2999-01-01T00:00:00Z' })
    useConnectionStore().status = 'reconnecting'
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('running locally')
    expect(wrapper.findAll('.ds-badge').map((badge) => badge.text())).toContain('Offline')
    expect(wrapper.findAll('button').every((button) => button.attributes('disabled') !== undefined)).toBe(true)
  })
})
