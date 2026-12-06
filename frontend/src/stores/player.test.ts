import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import * as api from '../api/board'
import { playerDto, sourceDto } from '../test/fixtures'
import { usePlayerStore } from './player'
import { useSourcesStore } from './sources'

vi.mock('../api/board')

describe('player store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it('currentSource resolves the selected id against the active sources', () => {
    useSourcesStore().apply([sourceDto('s1'), sourceDto('s2')])
    const store = usePlayerStore()

    store.apply(playerDto({ currentSourceId: 's2' }))
    expect(store.currentSource?.title).toBe('Station s2')

    store.apply(playerDto({ currentSourceId: null }))
    expect(store.currentSource).toBeNull()
  })

  it('togglePlay plays when paused and pauses when playing', async () => {
    const store = usePlayerStore()
    vi.mocked(api.playMusic).mockResolvedValue(playerDto({ isPlaying: true, concurrencyToken: 'player-2' }))
    vi.mocked(api.pauseMusic).mockResolvedValue(playerDto({ isPlaying: false, concurrencyToken: 'player-3' }))
    store.apply(playerDto({ currentSourceId: 's1' }))

    await store.togglePlay()
    expect(api.playMusic).toHaveBeenCalledWith('player-1')

    await store.togglePlay()
    expect(api.pauseMusic).toHaveBeenCalledWith('player-2')
    expect(store.player?.isPlaying).toBe(false)
  })

  it('setVolume rounds and clamps to 0–100', async () => {
    const store = usePlayerStore()
    store.apply(playerDto())
    vi.mocked(api.setVolume).mockResolvedValue(playerDto())

    await store.setVolume(140)
    await store.setVolume(-3)
    await store.setVolume(42.6)

    expect(vi.mocked(api.setVolume).mock.calls.map(([volume]) => volume)).toEqual([100, 0, 43])
  })

  it('selectSource sends the id with the player token', async () => {
    const store = usePlayerStore()
    store.apply(playerDto())
    vi.mocked(api.selectSource).mockResolvedValue(playerDto({ currentSourceId: 's1' }))

    await store.selectSource('s1')

    expect(api.selectSource).toHaveBeenCalledWith('s1', 'player-1')
    expect(store.player?.currentSourceId).toBe('s1')
  })
})
