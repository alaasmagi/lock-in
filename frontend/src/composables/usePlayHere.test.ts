import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

async function freshPlayHere() {
  vi.resetModules()
  return (await import('./usePlayHere')).usePlayHere()
}

describe('usePlayHere', () => {
  beforeEach(() => localStorage.clear())

  it('is off by default, so the browser stays a remote', async () => {
    expect((await freshPlayHere()).value).toBe(false)
  })

  it('remembers the choice on this device', async () => {
    const playHere = await freshPlayHere()

    playHere.value = true
    await nextTick()

    expect(localStorage.getItem('lockin-play-here')).toBe('true')
    expect((await freshPlayHere()).value).toBe(true)
  })
})
