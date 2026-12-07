import { codeGroups, formatCountdown, linkStatus } from './linkText'

describe('linkText', () => {
  it('splits the user code into character groups at the dash', () => {
    expect(codeGroups('WDJB-MJHT')).toEqual([
      ['W', 'D', 'J', 'B'],
      ['M', 'J', 'H', 'T'],
    ])
    expect(codeGroups('ABCD')).toEqual([['A', 'B', 'C', 'D']])
  })

  it('formats the time left as m:ss, never below zero', () => {
    expect(formatCountdown(581_000)).toBe('9:41')
    expect(formatCountdown(600_000)).toBe('10:00')
    expect(formatCountdown(500)).toBe('0:01')
    expect(formatCountdown(-5_000)).toBe('0:00')
  })

  it('shows the countdown while waiting and the retry when Keycloak is unreachable', () => {
    expect(linkStatus(600_000, 19_000, false)).toBe('Waiting for confirmation · code expires in 9:41')
    expect(linkStatus(null, 0, true)).toBe("Can't reach the sign-in server · retrying")
    expect(linkStatus(600_000, 0, true)).toBe("Can't reach the sign-in server · retrying")
    expect(linkStatus(null, 0, false)).toBeNull()
  })
})
