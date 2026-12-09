import { createAudioPlayer } from 'expo-audio'
import type { Board } from '../board/boardStore'
import { playerDto, sourceDto, timerDto } from '../test/fixtures'
import { applyPlayback, stopPlayback } from './audioController'
import { desiredPlayback } from './playback'

jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn() }))

const board = (patch: Partial<Board> = {}): Board => ({
  loaded: true,
  timer: timerDto(),
  player: playerDto({ currentSourceId: 's1', isPlaying: true, volume: 40 }),
  todos: [],
  sources: [sourceDto('s1'), sourceDto('s2')],
  offsetMs: 0,
  connection: 'connected',
  ...patch,
})

describe('desiredPlayback', () => {
  it('plays the selected station at the player volume', () => {
    expect(desiredPlayback(board(), true)).toEqual({ url: 'https://radio.test/s1', volume: 0.4 })
  })

  it('plays nothing when paused, without a station or in the background', () => {
    expect(desiredPlayback(board({ player: playerDto({ isPlaying: false }) }), true).url).toBeNull()
    expect(desiredPlayback(board({ player: playerDto({ currentSourceId: null }) }), true).url).toBeNull()
    expect(desiredPlayback(board(), false).url).toBeNull()
  })

  it('stops a station that was removed or deactivated', () => {
    expect(desiredPlayback(board({ sources: [sourceDto('s2')] }), true).url).toBeNull()
  })

  it('plays nothing before the board has loaded', () => {
    expect(desiredPlayback(board({ player: null, sources: [] }), true)).toEqual({ url: null, volume: 0 })
  })
})

describe('applyPlayback', () => {
  const players: { volume: number; play: jest.Mock; pause: jest.Mock; remove: jest.Mock }[] = []

  beforeEach(() => {
    stopPlayback()
    players.length = 0
    jest.mocked(createAudioPlayer).mockReset().mockImplementation(() => {
      const player = { volume: 1, play: jest.fn(), pause: jest.fn(), remove: jest.fn() }
      players.push(player)
      return player as never
    })
  })

  it('starts the stream at the volume', () => {
    applyPlayback({ url: 'https://radio.test/a', volume: 0.5 })

    expect(createAudioPlayer).toHaveBeenCalledWith('https://radio.test/a')
    expect(players[0]).toMatchObject({ volume: 0.5 })
    expect(players[0]!.play).toHaveBeenCalledTimes(1)
  })

  it('changes the volume without restarting the stream', () => {
    applyPlayback({ url: 'https://radio.test/a', volume: 0.5 })
    applyPlayback({ url: 'https://radio.test/a', volume: 0.55 })

    expect(createAudioPlayer).toHaveBeenCalledTimes(1)
    expect(players[0]!.volume).toBe(0.55)
  })

  it('releases the stream when stopped and starts it fresh at the live edge', () => {
    applyPlayback({ url: 'https://radio.test/a', volume: 0.5 })
    applyPlayback({ url: null, volume: 0.5 })
    expect(players[0]!.pause).toHaveBeenCalledTimes(1)
    expect(players[0]!.remove).toHaveBeenCalledTimes(1)
    expect(players[0]!.pause.mock.invocationCallOrder[0]).toBeLessThan(players[0]!.remove.mock.invocationCallOrder[0]!)

    applyPlayback({ url: 'https://radio.test/a', volume: 0.5 })
    expect(createAudioPlayer).toHaveBeenCalledTimes(2)
  })

  it('switches to another station', () => {
    applyPlayback({ url: 'https://radio.test/a', volume: 0.5 })
    applyPlayback({ url: 'https://radio.test/b', volume: 0.5 })

    expect(players[0]!.remove).toHaveBeenCalledTimes(1)
    expect(createAudioPlayer).toHaveBeenLastCalledWith('https://radio.test/b')
    expect(players[1]!.play).toHaveBeenCalledTimes(1)
  })

  it('does nothing while stopped', () => {
    applyPlayback({ url: null, volume: 0.5 })

    expect(createAudioPlayer).not.toHaveBeenCalled()
  })
})
