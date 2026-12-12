import { pauseMusic, playMusic, selectSource, sendTimerCommand } from '../api/board'
import { ApiError } from '../api/client'
import { reportError } from '../monitoring'
import { playerDto, sourceDto, timerDto } from '../test/fixtures'
import { applyPlayer, applySources, applyTimer, getBoard, resetBoard, setConnection } from './boardStore'
import { handleRemoteKey } from './remote'

jest.mock('../api/board', () => ({
  getState: jest.fn(),
  sendTimerCommand: jest.fn(),
  playMusic: jest.fn(),
  pauseMusic: jest.fn(),
  selectSource: jest.fn(),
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

  it('down and up switch to the next and previous station, sending each press with the latest token', async () => {
    applySources([sourceDto('s1'), sourceDto('s2'), sourceDto('s3')])
    jest
      .mocked(selectSource)
      .mockResolvedValueOnce(playerDto({ currentSourceId: 's2', concurrencyToken: 'player-2' }))
      .mockResolvedValueOnce(playerDto({ currentSourceId: 's3', concurrencyToken: 'player-3' }))
      .mockResolvedValueOnce(playerDto({ currentSourceId: 's2', concurrencyToken: 'player-4' }))

    await Promise.all([handleRemoteKey('down'), handleRemoteKey('down'), handleRemoteKey('up')])

    expect(jest.mocked(selectSource).mock.calls).toEqual([
      ['s2', 'player-1'],
      ['s3', 'player-2'],
      ['s2', 'player-3'],
    ])
  })

  it('wraps around at the ends of the station list', async () => {
    applySources([sourceDto('s1'), sourceDto('s2'), sourceDto('s3')])
    jest.mocked(selectSource).mockResolvedValue(playerDto())

    await handleRemoteKey('up')
    applyPlayer(playerDto({ currentSourceId: 's3' }))
    await handleRemoteKey('down')

    expect(jest.mocked(selectSource).mock.calls).toEqual([
      ['s3', 'player-1'],
      ['s1', 'player-1'],
    ])
  })

  it('without a station, down picks the first and up the last one', async () => {
    applySources([sourceDto('s1'), sourceDto('s2')])
    applyPlayer(playerDto({ currentSourceId: null }))
    jest.mocked(selectSource).mockResolvedValue(playerDto({ currentSourceId: null }))

    await handleRemoteKey('down')
    await handleRemoteKey('up')

    expect(jest.mocked(selectSource).mock.calls).toEqual([
      ['s1', 'player-1'],
      ['s2', 'player-1'],
    ])
  })

  it('sends nothing when there is no other station', async () => {
    applySources([sourceDto('s1')])
    await handleRemoteKey('down')
    applySources([])
    await handleRemoteKey('up')

    expect(selectSource).not.toHaveBeenCalled()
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
