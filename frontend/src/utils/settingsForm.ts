import type { SettingsValues } from '../types/api'

/** Number inputs bound with v-model.number give '' while empty. */
export type SettingsForm = { [K in keyof SettingsValues]: SettingsValues[K] extends number ? number | '' : boolean }

// Same ranges as the backend SettingsDto and spec Section 4.
const RANGES = {
  focusMinutes: [1, 120],
  shortBreakMinutes: [1, 60],
  longBreakMinutes: [1, 60],
  longBreakEvery: [2, 10],
} as const

export type SettingsErrors = Partial<Record<keyof typeof RANGES, string>>

export function settingsErrors(form: SettingsForm): SettingsErrors {
  const errors: SettingsErrors = {}
  for (const [field, [min, max]] of Object.entries(RANGES) as [keyof typeof RANGES, readonly [number, number]][]) {
    const value = form[field]
    if (value === '' || !Number.isInteger(value) || value < min || value > max) {
      errors[field] = `Enter a whole number from ${min} to ${max}.`
    }
  }
  return errors
}

export function toSettingsValues(form: SettingsForm): SettingsValues {
  return {
    focusMinutes: Number(form.focusMinutes),
    shortBreakMinutes: Number(form.shortBreakMinutes),
    longBreakMinutes: Number(form.longBreakMinutes),
    longBreakEvery: Number(form.longBreakEvery),
    autoStartBreaks: form.autoStartBreaks,
    autoStartFocus: form.autoStartFocus,
  }
}
