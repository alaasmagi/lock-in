import { getState } from '../api/board'
import { onConcurrencyConflict } from '../api/client'
import { stateDto, timerDto } from '../test/fixtures'
import {
  applyTimer,
  getBoard,
  loadBoard,
  measureClock,
  resetBoard,
  serverNow,
  setConnection,
  subscribe,
} from './boardStore'

jest.mock('../api/board', () => ({ getState: jest.fn() }))
jest.mock('../api/client', () => ({ onConcurrencyConflict: jest.fn() }))
jest.mock('../monitoring', () => ({ reportError: jest.fn() }))

const getStateMock = jest.mocked(getState)
// Registered once at import, before beforeEach clears the mocks.
const conflictHandler = jest.mocked(onConcurrencyConflict).mock.calls[0]![0]

const NOW = Date.parse('2026-12-07T12:00:00Z')

beforeEach(() => {
  resetBoard()
  getStateMock.mockReset()
  jest.useFakeTimers({ now: NOW })
})

afterEach(() => jest.useRealTimers())

describe('boardStore', () => {
  it('loads the state and estimates the clock offset from serverTime', async () => {
    // The server is 2 s ahead.
    getStateMock.mockResolvedValue(stateDto({ serverTime: new Date(NOW + 2_000).toISOString() }))

    await loadBoard()

    expect(getBoard()).toMatchObject({ loaded: true, offsetMs: 2_000, todos: [{ id: 't1' }, { id: 't2' }] })
    expect(serverNow()).toBe(NOW + 2_000)
  })

  it('keeps the hub-measured clock offset when the state loads', async () => {
    measureClock(NOW + 500, NOW, NOW)
    getStateMock.mockResolvedValue(stateDto({ serverTime: new Date(NOW + 9_000).toISOString() }))

    await loadBoard()

    expect(getBoard().offsetMs).toBe(500)
  })

  it('collapses concurrent reloads into one request', async () => {
    getStateMock.mockResolvedValue(stateDto())

    await Promise.all([loadBoard(), loadBoard()])

    expect(getStateMock).toHaveBeenCalledTimes(1)
  })

  it('reloads after a concurrency conflict', async () => {
    getStateMock.mockResolvedValue(stateDto())

    conflictHandler()
    await loadBoard()

    expect(getStateMock).toHaveBeenCalledTimes(1)
    expect(getBoard().loaded).toBe(true)
  })

  it('notifies subscribers with a new snapshot on every change', () => {
    const listener = jest.fn()
    const unsubscribe = subscribe(listener)
    const before = getBoard()

    applyTimer(timerDto({ status: 'Running' }))
    setConnection('reconnecting')
    unsubscribe()
    setConnection('connected')

    expect(listener).toHaveBeenCalledTimes(2)
    expect(getBoard()).not.toBe(before)
    expect(getBoard().timer?.status).toBe('Running')
  })

  it('resets to an empty board when the TV is unlinked', async () => {
    getStateMock.mockResolvedValue(stateDto())
    await loadBoard()

    resetBoard()

    expect(getBoard()).toMatchObject({ loaded: false, timer: null, todos: [], connection: 'idle' })
  })
})
