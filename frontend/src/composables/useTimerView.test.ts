import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { timerDto } from '../test/fixtures'
import { useClockStore } from '../stores/clock'
import { useTimerStore } from '../stores/timer'
import { useTimerView } from './useTimerView'

const LOCAL_NOW = Date.parse('2026-11-25T12:00:00Z')

describe('useTimerView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
    vi.setSystemTime(LOCAL_NOW)
  })

  afterEach(() => vi.useRealTimers())

  it('is null until the timer is loaded', () => {
    const scope = effectScope()
    const view = scope.run(() => useTimerView())!

    expect(view.value).toBeNull()
    scope.stop()
  })

  it('counts down with the clock offset and ticks every 250 ms', () => {
    // The local clock is 2 s behind the server.
    useClockStore().measure(LOCAL_NOW + 2_000, LOCAL_NOW, LOCAL_NOW)
    useTimerStore().apply(timerDto({ status: 'Running', endsAt: '2026-11-25T12:00:12Z' }))
    const scope = effectScope()
    const view = scope.run(() => useTimerView())!

    expect(view.value?.display).toBe('00:10')

    vi.advanceTimersByTime(1_000)
    expect(view.value?.display).toBe('00:09')
    scope.stop()
  })

  it('stays at 00:00 after endsAt and waits for TimerChanged', () => {
    useTimerStore().apply(timerDto({ status: 'Running', endsAt: '2026-11-25T12:00:01Z' }))
    const scope = effectScope()
    const view = scope.run(() => useTimerView())!

    vi.advanceTimersByTime(5_000)
    expect(view.value?.display).toBe('00:00')
    expect(view.value?.status).toBe('Running')

    useTimerStore().apply(timerDto({ phase: 'ShortBreak', status: 'Idle', durationMs: 5 * 60_000 }))
    expect(view.value?.display).toBe('05:00')
    scope.stop()
  })

  it('stops ticking when its scope is disposed', () => {
    const scope = effectScope()
    scope.run(() => useTimerView())
    scope.stop()

    expect(vi.getTimerCount()).toBe(0)
  })
})
