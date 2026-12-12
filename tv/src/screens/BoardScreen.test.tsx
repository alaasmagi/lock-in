import { render, screen, act } from '@testing-library/react-native'
import type { TimerDto } from '../api/types'
import { getState } from '../api/board'
import { applyPlayer, applyTodos, getBoard, loadBoard, resetBoard, setConnection } from '../board/boardStore'
import { AppState, type AppStateStatus } from 'react-native'
import { applyPlayback, stopPlayback } from '../audio/audioController'
import { handleRemoteKey } from '../board/remote'
import { startRealtime, stopRealtime } from '../realtime/connection'
import { playerDto, sourceDto, stateDto, timerDto, todoDto } from '../test/fixtures'
import { BoardScreen } from './BoardScreen'

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({ __esModule: true, default: jest.fn() }))
jest.mock('../realtime/connection', () => ({ startRealtime: jest.fn(() => Promise.resolve()), stopRealtime: jest.fn() }))
jest.mock('../board/remote', () => ({ handleRemoteKey: jest.fn() }))
jest.mock('../api/board', () => ({ getState: jest.fn() }))
jest.mock('../monitoring', () => ({ reportError: jest.fn() }))
jest.mock('../audio/audioController', () => ({ applyPlayback: jest.fn(), stopPlayback: jest.fn() }))

// The hook is untyped at this path, so the test reads the mock back instead of importing it.
const useTVEventHandler = jest.requireMock<{ default: jest.Mock }>('react-native/Libraries/Components/TV/useTVEventHandler').default

const NOW = Date.parse('2026-12-07T10:06:00Z')

/** Loads a board like the frames: active task, three more open tasks and Groove Salad playing. */
async function loadFrameBoard(timer: TimerDto = timerDto()) {
  jest.mocked(getState).mockResolvedValue(
    stateDto({
      timer,
      player: playerDto({ currentSourceId: 's1', isPlaying: true, volume: 50 }),
      sources: [{ ...sourceDto('s1'), title: 'Groove Salad' }],
      todos: [
        { ...todoDto('t1'), title: 'Write the LockIn spec' },
        { ...todoDto('t2'), title: 'Design the TV view in Figma' },
        { ...todoDto('t3'), title: 'Set up Keycloak realm lockin' },
        { ...todoDto('t4'), title: 'Seed the music sources' },
      ],
      serverTime: new Date(NOW).toISOString(),
    }),
  )
  await loadBoard()
  setConnection('connected')
}

const focusRunning = (patch = {}) =>
  timerDto({ status: 'Running', endsAt: '2026-12-07T10:25:00Z', cycleFocusCount: 1, activeTodoId: 't1', ...patch })

async function renderBoard() {
  await render(<BoardScreen />)
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
  jest.clearAllMocks()
  resetBoard()
})

afterEach(() => jest.useRealTimers())

