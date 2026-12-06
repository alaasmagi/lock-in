import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import * as api from '../api/board'
import * as client from '../api/client'
import { playerDto, settingsDto, sourceDto, stateDto, timerDto, todoDto } from '../test/fixtures'
import { useBoardStore } from './board'
import { useClockStore } from './clock'
import { usePlayerStore } from './player'
import { useSettingsStore } from './settings'
import { useSourcesStore } from './sources'
import { useTasksStore } from './tasks'
import { useTimerStore } from './timer'

vi.mock('../api/board')
vi.mock('../api/client', () => ({ onConcurrencyConflict: vi.fn() }))

describe('board store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it('load puts every part of the state into its store', async () => {
    const state = stateDto({
      timer: timerDto({ status: 'Running' }),
      player: playerDto({ volume: 70 }),
      settings: settingsDto({ focusMinutes: 30 }),
      todos: [todoDto('x')],
      sources: [sourceDto('s9')],
    })
    vi.mocked(api.getState).mockResolvedValue(state)
    const board = useBoardStore()

    await board.load()

    expect(board.loaded).toBe(true)
    expect(useTimerStore().timer).toEqual(state.timer)
    expect(usePlayerStore().player).toEqual(state.player)
    expect(useSettingsStore().settings).toEqual(state.settings)
    expect(useTasksStore().open).toEqual(state.todos)
    expect(useSourcesStore().sources).toEqual(state.sources)
  })

  it('load estimates the clock offset until the hub has measured it', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse('2026-11-25T12:00:00Z'))
    vi.mocked(api.getState).mockResolvedValue(stateDto({ serverTime: '2026-11-25T12:00:03Z' }))
    const clock = useClockStore()

    await useBoardStore().load()
    expect(clock.offsetMs).toBe(3_000)

    clock.measure(Date.parse('2026-11-25T12:00:01Z'), Date.now(), Date.now())
    await useBoardStore().load()
    expect(clock.offsetMs).toBe(1_000)
    vi.useRealTimers()
  })

  it('shares one request between reloads that arrive together', async () => {
    vi.mocked(api.getState).mockResolvedValue(stateDto())
    const board = useBoardStore()

    await Promise.all([board.load(), board.load()])

    expect(api.getState).toHaveBeenCalledTimes(1)
  })

  it('reloads the state on a concurrency conflict', async () => {
    vi.mocked(api.getState).mockResolvedValue(stateDto())
    useBoardStore()
    const handler = vi.mocked(client.onConcurrencyConflict).mock.calls[0]![0]

    handler()

    expect(api.getState).toHaveBeenCalledTimes(1)
  })
})
