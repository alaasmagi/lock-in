import { describe, expect, it } from 'vitest'
import { playerDto, timerDto, todoDto } from '../test/fixtures'
import { hasLocalChange, isRemoteChange, isRemoteTodosChange, trackLocal } from './localChanges'

const NOW = Date.parse('2026-11-25T12:00:00Z')

describe('local changes', () => {
  it('tracks a command while it runs, also when it fails', async () => {
    let during = false
    await trackLocal('timer', async () => {
      during = hasLocalChange('timer')
    })
    await trackLocal('timer', () => Promise.reject(new Error('x'))).catch(() => undefined)

    expect(during).toBe(true)
    expect(hasLocalChange('timer')).toBe(false)
  })

  it('a new token from elsewhere is a remote change', () => {
    expect(isRemoteChange('player', playerDto(), playerDto({ concurrencyToken: 'other' }), NOW)).toBe(true)
  })

  it('the same token, the first load or this tab’s own command is not', async () => {
    expect(isRemoteChange('player', playerDto(), playerDto(), NOW)).toBe(false)
    expect(isRemoteChange('player', null, playerDto(), NOW)).toBe(false)
    await trackLocal('player', async () => {
      expect(isRemoteChange('player', playerDto(), playerDto({ concurrencyToken: 'other' }), NOW)).toBe(false)
    })
  })

  it('a phase that just ran out is the server expiry, not another device', () => {
    const ending = timerDto({ status: 'Running', endsAt: '2026-11-25T12:00:00Z' })
    const runningOn = timerDto({ status: 'Running', endsAt: '2026-11-25T12:10:00Z' })
    const next = timerDto({ phase: 'ShortBreak', concurrencyToken: 'next' })

    expect(isRemoteChange('timer', ending, next, NOW)).toBe(false)
    expect(isRemoteChange('timer', runningOn, next, NOW)).toBe(true)
  })

  it('todos change remotely when ids, order or tokens differ', async () => {
    const list = [todoDto('a'), todoDto('b')]

    expect(isRemoteTodosChange(list, [todoDto('a'), todoDto('b')])).toBe(false)
    expect(isRemoteTodosChange(list, [todoDto('b'), todoDto('a')])).toBe(true)
    expect(isRemoteTodosChange(list, [todoDto('a')])).toBe(true)
    expect(isRemoteTodosChange(list, [todoDto('a', { concurrencyToken: 'new' }), todoDto('b')])).toBe(true)
    await trackLocal('todos', async () => {
      expect(isRemoteTodosChange(list, [todoDto('a')])).toBe(false)
    })
  })
})
