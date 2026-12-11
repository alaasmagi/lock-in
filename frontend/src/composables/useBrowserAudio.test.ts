import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { applyStream, stopStream } from '../audio/browserAudio'
import { usePlayerStore } from '../stores/player'
import { useSourcesStore } from '../stores/sources'
import { playerDto, sourceDto } from '../test/fixtures'
import { useBrowserAudio } from './useBrowserAudio'
import { usePlayHere } from './usePlayHere'

vi.mock('../audio/browserAudio', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../audio/browserAudio')>()),
  applyStream: vi.fn(),
  stopStream: vi.fn(),
}))

describe('useBrowserAudio', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(applyStream).mockClear()
    usePlayHere().value = false
  })

  it('follows the player state while playing here is on and stops when the scope ends', async () => {
    useSourcesStore().apply([sourceDto('s1')])
    usePlayerStore().apply(playerDto({ currentSourceId: 's1', isPlaying: true, volume: 30 }))
    const scope = effectScope()
    scope.run(useBrowserAudio)

    expect(applyStream).toHaveBeenLastCalledWith({ url: null, volume: 0.3 })

    usePlayHere().value = true
    await nextTick()
    expect(applyStream).toHaveBeenLastCalledWith({ url: 'https://radio.example.com/s1', volume: 0.3 })

    usePlayerStore().apply(playerDto({ currentSourceId: 's1', isPlaying: false, volume: 30 }))
    await nextTick()
    expect(applyStream).toHaveBeenLastCalledWith({ url: null, volume: 0.3 })

    scope.stop()
    expect(stopStream).toHaveBeenCalled()
  })
})
