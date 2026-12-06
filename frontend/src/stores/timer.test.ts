import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import * as api from '../api/board'
import { timerDto } from '../test/fixtures'
import { useTimerStore } from './timer'

vi.mock('../api/board')

describe('timer store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it.each([
    ['Idle', 'start'],
    ['Running', 'pause'],
    ['Paused', 'resume'],
  ] as const)('toggle from %s sends %s with the current token and applies the result', async (status, command) => {
    const store = useTimerStore()
    store.apply(timerDto({ status }))
    const next = timerDto({ concurrencyToken: 'timer-2' })
    vi.mocked(api.sendTimerCommand).mockResolvedValue(next)

    await store.toggle()

    expect(api.sendTimerCommand).toHaveBeenCalledWith(command, 'timer-1')
    expect(store.timer).toEqual(next)
  })

  it('does nothing before the state is loaded', async () => {
    const store = useTimerStore()

    await store.toggle()
    await store.command('skip')
    await store.setActiveTodo('a')

    expect(api.sendTimerCommand).not.toHaveBeenCalled()
    expect(api.setActiveTodo).not.toHaveBeenCalled()
  })

  it('keeps the state when a command fails', async () => {
    const store = useTimerStore()
    const current = timerDto()
    store.apply(current)
    vi.mocked(api.sendTimerCommand).mockRejectedValue(new Error('412'))

    await expect(store.command('reset')).rejects.toThrow()
    expect(store.timer).toEqual(current)
  })

  it('setActiveTodo sends the id with the timer token', async () => {
    const store = useTimerStore()
    store.apply(timerDto())
    vi.mocked(api.setActiveTodo).mockResolvedValue(timerDto({ activeTodoId: 'a' }))

    await store.setActiveTodo('a')

    expect(api.setActiveTodo).toHaveBeenCalledWith('a', 'timer-1')
    expect(store.timer?.activeTodoId).toBe('a')
  })
})
