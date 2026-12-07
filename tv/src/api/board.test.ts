import { getState, pauseMusic, playMusic, sendTimerCommand, setVolume } from './board'
import { apiRequest } from './client'

jest.mock('./client', () => ({ apiRequest: jest.fn() }))

describe('board API', () => {
  beforeEach(() => jest.mocked(apiRequest).mockReset())

  it('getState reads the whole board', async () => {
    await getState()

    expect(apiRequest).toHaveBeenCalledWith('GET', '/api/v1/state')
  })

  it.each(['start', 'pause', 'resume', 'skip'] as const)('the %s timer command posts with If-Match', async (command) => {
    await sendTimerCommand(command, 'tt')

    expect(apiRequest).toHaveBeenCalledWith('POST', `/api/v1/timer/${command}`, { ifMatch: 'tt' })
  })

  it('play and pause post to the player with If-Match', async () => {
    await playMusic('pp')
    await pauseMusic('pp')

    expect(apiRequest).toHaveBeenNthCalledWith(1, 'POST', '/api/v1/player/play', { ifMatch: 'pp' })
    expect(apiRequest).toHaveBeenNthCalledWith(2, 'POST', '/api/v1/player/pause', { ifMatch: 'pp' })
  })

  it('setVolume sends the volume with If-Match', async () => {
    await setVolume(45, 'pp')

    expect(apiRequest).toHaveBeenCalledWith('PUT', '/api/v1/player/volume', { body: { volume: 45 }, ifMatch: 'pp' })
  })
})
