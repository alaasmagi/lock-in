import { describe, expect, it } from 'vitest'
import { deviceVerificationUrl, normalizeUserCode } from './deviceLink'

describe('device link', () => {
  it('normalizes a typed code', () => {
    expect(normalizeUserCode(' wdjb - mjht ')).toBe('WDJB-MJHT')
  })

  it('builds the Keycloak device verification URL with the code', () => {
    expect(deviceVerificationUrl('https://auth.example.com/realms/lock-in', 'wdjb-mjht')).toBe(
      'https://auth.example.com/realms/lock-in/device?user_code=WDJB-MJHT',
    )
  })

  it('encodes unexpected characters', () => {
    expect(deviceVerificationUrl('https://auth.example.com/realms/lock-in', 'a&b')).toBe(
      'https://auth.example.com/realms/lock-in/device?user_code=A%26B',
    )
  })
})
