import { describe, expect, it } from 'vitest'
import { settingsErrors, toSettingsValues, type SettingsForm } from './settingsForm'

const valid: SettingsForm = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakEvery: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
}

describe('settings form', () => {
  it('accepts values inside the backend ranges, including the limits', () => {
    expect(settingsErrors(valid)).toEqual({})
    expect(settingsErrors({ ...valid, focusMinutes: 120, shortBreakMinutes: 1, longBreakEvery: 10 })).toEqual({})
  })

  it('rejects empty, fractional and out-of-range values per field', () => {
    expect(
      settingsErrors({ ...valid, focusMinutes: 0, shortBreakMinutes: '', longBreakMinutes: 2.5, longBreakEvery: 11 }),
    ).toEqual({
      focusMinutes: 'Enter a whole number from 1 to 120.',
      shortBreakMinutes: 'Enter a whole number from 1 to 60.',
      longBreakMinutes: 'Enter a whole number from 1 to 60.',
      longBreakEvery: 'Enter a whole number from 2 to 10.',
    })
  })

  it('converts the form to the API values', () => {
    expect(toSettingsValues(valid)).toEqual(valid)
  })
})
