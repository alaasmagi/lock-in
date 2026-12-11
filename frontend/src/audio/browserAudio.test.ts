import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reportError } from '../monitoring'
import { playerDto, sourceDto } from '../test/fixtures'
import { applyStream, desiredStream, stopStream } from './browserAudio'

vi.mock('../monitoring', () => ({ reportError: vi.fn() }))

class FakeAudio {
  static created: FakeAudio[] = []
  static playResult: () => Promise<void> = () => Promise.resolve()
  volume = 1
  play = vi.fn(() => FakeAudio.playResult())
  pause = vi.fn()
  load = vi.fn()
  removeAttribute = vi.fn()
  src: string
  constructor(src: string) {
    this.src = src
    FakeAudio.created.push(this)
  }
}

const blocked = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'))
const flush = () => new Promise((resolve) => setTimeout(resolve))

describe('desiredStream', () => {
  const source = sourceDto('s1')

  it('plays the station only when playing here and the player is playing', () => {
    expect(desiredStream(playerDto({ isPlaying: true, volume: 40 }), source, true)).toEqual({
      url: source.streamUrl,
      volume: 0.4,
    })
    expect(desiredStream(playerDto({ isPlaying: true }), source, false).url).toBeNull()
    expect(desiredStream(playerDto({ isPlaying: false }), source, true).url).toBeNull()
    expect(desiredStream(playerDto({ isPlaying: true }), null, true).url).toBeNull()
    expect(desiredStream(null, source, true)).toEqual({ url: null, volume: 0 })
  })
})

describe('applyStream', () => {
  beforeEach(() => {
    FakeAudio.created = []
    FakeAudio.playResult = () => Promise.resolve()
    vi.stubGlobal('Audio', FakeAudio)
  })
  afterEach(() => {
    stopStream()
    vi.unstubAllGlobals()
    vi.mocked(reportError).mockClear()
  })

  it('starts a stream, changes only the volume for the same stream and drops it on stop', () => {
    applyStream({ url: 'https://a', volume: 0.5 })
    applyStream({ url: 'https://a', volume: 0.2 })
    const [audio] = FakeAudio.created

    expect(FakeAudio.created).toHaveLength(1)
    expect(audio!.play).toHaveBeenCalledOnce()
    expect(audio!.volume).toBe(0.2)

    applyStream({ url: null, volume: 0.2 })
    expect(audio!.pause).toHaveBeenCalled()
    expect(audio!.removeAttribute).toHaveBeenCalledWith('src')
  })

  it('starts fresh at the live edge after a pause and on a station change', () => {
    applyStream({ url: 'https://a', volume: 1 })
    applyStream({ url: null, volume: 1 })
    applyStream({ url: 'https://a', volume: 1 })
    applyStream({ url: 'https://b', volume: 1 })

    expect(FakeAudio.created.map((audio) => audio.src)).toEqual(['https://a', 'https://a', 'https://b'])
  })

  it('retries on the next interaction when the browser blocks autoplay', async () => {
    FakeAudio.playResult = blocked
    applyStream({ url: 'https://a', volume: 1 })
    await flush()

    FakeAudio.playResult = () => Promise.resolve()
    document.dispatchEvent(new Event('pointerdown'))
    document.dispatchEvent(new Event('keydown'))

    expect(FakeAudio.created[0]!.play).toHaveBeenCalledTimes(2)
    expect(reportError).not.toHaveBeenCalled()
  })

  it('does not retry a stream that was stopped meanwhile', async () => {
    FakeAudio.playResult = blocked
    applyStream({ url: 'https://a', volume: 1 })
    applyStream({ url: null, volume: 1 })
    await flush()

    document.dispatchEvent(new Event('pointerdown'))

    expect(FakeAudio.created[0]!.play).toHaveBeenCalledOnce()
  })

  it('reports a stream that cannot be played', async () => {
    const error = new DOMException('no source', 'NotSupportedError')
    FakeAudio.playResult = () => Promise.reject(error)
    applyStream({ url: 'https://a', volume: 1 })
    await flush()

    expect(reportError).toHaveBeenCalledWith(error)
  })
})
