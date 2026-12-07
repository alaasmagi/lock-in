import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import * as api from '../api/board'
import * as hubModule from '../realtime/boardHub'
import { playerDto, stateDto, timerDto, todoDto } from '../test/fixtures'
import { useClockStore } from './clock'
import { useConnectionStore } from './connection'
import { usePlayerStore } from './player'
import { useTasksStore } from './tasks'
import { useTimerStore } from './timer'
import { useToastsStore } from './toasts'

vi.mock('../api/board')
vi.mock('../realtime/boardHub', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../realtime/boardHub')>()),
  createBoardConnection: vi.fn(),
}))

type Handler = (...args: never[]) => unknown

/** Stand-in for a SignalR HubConnection that lets the test fire server events and lifecycle callbacks. */
function fakeHub() {
  const handlers = new Map<string, Handler>()
  const lifecycle: Record<string, Handler> = {}
  return {
    handlers,
    lifecycle,
    start: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn().mockResolvedValue(undefined),
    invoke: vi.fn().mockResolvedValue('2026-11-25T12:00:05Z'),
    on: (name: string, handler: Handler) => handlers.set(name, handler),
    onreconnecting: (handler: Handler) => (lifecycle.reconnecting = handler),
    onreconnected: (handler: Handler) => (lifecycle.reconnected = handler),
    onclose: (handler: Handler) => (lifecycle.close = handler),
    emit: (name: string, payload: unknown) => (handlers.get(name) as (p: unknown) => unknown)(payload),
  }
}

describe('connection store', () => {
  let hub: ReturnType<typeof fakeHub>

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse('2026-11-25T12:00:00Z'))
    hub = fakeHub()
    hub.invoke.mockResolvedValue('2026-11-25T12:00:05Z')
    hub.start.mockResolvedValue(undefined)
    vi.mocked(hubModule.createBoardConnection).mockReturnValue(hub as never)
    vi.mocked(api.getState).mockResolvedValue(stateDto())
  })

  afterEach(() => vi.useRealTimers())

  it('start connects, measures the clock offset and loads the state', async () => {
    const connection = useConnectionStore()

    await connection.start()

    expect(connection.status).toBe('connected')
    expect(connection.isOnline).toBe(true)
    expect(hub.invoke).toHaveBeenCalledWith('GetServerTime')
    expect(useClockStore().offsetMs).toBe(5_000)
    expect(useClockStore().measured).toBe(true)
    expect(api.getState).toHaveBeenCalledTimes(1)
  })

  it('applies server events to the stores', async () => {
    vi.mocked(api.getDoneTodos).mockResolvedValue([])
    await useConnectionStore().start()

    hub.emit('TimerChanged', timerDto({ status: 'Running' }))
    hub.emit('PlayerChanged', playerDto({ volume: 10 }))
    hub.emit('TodosChanged', [todoDto('z')])

    expect(useTimerStore().timer?.status).toBe('Running')
    expect(usePlayerStore().player?.volume).toBe(10)
    expect(useTasksStore().open.map((todo) => todo.id)).toEqual(['z'])
  })

  it('shows a toast for a change from another device but not for its own state', async () => {
    await useConnectionStore().start()

    hub.emit('TimerChanged', timerDto())
    expect(useToastsStore().items).toEqual([])

    hub.emit('TimerChanged', timerDto({ status: 'Paused', remainingMs: 60_000, concurrencyToken: 'timer-2' }))
    expect(useToastsStore().items).toMatchObject([{ title: 'Updated from another device' }])
  })

  it('goes offline while reconnecting and reloads the state after reconnecting', async () => {
    const connection = useConnectionStore()
    await connection.start()

    hub.lifecycle.reconnecting!()
    expect(connection.isOnline).toBe(false)
    expect(connection.status).toBe('reconnecting')

    await hub.lifecycle.reconnected!()
    expect(connection.status).toBe('connected')
    expect(hub.invoke).toHaveBeenCalledTimes(2)
    expect(api.getState).toHaveBeenCalledTimes(2)
  })

  it('keeps retrying the first start until the server is reachable', async () => {
    hub.start.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'))
    const connection = useConnectionStore()

    await connection.start()
    expect(connection.status).toBe('reconnecting')

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(2_000)
    expect(hub.start).toHaveBeenCalledTimes(3)
    expect(connection.status).toBe('connected')
  })

  it('stop cancels a pending retry and stops the hub', async () => {
    hub.start.mockRejectedValue(new Error('offline'))
    const connection = useConnectionStore()
    await connection.start()

    await connection.stop()
    await vi.advanceTimersByTimeAsync(60_000)

    expect(hub.start).toHaveBeenCalledTimes(1)
    expect(hub.stop).toHaveBeenCalled()
    expect(connection.status).toBe('idle')
  })
})

describe('nextRetryDelay', () => {
  it('backs off and then retries every 10 s forever', () => {
    const delays = [0, 1, 2, 3, 4, 50].map((previousRetryCount) => hubModule.nextRetryDelay({ previousRetryCount }))

    expect(delays).toEqual([0, 2_000, 5_000, 10_000, 10_000, 10_000])
  })
})
