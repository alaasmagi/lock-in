import { withAlpha } from './alpha'
import { color } from './tokens'

describe('withAlpha', () => {
  it('appends the opacity as a hex byte', () => {
    expect(withAlpha('#00bbda', 0.22)).toBe('#00bbda38')
    expect(withAlpha('#f7fafe', 0)).toBe('#f7fafe00')
    expect(withAlpha('#f7fafe', 1)).toBe('#f7fafeff')
  })

  it('rejects colours that already have an alpha', () => {
    expect(() => withAlpha('#ffffff0f', 0.5)).toThrow('#rrggbb')
  })
})

describe('tokens', () => {
  it('are the dark theme with the cyan accent', () => {
    expect(color.bgCanvas).toBe('#0d0e11')
    expect(color.accentSolid).toBe('#00bbda')
    expect(color.statusSuccessSolid).toBe('#50c277')
  })
})
