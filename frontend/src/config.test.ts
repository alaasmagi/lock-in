import { describe, expect, it } from 'vitest'
import { readConfig } from './config'

const env = {
  VITE_API_BASE_URL: 'https://api.example.com/',
  VITE_KEYCLOAK_AUTHORITY: 'https://auth.example.com/realms/lock-in/',
  VITE_KEYCLOAK_CLIENT_ID: 'lock-in-web',
}

describe('readConfig', () => {
  it('reads the values and strips trailing slashes from URLs', () => {
    expect(readConfig(env)).toEqual({
      apiBaseUrl: 'https://api.example.com',
      keycloakAuthority: 'https://auth.example.com/realms/lock-in',
      keycloakClientId: 'lock-in-web',
      glitchtipDsn: '',
    })
  })

  it('reads the optional GlitchTip DSN', () => {
    expect(readConfig({ ...env, VITE_GLITCHTIP_DSN: ' https://key@glitchtip.example.com/1 ' }).glitchtipDsn).toBe(
      'https://key@glitchtip.example.com/1',
    )
  })

  it.each(['VITE_API_BASE_URL', 'VITE_KEYCLOAK_AUTHORITY', 'VITE_KEYCLOAK_CLIENT_ID'] as const)(
    'throws when %s is missing or blank',
    (name) => {
      expect(() => readConfig({ ...env, [name]: undefined })).toThrow(name)
      expect(() => readConfig({ ...env, [name]: '  ' })).toThrow(name)
    },
  )
})
