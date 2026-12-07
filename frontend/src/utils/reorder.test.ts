import { describe, expect, it } from 'vitest'
import { moveId } from './reorder'

describe('moveId', () => {
  it('moves down onto the target position', () => {
    expect(moveId(['a', 'b', 'c'], 'a', 'c')).toEqual(['b', 'c', 'a'])
    expect(moveId(['a', 'b', 'c'], 'a', 'b')).toEqual(['b', 'a', 'c'])
  })

  it('moves up onto the target position', () => {
    expect(moveId(['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b'])
  })

  it('keeps the order for the same or unknown ids', () => {
    const ids = ['a', 'b']
    expect(moveId(ids, 'a', 'a')).toBe(ids)
    expect(moveId(ids, 'x', 'a')).toBe(ids)
    expect(moveId(ids, 'a', 'x')).toBe(ids)
  })
})
