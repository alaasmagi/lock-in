import { act, renderHook } from '@testing-library/react-native'
import { applyTimer, resetBoard } from '../board/boardStore'
import { timerDto } from '../test/fixtures'
import { useBoard } from './useBoard'
import { useNow } from './useNow'

jest.mock('../api/board', () => ({ getState: jest.fn() }))
jest.mock('../monitoring', () => ({ reportError: jest.fn() }))

describe('useBoard', () => {
  it('re-renders with every board change', async () => {
    resetBoard()
    const { result } = await renderHook(() => useBoard())
    expect(result.current.timer).toBeNull()

    await act(() => applyTimer(timerDto({ status: 'Running' })))

    expect(result.current.timer?.status).toBe('Running')
  })
})

describe('useNow', () => {
  beforeEach(() => jest.useFakeTimers({ now: 1_000 }))
  afterEach(() => jest.useRealTimers())

  it('ticks at the interval', async () => {
    const { result } = await renderHook(() => useNow(250))
    expect(result.current).toBe(1_000)

    await act(() => jest.advanceTimersByTime(250))

    expect(result.current).toBe(1_250)
  })
})