describe('BoardScreen', () => {
  it('shows TV / 03 for a running focus phase', async () => {
    await loadFrameBoard(focusRunning())
    await renderBoard()

    for (const text of ['10:06', 'FOCUS', '19:00', 'ends at 10:25', 'LOCKED IN ON', 'Write the LockIn spec', 'Session 2 of 4',
      'UP NEXT', 'Design the TV view in Figma', 'Seed the music sources', 'Groove Salad', 'Internet radio · volume 50']) {
      expect(screen.getByText(text)).toBeOnTheScreen()
    }
    expect(screen.getByTestId('equalizer-playing')).toBeOnTheScreen()
    expect(screen.queryByText('Connection lost · reconnecting')).toBeNull()
  })

  it('shows the key hints with left for music and up/down for stations', async () => {
    await loadFrameBoard(focusRunning())
    await renderBoard()

    for (const text of ['OK', 'Start / pause', 'Skip', 'Station', 'Music']) {
      expect(screen.getByText(text)).toBeOnTheScreen()
    }
    expect(screen.queryByText('Back')).toBeNull()
    expect(screen.queryByText('Volume')).toBeNull()
  })

  it('lets a long task title wrap to three lines before it is cut', async () => {
    await loadFrameBoard(focusRunning())
    await renderBoard()

    expect(screen.getByText('Write the LockIn spec')).toHaveProp('numberOfLines', 3)
  })

  it('shows TV / 04 for a break', async () => {
    await loadFrameBoard(focusRunning({ phase: 'ShortBreak', cycleFocusCount: 2, endsAt: '2026-12-07T10:09:12Z' }))
    await renderBoard()

    for (const text of ['BREAK', '03:12', 'focus starts at 10:09', 'AFTER THE BREAK',
      'Stand up, stretch and look away from the screen.', '2 of 4 sessions done']) {
      expect(screen.getByText(text)).toBeOnTheScreen()
    }
  })

  it('shows TV / 05 for a paused timer and paused music', async () => {
    await loadFrameBoard(timerDto({ status: 'Paused', remainingMs: 725_000, cycleFocusCount: 1, activeTodoId: 't1' }))
    applyPlayer(playerDto({ isPlaying: false }))
    await renderBoard()

    for (const text of ['Paused', 'PAUSED', '12:05', 'press OK to resume', 'Paused · press ← to play']) {
      expect(screen.getByText(text)).toBeOnTheScreen()
    }
    expect(screen.getByTestId('equalizer-paused')).toBeOnTheScreen()
  })

  it('shows TV / 06 for an idle focus after a break', async () => {
    await loadFrameBoard(timerDto({ cycleFocusCount: 2, activeTodoId: 't1' }))
    await renderBoard()

    for (const text of ['READY', '25:00', 'break is over', 'Press OK to start focus', 'NEXT UP', 'Session 3 of 4 next']) {
      expect(screen.getByText(text)).toBeOnTheScreen()
    }
  })

  it('shows TV / 07 while the connection is lost', async () => {
    await loadFrameBoard(focusRunning())
    setConnection('reconnecting')
    await renderBoard()

    expect(screen.getByText('Connection lost · reconnecting')).toBeOnTheScreen()
    expect(screen.getByText('running on this TV')).toBeOnTheScreen()
  })

  it('keeps the clock running from endsAt', async () => {
    await loadFrameBoard(focusRunning())
    await renderBoard()

    await act(() => jest.advanceTimersByTime(60_000))

    expect(screen.getByText('18:00')).toBeOnTheScreen()
  })

  it('shows 00:00 when the phase has ended and waits for the server', async () => {
    await loadFrameBoard(focusRunning({ endsAt: '2026-12-07T10:05:00Z' }))
    await renderBoard()

    expect(screen.getByText('00:00')).toBeOnTheScreen()
  })

  it('titles the first open task without an active task and lists the rest', async () => {
    await loadFrameBoard(focusRunning({ activeTodoId: null }))
    await renderBoard()

    expect(screen.getByText('NEXT UP')).toBeOnTheScreen()
    expect(screen.getByText('Write the LockIn spec')).toBeOnTheScreen()
    expect(screen.getByText('Set up Keycloak realm lockin')).toBeOnTheScreen()
  })

  it('says there are no tasks and hides the up-next list', async () => {
    await loadFrameBoard(focusRunning({ activeTodoId: null }))
    applyTodos([])
    await renderBoard()

    expect(screen.getByText('No tasks yet')).toBeOnTheScreen()
    expect(screen.getByText('Add one on your phone or computer')).toBeOnTheScreen()
    expect(screen.queryByText('UP NEXT')).toBeNull()
  })

  it('shows no station without an equalizer', async () => {
    await loadFrameBoard(focusRunning())
    applyPlayer(playerDto({ currentSourceId: null, isPlaying: false }))
    await renderBoard()

    expect(screen.getByText('No station')).toBeOnTheScreen()
    expect(screen.getByText('Pick one on your phone or computer')).toBeOnTheScreen()
    expect(screen.queryByTestId('equalizer-paused')).toBeNull()
  })

  it('shows the header and skeletons before the state has loaded', async () => {
    await renderBoard()

    expect(screen.getByText('LockIn')).toBeOnTheScreen()
    expect(screen.getByText('10:06')).toBeOnTheScreen()
    expect(screen.getByLabelText('Loading your board')).toBeOnTheScreen()
    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0)
    expect(screen.queryByText('Start / pause')).toBeNull()
  })

  it('replaces the skeletons with the board once loaded', async () => {
    await renderBoard()
    await act(() => loadFrameBoard(focusRunning()))

    expect(screen.queryByTestId('skeleton')).toBeNull()
    expect(screen.queryByLabelText('Loading your board')).toBeNull()
  })

  it('connects on mount and disconnects and clears the board on unmount', async () => {
    const { unmount } = await render(<BoardScreen />)
    expect(startRealtime).toHaveBeenCalledTimes(1)

    await act(() => unmount())

    expect(stopRealtime).toHaveBeenCalledTimes(1)
    expect(getBoard().loaded).toBe(false)
  })

  it('sends remote keys to the key mapping once, on key up', async () => {
    await renderBoard()
    const handler = useTVEventHandler.mock.calls.at(-1)![0]

    handler({ eventType: 'select', eventKeyAction: 0 } as never)
    expect(handleRemoteKey).not.toHaveBeenCalled()

    handler({ eventType: 'select', eventKeyAction: 1 } as never)
    expect(handleRemoteKey).toHaveBeenCalledTimes(1)
    expect(handleRemoteKey).toHaveBeenCalledWith('select')
  })

  it('plays the selected station and stops it when the board closes', async () => {
    await loadFrameBoard(focusRunning())
    const { unmount } = await render(<BoardScreen />)

    expect(applyPlayback).toHaveBeenLastCalledWith({ url: 'https://radio.test/s1', volume: 0.5 })

    await act(() => unmount())
    expect(stopPlayback).toHaveBeenCalled()
  })

  it('follows volume changes from other devices', async () => {
    await loadFrameBoard(focusRunning())
    await renderBoard()

    await act(() => applyPlayer(playerDto({ currentSourceId: 's1', isPlaying: true, volume: 55 })))

    expect(applyPlayback).toHaveBeenLastCalledWith({ url: 'https://radio.test/s1', volume: 0.55 })
  })

  it('stops the music in the background and reloads the state and resumes when back', async () => {
    let onChange: (state: AppStateStatus) => void = () => {}
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
      onChange = listener as typeof onChange
      return { remove: jest.fn() } as never
    })
    await loadFrameBoard(focusRunning())
    await renderBoard()
    jest.mocked(getState).mockClear()

    await act(() => onChange('background'))
    expect(applyPlayback).toHaveBeenLastCalledWith({ url: null, volume: 0.5 })

    await act(async () => onChange('active'))
    expect(getState).toHaveBeenCalledTimes(1)
    expect(applyPlayback).toHaveBeenLastCalledWith({ url: 'https://radio.test/s1', volume: 0.5 })
  })
})
