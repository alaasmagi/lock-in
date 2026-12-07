import { pauseMusic, playMusic, sendTimerCommand, setVolume } from '../api/board'
import { ApiError } from '../api/client'
import { reportError } from '../monitoring'
import { playerDto, timerDto } from '../test/fixtures'
import { applyPlayer, applyTimer, getBoard, resetBoard, setConnection } from './boardStore'
import { handleRemoteKey } from './remote'

jest.mock('../api/board', () => ({
  getState: jest.fn(),
  sendTimerCommand: jest.fn(),
  playMusic: jest.fn(),
  pauseMusic: jest.fn(),
  setVolume: jest.fn(),
}))
jest.mock('../monitoring', () => ({ reportError: jest.fn() }))

beforeEach(() => {
  jest.clearAllMocks()
  resetBoard()
  applyTimer(timerDto())
  applyPlayer(playerDto())
  setConnection('connected')
})

describe('handleRemoteKey', () => {
  it.each([
    ['Idle', 'start'],
    ['Running', 'pause'],
    ['Paused', 'resume'],
  ] as const)('OK on an %s timer sends %s and applies the result', async (status, command) => {
    applyTimer(timerDto({ status }))
    jest.mocked(sendTimerCommand).mockResolvedValue(timerDto({ concurrencyToken: 'timer-2' }))

    await handleRemoteKey('select')

    expect(sendTimerCommand).toHaveBeenCalledWith(command, 'timer-1')
    expect(getBoard().timer?.concurrencyToken).toBe('timer-2')
  })

  it('right skips the phase', async () => {
    jest.mocked(sendTimerCommand).mockResolvedValue(timerDto())

    await handleRemoteKey('right')

    expect(sendTimerCommand).toHaveBeenCalledWith('skip', 'timer-1')
  })

  it('up and down change the volume by 5, sending each press with the latest token', async () => {
    jest
      .mocked(setVolume)
      .mockResolvedValueOnce(playerDto({ volume: 55, concurrencyToken: 'player-2' }))
      .mockResolvedValueOnce(playerDto({ volume: 60, concurrencyToken: 'player-3' }))
      .mockResolvedValueOnce(playerDto({ volume: 55, concurrencyToken: 'player-4' }))

    await Promise.all([handleRemoteKey('up'), handleRemoteKey('up'), handleRemoteKey('down')])

    expect(jest.mocked(setVolume).mock.calls).toEqual([
      [55, 'player-1'],
      [60, 'player-2'],
      [55, 'player-3'],
    ])
  })

  it('keeps the volume within 0 to 100 and sends nothing at the limit', async () => {
    applyPlayer(playerDto({ volume: 98 }))
    jest.mocked(setVolume).mockResolvedValue(playerDto({ volume: 100 }))

    await handleRemoteKey('up')
    await handleRemoteKey('up')
    applyPlayer(playerDto({ volume: 0 }))
    await handleRemoteKey('down')

    expect(jest.mocked(setVolume).mock.calls).toEqual([[100, 'player-1']])
  })

  it.each(['left', 'playPause'])('%s plays stopped music and pauses playing music', async (key) => {
    jest.mocked(playMusic).mockResolvedValue(playerDto({ isPlaying: true }))
    jest.mocked(pauseMusic).mockResolvedValue(playerDto({ isPlaying: false }))

    await handleRemoteKey(key)
    await handleRemoteKey(key)

    expect(playMusic).toHaveBeenCalledWith('player-1')
    expect(pauseMusic).toHaveBeenCalledWith('player-1')
  })

  it('does not toggle the music without a station', async () => {
    applyPlayer(playerDto({ currentSourceId: null }))

    await handleRemoteKey('playPause')

    expect(playMusic).not.toHaveBeenCalled()
  })

  it.each(['reconnecting', 'connecting', 'idle'] as const)('ignores keys while %s', async (connection) => {
    setConnection(connection)

    await handleRemoteKey('select')

    expect(sendTimerCommand).not.toHaveBeenCalled()
  })

  it('ignores keys before the board has loaded and keys without a mapping', async () => {
    resetBoard()
    setConnection('connected')
    await handleRemoteKey('select')
    applyTimer(timerDto())
    applyPlayer(playerDto())
    await handleRemoteKey('back')

    expect(sendTimerCommand).not.toHaveBeenCalled()
  })

  it('does not report a stale token, which already reloaded the state', async () => {
    jest.mocked(sendTimerCommand).mockRejectedValue(new ApiError(412, {}))

    await handleRemoteKey('select')

    expect(reportError).not.toHaveBeenCalled()
  })

  it('reports other failures and keeps handling keys', async () => {
    const error = new ApiError(500, {})
    jest.mocked(sendTimerCommand).mockRejectedValueOnce(error).mockResolvedValueOnce(timerDto())

    await handleRemoteKey('select')
    await handleRemoteKey('right')

    expect(reportError).toHaveBeenCalledWith(error)
    expect(sendTimerCommand).toHaveBeenCalledTimes(2)
  })
})
