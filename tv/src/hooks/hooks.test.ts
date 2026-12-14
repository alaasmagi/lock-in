import { act, renderHook } from '@testing-library/react-native'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { AppState, type AppStateStatus } from 'react-native'
import { applyTimer, resetBoard } from '../board/boardStore'
import { timerDto } from '../test/fixtures'
import { useBoard } from './useBoard'
import { reportError } from '../monitoring'
import { useNow } from './useNow'
import { useScreenAwake } from './useScreenAwake'

jest.mock('../api/board', () => ({ getState: jest.fn() }))
jest.mock('../monitoring', () => ({ reportError: jest.fn() }))
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn().mockResolvedValue(undefined),
  deactivateKeepAwake: jest.fn().mockResolvedValue(undefined),
}))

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

describe('useScreenAwake', () => {
  let onChange: (state: AppStateStatus) => void
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
      onChange = listener
      return { remove: jest.fn() }
    })
  })

  it('takes the keep-awake lock again with the same tag, so a new window gets the flag', async () => {
    await renderHook(() => useScreenAwake())

    expect(jest.mocked(deactivateKeepAwake).mock.invocationCallOrder[0]).toBeLessThan(jest.mocked(activateKeepAwakeAsync).mock.invocationCallOrder[0]!)
    expect(deactivateKeepAwake).toHaveBeenCalledWith('lock-in')
    expect(activateKeepAwakeAsync).toHaveBeenCalledWith('lock-in')
  })

  it('takes it again when the app returns from the background', async () => {
    await renderHook(() => useScreenAwake())

    await act(async () => {
      onChange('background')
      onChange('active')
    })

    expect(activateKeepAwakeAsync).toHaveBeenCalledTimes(2)
  })

  it('reports a failure instead of dropping it', async () => {
    const error = new Error('no activity')
    jest.mocked(activateKeepAwakeAsync).mockRejectedValueOnce(error)

    await renderHook(() => useScreenAwake())

    expect(reportError).toHaveBeenCalledWith(error)
  })
})
