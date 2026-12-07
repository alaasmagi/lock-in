import { getState } from '../api/board'
import { validToken } from '../auth/session'
import { getBoard, resetBoard } from '../board/boardStore'
import { reportError } from '../monitoring'
import { playerDto, sourceDto, stateDto, timerDto, todoDto } from '../test/fixtures'
import * as hubModule from './boardHub'
import { startRealtime, stopRealtime } from './connection'

jest.mock('../api/board', () => ({ getState: jest.fn() }))
jest.mock('../auth/session', () => ({ validToken: jest.fn() }))
jest.mock('../monitoring', () => ({ reportError: jest.fn() }))
jest.mock('./boardHub', () => ({
  ...jest.requireActual<typeof import('./boardHub')>('./boardHub'),
  createBoardConnection: jest.fn(),
}))

type Handler = (...args: never[]) => unknown

/** Stand-in for a SignalR HubConnection that lets the test fire server events and lifecycle callbacks. */
function fakeHub() {
  const handlers = new Map<string, Handler>()
  const lifecycle: Record<string, Handler> = {}
  return {
    handlers,
    lifecycle,
    start: jest.fn().mockResolvedValue(undefined),
    stop: jest.fn().mockResolvedValue(undefined),
    invoke: jest.fn().mockResolvedValue('2026-12-07T12:00:05Z'),
    on: (name: string, handler: Handler) => handlers.set(name, handler),
    onreconnecting: (handler: Handler) => (lifecycle.reconnecting = handler),
    onreconnected: (handler: Handler) => (lifecycle.reconnected = handler),
    onclose: (handler: Handler) => (lifecycle.close = handler),
    emit: (name: string, payload: unknown) => (handlers.get(name) as (p: unknown) => unknown)(payload),
  }
}

let hub: ReturnType<typeof fakeHub>

beforeEach(async () => {
  await stopRealtime()
  jest.clearAllMocks()
  resetBoard()
  jest.useFakeTimers({ now: Date.parse('2026-12-07T12:00:00Z') })
  hub = fakeHub()
  jest.mocked(hubModule.createBoardConnection).mockReturnValue(hub as never)
  jest.mocked(getState).mockResolvedValue(stateDto())
})

afterEach(() => jest.useRealTimers())

describe('startRealtime', () => {
  it('connects, measures the clock offset and loads the state', async () => {
    await startRealtime()

    expect(getBoard()).toMatchObject({ connection: 'connected', offsetMs: 5_000, loaded: true })
    expect(hub.invoke).toHaveBeenCalledWith('GetServerTime')
    expect(getState).toHaveBeenCalledTimes(1)
  })

  it('authenticates the hub with the current access token', async () => {
    jest.mocked(validToken).mockResolvedValueOnce('tok').mockResolvedValueOnce(null)
    await startRealtime()
    const accessToken = jest.mocked(hubModule.createBoardConnection).mock.calls[0]![0]

    await expect(accessToken()).resolves.toBe('tok')
    await expect(accessToken()).rejects.toThrow('not linked')
  })

  it('applies server events to the board', async () => {
    await startRealtime()

    hub.emit('TimerChanged', timerDto({ status: 'Running' }))
    hub.emit('PlayerChanged', playerDto({ volume: 10 }))
    hub.emit('TodosChanged', [todoDto('z')])
    hub.emit('SourcesChanged', [sourceDto('s9')])

    expect(getBoard()).toMatchObject({
      timer: { status: 'Running' },
      player: { volume: 10 },
      todos: [{ id: 'z' }],
      sources: [{ id: 's9' }],
    })
    expect(hub.handlers.has('SettingsChanged')).toBe(false)
  })

  it('shows the connection as lost while reconnecting and reloads the state afterwards', async () => {
    await startRealtime()

    hub.lifecycle.reconnecting!()
    expect(getBoard().connection).toBe('reconnecting')

    await hub.lifecycle.reconnected!()
    expect(getBoard().connection).toBe('connected')
    expect(hub.invoke).toHaveBeenCalledTimes(2)
    expect(getState).toHaveBeenCalledTimes(2)
  })

  it('keeps retrying the first start until the server is reachable', async () => {
    hub.start.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'))

    await startRealtime()
    expect(getBoard().connection).toBe('reconnecting')

    await jest.advanceTimersByTimeAsync(0)
    await jest.advanceTimersByTimeAsync(2_000)
    expect(hub.start).toHaveBeenCalledTimes(3)
    expect(getBoard().connection).toBe('connected')
  })

  it('reports a failed reload and stays connected', async () => {
    const error = new Error('state failed')
    jest.mocked(getState).mockRejectedValue(error)

    await startRealtime()

    expect(reportError).toHaveBeenCalledWith(error)
    expect(getBoard().connection).toBe('connected')
  })
})

describe('stopRealtime', () => {
  it('cancels a pending retry and stops the hub', async () => {
    hub.start.mockRejectedValue(new Error('offline'))
    await startRealtime()

    await stopRealtime()
    await jest.advanceTimersByTimeAsync(60_000)

    expect(hub.start).toHaveBeenCalledTimes(1)
    expect(hub.stop).toHaveBeenCalled()
    expect(getBoard().connection).toBe('idle')
  })
})

describe('nextRetryDelay', () => {
  it('backs off and then retries every 10 s forever', () => {
    const delays = [0, 1, 2, 3, 4, 50].map((previousRetryCount) => hubModule.nextRetryDelay({ previousRetryCount }))

    expect(delays).toEqual([0, 2_000, 5_000, 10_000, 10_000, 10_000])
  })
})
