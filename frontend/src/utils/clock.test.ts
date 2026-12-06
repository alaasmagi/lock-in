import { describe, expect, it } from 'vitest'
import { computeClockOffset } from './clock'

describe('computeClockOffset', () => {
  it('is zero when the clocks agree and the server answers mid-trip', () => {
    expect(computeClockOffset(1_050, 1_000, 1_100)).toBe(0)
  })

  it('is positive when the server clock is ahead', () => {
    expect(computeClockOffset(5_050, 1_000, 1_100)).toBe(4_000)
  })

  it('is negative when the server clock is behind', () => {
    expect(computeClockOffset(1_050, 3_000, 3_100)).toBe(-2_000)
  })

  it('uses the middle of the round trip, so latency does not skew it', () => {
    // 400 ms round trip: the server read 10:00:00.000 at local 09:59:58.200 + 200 ms.
    expect(computeClockOffset(10_000, 8_000, 8_400)).toBe(1_800)
  })
})
